"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/login');
  }, [router]);

  return (
    <div className="flex h-full w-full items-center justify-center bg-background">
      <p>Redirecting to login...</p>
    </div>
  );
}
