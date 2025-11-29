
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

        const connectedRef = ref(database, '.info/connected');

        const unsubscribe = onValue(connectedRef, (snapshot) => {
            const isConnected = snapshot.val() === true;

            if (!isConnected) {
                // To be safe, if we lose connection, update firestore
                // This is a fallback, but good to have
                updateDoc(userStatusFirestoreRef, { status: 'offline' });
                return;
            }

            // If we are connected, set up the onDisconnect hooks.
            // These will execute on the server when the client disconnects.
            onDisconnect(userStatusDatabaseRef)
                .set({
                    state: 'offline',
                    last_changed: serverTimestamp(),
                })
                .then(() => {
                    // Set the Realtime Database status to online since we're connected.
                    set(userStatusDatabaseRef, {
                        state: 'online',
                        last_changed: serverTimestamp(),
                    });

                    // Set the Firestore status to active.
                    updateDoc(userStatusFirestoreRef, { status: 'active' });
                });
            
            // Also set an onDisconnect for Firestore to be extra safe
            onDisconnect(userStatusFirestoreRef).update({ status: 'offline' });

        });

        // The return function of useEffect is the cleanup function.
        return () => {
            unsubscribe();
            // We don't need to manually set the user offline here on unmount
            // because onDisconnect will handle cases where the browser/tab is closed.
            // If it's a navigation event, the hook will re-run and reset the status.
        };
    }, [userId, database, firestore]);
}
