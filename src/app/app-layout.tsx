
'use client';

import { useUser, useFirestore, useDatabase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { ref, onValue, set, onDisconnect } from "firebase/database";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useUser();
  const router = useRouter();
  const firestore = useFirestore();
  const database = useDatabase();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user || !firestore || !database) return;

    // Firestore reference for the user's main profile
    const userDocRef = doc(firestore, 'users', user.uid);

    // Realtime Database references
    const presenceRef = ref(database, `.info/connected`);
    const userStatusRef = ref(database, `status/${user.uid}`);

    const listener = onValue(presenceRef, (snapshot) => {
        if (snapshot.val() === false) {
            // User is offline. Firestore will be updated by the RTDB onDisconnect hook.
            return;
        }

        // We're connected. Set up the onDisconnect hook in RTDB.
        // When the client disconnects, the RTDB server will update the user's status.
        onDisconnect(userStatusRef).set({
            status: 'offline',
            last_changed: serverTimestamp(),
        }).then(() => {
            // Once the onDisconnect is established, set the user's current status.
            // This is the "online" indicator.
             const currentStatus = {
                status: 'active',
                last_changed: serverTimestamp(),
            };
            set(userStatusRef, currentStatus);

            // Also update the primary status in Firestore to 'active'.
            // The UI reads from Firestore, so this is critical.
            updateDoc(userDocRef, {
                status: 'active'
            });
        });
    });


    return () => {
      // Clean up the listener when the component unmounts.
      // This is important to prevent memory leaks.
      // `listener` is the function returned by onValue, which is the unsubscribe function.
      listener();
    };

  }, [user, firestore, database]);


  if (loading || !user) {
    return (
        <div className="flex h-screen w-screen items-center justify-center">
            <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-primary"></div>
        </div>
    );
  }

  return <>{children}</>;
}
