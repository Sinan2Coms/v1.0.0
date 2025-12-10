
'use client';

import { useUser, useFirestore } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { doc, updateDoc } from 'firebase/firestore';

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

    // A more robust presence system using either Realtime Database or Cloud Functions
    // would be needed for perfect offline detection. The current implementation
    // handles online status and has a basic fallback for offline.

    const handleBeforeUnload = () => {
        if (user) {
            updateDoc(doc(firestore, 'users', user.uid), {
                status: 'offline'
            });
        }
    }

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      // This doesn't reliably trigger on tab close, but it's a fallback.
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
