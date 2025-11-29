
'use client';

import { useEffect } from 'react';
import { ref, onValue, set, onDisconnect, serverTimestamp } from 'firebase/database';
import { doc, updateDoc, serverTimestamp as firestoreServerTimestamp } from 'firebase/firestore';
import { useDatabase, useFirestore } from '@/firebase';

export function usePresence(userId?: string) {
    const database = useDatabase();
    const firestore = useFirestore();

    useEffect(() => {
        if (!userId || !database || !firestore) return;

        const userStatusDatabaseRef = ref(database, `/status/${userId}`);
        const userStatusFirestoreRef = doc(firestore, `/users/${userId}`);

        const isOfflineForDatabase = {
            state: 'offline',
            last_changed: serverTimestamp(),
        };

        const isOnlineForDatabase = {
            state: 'online',
            last_changed: serverTimestamp(),
        };
        
        const isOfflineForFirestore = {
            status: 'offline',
            last_changed: firestoreServerTimestamp(),
        };

        const isOnlineForFirestore = {
            status: 'active',
        };

        const connectedRef = ref(database, '.info/connected');

        const unsubscribe = onValue(connectedRef, (snapshot) => {
            if (snapshot.val() === false) {
                // If the client loses connection, Firestore's `onDisconnect` will take care of it.
                // We can also immediately update the Firestore document as a fallback.
                updateDoc(userStatusFirestoreRef, isOfflineForFirestore);
                return;
            }

            // onDisconnect() is a powerful feature that ensures the user's status is updated
            // to offline even if they close their browser window or lose connection unexpectedly.
            onDisconnect(userStatusDatabaseRef).set(isOfflineForDatabase).then(() => {
                // Once the onDisconnect is established, set the user's status to online.
                set(userStatusDatabaseRef, isOnlineForDatabase);

                // Also update the Firestore user document.
                updateDoc(userStatusFirestoreRef, isOnlineForFirestore);
            });
        });

        // The return function of useEffect is the cleanup function.
        // It runs when the component unmounts (e.g., on logout or navigation).
        return () => {
            unsubscribe();
            // When the component unmounts cleanly, we can immediately set the status to offline.
            // This is faster than waiting for onDisconnect to trigger.
            if (userStatusDatabaseRef) {
                set(userStatusDatabaseRef, isOfflineForDatabase);
            }
             if (userStatusFirestoreRef) {
                updateDoc(userStatusFirestoreRef, isOfflineForFirestore);
            }
        };
    }, [userId, database, firestore]);
}
