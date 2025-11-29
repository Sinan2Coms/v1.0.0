
'use client';

import { useEffect } from 'react';
import { ref, onValue, set, onDisconnect, serverTimestamp } from 'firebase/database';
import { useDatabase } from '@/firebase';

/**
 * This hook manages the current user's presence state in the Firebase Realtime Database.
 * It sets the user's status to 'online' when they are connected and uses
 * RTDB's `onDisconnect` mechanism to reliably set them to 'offline' when they close the app.
 *
 * NOTE: This hook does NOT write to Firestore. Another process (like a Cloud Function
 * or a global listener like `usePresenceListener`) should be responsible for syncing
 * this RTDB status to Firestore to avoid race conditions.
 */
export function usePresence(userId?: string) {
    const database = useDatabase();

    useEffect(() => {
        if (!userId || !database) return;

        // Reference to the user's status in Realtime Database.
        const userStatusDatabaseRef = ref(database, `/status/${userId}`);

        // Reference to Firebase's built-in connection status monitor.
        const connectedRef = ref(database, '.info/connected');

        const unsubscribe = onValue(connectedRef, (snapshot) => {
            if (snapshot.val() === false) {
                // User is not connected. RTDB will handle this via onDisconnect,
                // but we can return early.
                return;
            }

            // When the client's connection is lost, update the Realtime Database.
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
        });

        return () => {
            unsubscribe();
            // On cleanup (e.g., user logs out or navigates away),
            // explicitly set status to offline in RTDB. This is a faster
            // update than waiting for onDisconnect to fire.
            set(userStatusDatabaseRef, {
                state: 'offline',
                last_changed: serverTimestamp(),
            });
        };
    }, [userId, database]);
}
