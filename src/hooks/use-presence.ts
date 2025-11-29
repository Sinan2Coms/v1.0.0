
'use client';

import { useEffect } from 'react';
import { ref, onValue, set, onDisconnect, serverTimestamp as rtdbServerTimestamp } from 'firebase/database';
import { doc, updateDoc, serverTimestamp as firestoreServerTimestamp } from 'firebase/firestore';
import { useDatabase, useFirestore } from '@/firebase';

export function usePresence(userId?: string) {
    const database = useDatabase();
    const firestore = useFirestore();

    useEffect(() => {
        if (!userId || !database || !firestore) return;

        // Reference to the Realtime Database for this user's presence
        const userStatusDatabaseRef = ref(database, `/status/${userId}`);

        // Reference to the Firestore document for this user's profile
        const userStatusFirestoreRef = doc(firestore, `/users/${userId}`);

        // RTDB payloads
        const isOfflineForDatabase = {
            state: 'offline',
            last_changed: rtdbServerTimestamp(),
        };
        const isOnlineForDatabase = {
            state: 'online',
            last_changed: rtdbServerTimestamp(),
        };
        
        // Firestore payloads
        const isOfflineForFirestore = {
            status: 'offline',
            last_changed: firestoreServerTimestamp(),
        };
        const isOnlineForFirestore = {
            status: 'active',
        };

        // Reference to the special '.info/connected' path in RTDB
        const connectedRef = ref(database, '.info/connected');

        const unsubscribe = onValue(connectedRef, (snapshot) => {
            if (snapshot.val() === false) {
                // If we lose connection, onDisconnect will handle RTDB.
                // As a fallback, we can try to update Firestore directly.
                updateDoc(userStatusFirestoreRef, isOfflineForFirestore);
                return;
            }

            // The magic of onDisconnect. This operation is queued on the
            // Firebase servers and will execute when the client's connection is lost.
            onDisconnect(userStatusDatabaseRef).set(isOfflineForDatabase).then(() => {
                // Once the onDisconnect is established, we can safely set the user's
                // status to online in both RTDB and Firestore.
                set(userStatusDatabaseRef, isOnlineForDatabase);
                updateDoc(userStatusFirestoreRef, isOnlineForFirestore);
            });
        });

        // The return function of useEffect is the cleanup function.
        return () => {
            unsubscribe();
            // On a clean unmount (like logout), we immediately set the status to offline.
            // This is faster than waiting for onDisconnect.
            set(userStatusDatabaseRef, isOfflineForDatabase);
            updateDoc(userStatusFirestoreRef, isOfflineForFirestore);
        };
    }, [userId, database, firestore]);
}
