"use client";

import AppLayout from "./app-layout";
import ChatLayout from '@/components/coms/chat-layout';

export default function Home() {
  return (
    <AppLayout>
      <ChatLayout />
    </AppLayout>
  );
}
