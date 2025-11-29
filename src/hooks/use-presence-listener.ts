
'use client';

import { useEffect } from 'react';
import { ref, onValue } from 'firebase/database';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { useDatabase, useFirestore } from '@/firebase';

/**
 * A hook that listens to user presence changes in the Realtime Database
 * and syncs the status to the corresponding user document in Firestore.
 * This should be used in a high-level component to ensure it's always running.
 */
export function usePresenceListener() {
    const database = useDatabase();
    const firestore = useFirestore();

    useEffect(() => {
        if (!database || !firestore) return;

        const statusRef = ref(database, 'status');

        const unsubscribe = onValue(statusRef, (snapshot) => {
            if (!snapshot.exists()) {
                return;
            }
            const statuses = snapshot.val();
            Object.keys(statuses).forEach(userId => {
                const presence = statuses[userId];
                const userDocRef = doc(firestore, 'users', userId);
                
                // Determine Firestore status from RTDB state
                const firestoreStatus = presence.state === 'online' ? 'active' : 'offline';

                // Update Firestore document
                updateDoc(userDocRef, {
                    status: firestoreStatus
                }).catch(err => {
                    // This might happen if a user document doesn't exist yet, which is okay.
                    // console.warn(`Could not update status for user ${userId}:`, err.message);
                });
            });
        });

        return () => unsubscribe();
    }, [database, firestore]);
}
