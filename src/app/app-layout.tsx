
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

    onValue(presenceRef, (snapshot) => {
        if (snapshot.val() === false) {
            // User is offline, but onDisconnect will handle Firestore update.
            return;
        }

        // --- User is Online ---

        // Set the user's status to 'online' in RTDB. 
        // onDisconnect will automatically set this to 'offline' later.
        onDisconnect(userStatusRef).set('offline').then(() => {
            set(userStatusRef, 'online');
            
            // Also update the user's status in Firestore to 'active'.
            updateDoc(userDocRef, {
                status: 'active'
            });
        });
    });

     // Use onDisconnect to set the user's status to 'offline' in Firestore
     // when they disconnect. This is the most reliable way.
     const userFirestoreStatusRef = doc(firestore, 'users', user.uid);
     onDisconnect(userStatusRef).set('offline'); // For RTDB cleanup
     const firestoreOnDisconnect = onDisconnect(userFirestoreStatusRef);
     firestoreOnDisconnect.update({ status: 'offline' });


    return () => {
      // Clean up the listeners and onDisconnect handlers when the component unmounts
      // or the user changes.
      firestoreOnDisconnect.cancel();
      onDisconnect(userStatusRef).cancel();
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
