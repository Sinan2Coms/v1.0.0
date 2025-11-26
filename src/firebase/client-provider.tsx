'use client';
import { useEffect, useState, type ReactNode } from 'react';

import { initializeFirebase, type FirebaseServices } from '.';
import { FirebaseProvider } from './provider';
import { Auth, getAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { FirebaseApp } from 'firebase/app';

export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  const [services, setServices] = useState<{
    firebaseApp: FirebaseApp;
    auth: Auth;
    firestore: Firestore;
  } | null>(null);

  useEffect(() => {
    const services = initializeFirebase();
    setServices(services);
  }, []);

  if (!services) {
    return null;
  }

  return <FirebaseProvider {...services}>{children}</FirebaseProvider>;
}
