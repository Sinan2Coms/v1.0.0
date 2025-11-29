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
            if (snapshot.val() === true) {
                 onDisconnect(userStatusDatabaseRef).set(isOfflineForDatabase).then(() => {
                    set(userStatusDatabaseRef, isOnlineForDatabase);
                    updateDoc(userStatusFirestoreRef, isOnlineForFirestore);
                });
            }
        });

        return () => {
            unsubscribe();
            // When the component unmounts (e.g., logout), set status to offline immediately.
             if (userId) {
                set(userStatusDatabaseRef, isOfflineForDatabase);
                updateDoc(userStatusFirestoreRef, isOfflineForFirestore);
            }
        };
    }, [userId, database, firestore]);
}
