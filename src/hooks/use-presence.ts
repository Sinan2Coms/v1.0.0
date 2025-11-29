
'use client';

import { useEffect } from 'react';
import { ref, onValue, set, onDisconnect, serverTimestamp } from 'firebase/database';
import { doc, updateDoc } from 'firebase/firestore';
import { useDatabase, useFirestore } from '@/firebase';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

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
        };
        const isOnlineForFirestore = {
            status: 'active',
        };

        const connectedRef = ref(database, '.info/connected');

        const unsubscribe = onValue(connectedRef, (snapshot) => {
            if (snapshot.val() === false) {
                // We're not connected to RTDB. Firestore's onDisconnect will handle it.
                // Or if user is not connected at all.
                return;
            }

            onDisconnect(userStatusDatabaseRef).set(isOfflineForDatabase).then(() => {
                set(userStatusDatabaseRef, isOnlineForDatabase);
                updateDoc(userStatusFirestoreRef, isOnlineForFirestore)
                    .catch(async (serverError) => {
                        const permissionError = new FirestorePermissionError({
                            path: userStatusFirestoreRef.path,
                            operation: 'update',
                            requestResourceData: isOnlineForFirestore,
                        });
                        errorEmitter.emit('permission-error', permissionError);
                    });
            });
        });

        return () => {
            unsubscribe();
            // Don't set offline here on cleanup, let onDisconnect handle it.
        };
    }, [userId, database, firestore]);
}
