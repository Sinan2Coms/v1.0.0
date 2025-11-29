
'use client';

import { useEffect, useRef } from 'react';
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

        const connectedRef = ref(database, '.info/connected');

        const unsubscribe = onValue(connectedRef, (snapshot) => {
            if (snapshot.val() === false) {
                updateDoc(userStatusFirestoreRef, {
                    status: 'offline',
                });
                return;
            }

            onDisconnect(userStatusDatabaseRef)
                .set(isOfflineForDatabase)
                .then(() => {
                    set(userStatusDatabaseRef, isOnlineForDatabase);
                    updateDoc(userStatusFirestoreRef, {
                        status: 'active',
                    });
                });
        });

        return () => {
            unsubscribe();
             // Set offline explicitly on cleanup
            if (userStatusDatabaseRef) {
                set(userStatusDatabaseRef, isOfflineForDatabase);
            }
            if (userStatusFirestoreRef) {
                updateDoc(userStatusFirestoreRef, { status: 'offline' });
            }
        };
    }, [userId, database, firestore]);
}
