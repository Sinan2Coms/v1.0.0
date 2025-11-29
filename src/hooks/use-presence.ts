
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

        // Reference to the user's status in Realtime Database.
        const userStatusDatabaseRef = ref(database, `/status/${userId}`);
        
        // Reference to the user's profile in Firestore.
        const userStatusFirestoreRef = doc(firestore, `/users/${userId}`);

        // Firebase's built-in connection status monitor.
        const connectedRef = ref(database, '.info/connected');

        const unsubscribe = onValue(connectedRef, (snapshot) => {
            if (snapshot.val() === true) {
                // We're connected.
                
                // When the client disconnects, update the Realtime Database.
                // This is the source of truth for the connection status.
                onDisconnect(userStatusDatabaseRef).set({
                    state: 'offline',
                    last_changed: serverTimestamp(),
                }).then(() => {
                    // Once the disconnect handler is set, we can safely set the online status.
                    set(userStatusDatabaseRef, {
                        state: 'online',
                        last_changed: serverTimestamp(),
                    });
                });
                
                // Update Firestore to 'active' since we are connected.
                updateDoc(userStatusFirestoreRef, {
                    status: 'active',
                });
            }
        });

        // The user's status will be set to 'offline' by a Cloud Function 
        // that listens to the Realtime Database presence path. For now,
        // we'll rely on the RTDB for the core presence logic and only
        // update firestore to 'active' on connect.

        return () => {
            unsubscribe();
            // On cleanup (e.g. user logs out), manually set status to offline in RTDB
            set(userStatusDatabaseRef, {
                state: 'offline',
                last_changed: serverTimestamp(),
            });
        };
    }, [userId, database, firestore]);
}
