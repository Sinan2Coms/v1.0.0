
'use client';

import { useUser, useFirestore } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { doc, updateDoc, onDisconnect } from 'firebase/firestore';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useUser();
  const router = useRouter();
  const firestore = useFirestore();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user || !firestore) return;

    const userDocRef = doc(firestore, 'users', user.uid);

    // Set user to active when they connect
    updateDoc(userDocRef, {
        status: 'active'
    });

    // Firebase's onDisconnect is not directly available for Firestore on the client-side.
    // A common pattern is to use Realtime Database for presence, which we've had issues with.
    // For now, we'll rely on a simpler approach. Status will be 'active' when app is open.
    // A more robust system can be rebuilt later.

    return () => {
      // This doesn't reliably trigger on tab close, but it's a fallback.
      // The RTDB system was intended to solve this, but was unstable.
      if (user) {
        updateDoc(doc(firestore, 'users', user.uid), {
            status: 'offline'
        });
      }
    };

  }, [user, firestore]);


  if (loading || !user) {
    return (
        <div className="flex h-screen w-screen items-center justify-center">
            <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-primary"></div>
        </div>
    );
  }

  return <>{children}</>;
}
