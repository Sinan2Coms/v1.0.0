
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

        // Create a reference to this user's specific status node
        // This is where we'll store database-level online/offline state
        const userStatusDatabaseRef = ref(database, `/status/${userId}`);

        // Create a reference to the user's document in Firestore
        // This is what the rest of the app will read to determine status
        const userStatusFirestoreRef = doc(firestore, `/users/${userId}`);

        // We need to check the server's connection state to determine online/offline
        const connectedRef = ref(database, '.info/connected');

        const unsubscribe = onValue(connectedRef, (snapshot) => {
            // If we're not connected, we can't do anything.
            // The onDisconnect handler will hopefully run automatically.
            if (snapshot.val() === false) {
                // To be safe, if we lose connection, update firestore
                // This is a fallback, but good to have
                updateDoc(userStatusFirestoreRef, { status: 'offline' });
                return;
            }

            // If we ARE connected, then we can set up our onDisconnect handlers.
            // These are executed by the Realtime Database servers when the client disconnects.
            onDisconnect(userStatusDatabaseRef).set({
                state: 'offline',
                last_changed: serverTimestamp(),
            }).then(() => {
                // Also set an onDisconnect for Firestore
                onDisconnect(userStatusFirestoreRef).update({ status: 'offline' });
                
                // Now that onDisconnect is set, we can finally set our initial state.
                // We are online, so we'll set our Realtime Database state
                set(userStatusDatabaseRef, {
                    state: 'online',
                    last_changed: serverTimestamp(),
                });

                // And we'll update our Firestore state
                updateDoc(userStatusFirestoreRef, { status: 'active' });
            });
        });

        // The return function of useEffect is the cleanup function.
        // It will run when the component unmounts.
        return () => {
            // Stop listening to the connection state
            unsubscribe();

            // When the component unmounts (e.g., user logs out),
            // we want to immediately set them to offline.
            // We can't rely on onDisconnect because the app might not be closing.
            if (userStatusDatabaseRef) {
                set(userStatusDatabaseRef, {
                    state: 'offline',
                    last_changed: serverTimestamp(),
                });
            }
            if (userStatusFirestoreRef) {
                updateDoc(userStatusFirestoreRef, { status: 'offline' });
            }
        };
    }, [userId, database, firestore]);
}

    