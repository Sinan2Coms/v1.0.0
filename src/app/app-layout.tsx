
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

    // Create a reference to the user's document in Firestore for status updates
    const userDocRef = doc(firestore, 'users', user.uid);

    // Create a reference to the Realtime Database for connection status
    const presenceRef = ref(database, `.info/connected`);
    const userStatusRef = ref(database, `status/${user.uid}`);

    const listener = onValue(presenceRef, (snapshot) => {
        if (snapshot.val() === false) {
            // User is offline. Let onDisconnect handle the final state.
             updateDoc(userDocRef, {
                status: 'offline'
            });
            return;
        }

        // User is online. Set up onDisconnect hooks.
        onDisconnect(userStatusRef).set({
            status: 'offline',
            last_changed: serverTimestamp(),
        }).then(() => {
            // Set the user's status to 'online' in RTDB.
            set(userStatusRef, {
                status: 'active',
                last_changed: serverTimestamp(),
            });
            
            // Also update the user's status in Firestore to 'active'.
            updateDoc(userDocRef, {
                status: 'active'
            });
        });
    });


    return () => {
      // Clean up the listener when the component unmounts
      // No need to call `off` on the ref with the listener variable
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
