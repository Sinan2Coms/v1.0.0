
'use client';

import { useEffect } from 'react';
import { ref, onValue, set, onDisconnect, serverTimestamp } from 'firebase/database';
import { doc, updateDoc } from 'firebase/firestore';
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
                // This is a fallback. The onDisconnect should handle this,
                // but this ensures Firestore is updated if the client detects a disconnect.
                updateDoc(userStatusFirestoreRef, { status: 'offline' });
                return;
            }

            onDisconnect(userStatusDatabaseRef)
                .set(isOfflineForDatabase)
                .then(() => {
                    onDisconnect(userStatusFirestoreRef).update({ status: 'offline' });
                    set(userStatusDatabaseRef, isOnlineForDatabase);
                    updateDoc(userStatusFirestoreRef, { status: 'active' });
                });
        });

        return () => {
            unsubscribe();
            // Don't set offline here on cleanup, let onDisconnect handle it.
        };
    }, [userId, database, firestore]);
}
