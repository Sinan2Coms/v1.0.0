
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
                
                // Set the Realtime Database status to online.
                set(userStatusDatabaseRef, {
                    state: 'online',
                    last_changed: serverTimestamp(),
                });

                // When the client disconnects, update the Realtime Database.
                onDisconnect(userStatusDatabaseRef).set({
                    state: 'offline',
                    last_changed: serverTimestamp(),
                });
                
                // Also when the client disconnects, update Firestore.
                onDisconnect(userStatusFirestoreRef).update({
                    status: 'offline',
                });

                // Update Firestore to 'active' since we are connected.
                updateDoc(userStatusFirestoreRef, {
                    status: 'active',
                });
            }
        });

        return () => {
            unsubscribe();
            // Note: We don't need to manually set to offline here on cleanup.
            // The `onDisconnect` handlers will take care of this when the connection is truly lost.
        };
    }, [userId, database, firestore]);
}
