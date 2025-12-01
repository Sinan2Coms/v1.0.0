
'use client';

import { useUser, useFirestore } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { getDatabase, ref, onDisconnect, set, onValue } from "firebase/database";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useUser();
  const router = useRouter();
  const firestore = useFirestore();
  const database = getDatabase();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user && firestore && database) {
      const userStatusRef = doc(firestore, 'users', user.uid);
      const amOnline = {
        state: 'online',
        last_changed: serverTimestamp(),
      };
      const isOffline = {
        state: 'offline',
        last_changed: serverTimestamp(),
      };

      const userStatusDatabaseRef = ref(database, '/status/' + user.uid);

      onValue(ref(database, '.info/connected'), (snapshot) => {
        if (snapshot.val() === false) {
          // This case is rare, but if the client is not connected to RTDB,
          // we can't trust the presence system. We can't do much here.
          // The onDisconnect will handle setting the user to offline.
          return;
        }

        // We're connected (or reconnected)! Set up our presence state in RTDB.
        onDisconnect(userStatusDatabaseRef).set(isOffline).then(() => {
          set(userStatusDatabaseRef, amOnline);

          // And also update our Firestore user document.
          updateDoc(userStatusRef, {
            status: 'active'
          });
        });
      });
    }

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
