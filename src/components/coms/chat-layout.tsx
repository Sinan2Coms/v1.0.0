"use client";

import React, { useState, useEffect } from 'react';
import { SidebarProvider, Sidebar, SidebarInset } from '@/components/ui/sidebar';
import { UserList } from './user-list';
import { ChatView } from './chat-view';
import { users as initialUsers, channels as initialChannels, messages as initialMessages, currentUser, friends as initialFriends, blockedUsers as initialBlockedUsers } from '@/lib/data';
import type { Chat, Message, User } from '@/lib/types';
import { useToast } from "@/hooks/use-toast"

export default function ChatLayout() {
  const { toast } = useToast();
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [blockedUsers, setBlockedUsers] = useState<string[]>(initialBlockedUsers);

  useEffect(() => {
    // Set a default selected chat on initial load
    if (!selectedChat) {
      const firstFriend = initialUsers.find(u => initialFriends.includes(u.id));
      if (firstFriend) {
        handleSelectChat(firstFriend);
      } else if (initialChannels.length > 0) {
        handleSelectChat(initialChannels[0]);
      }
    }
  }, []); // Empty dependency array ensures this runs only once on mount


  const handleSelectChat = (chat: Chat) => {
    if (chat.type !== 'channel' && blockedUsers.includes(chat.id)) {
      toast({
        title: "User Blocked",
        description: `You have blocked ${chat.name}. Unblock them to see messages.`,
        variant: 'destructive',
      });
      setSelectedChat(null);
      return;
    }
    setSelectedChat(chat);
  };

  const handleSendMessage = (content: string) => {
    if (!selectedChat) return;

    const newMessage: Message = {
      id: `msg-${Date.now()}`,
      chatId: selectedChat.id,
      senderId: currentUser.id,
      content,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prevMessages => [...prevMessages, newMessage]);
  };
  
  const handleBlockUser = (user: User) => {
    setBlockedUsers(prev => {
        const isBlocked = prev.includes(user.id);
        if (isBlocked) {
            toast({ title: "User Unblocked", description: `${user.name} has been unblocked.` });
            return prev.filter(id => id !== user.id);
        } else {
            toast({ title: "User Blocked", description: `${user.name} has been blocked.` });
            if (selectedChat?.id === user.id) {
                setSelectedChat(null);
            }
            return [...prev, user.id];
        }
    });
  };


  return (
    <SidebarProvider>
      <Sidebar>
        <UserList
          onSelectChat={handleSelectChat}
          selectedChat={selectedChat}
          users={initialUsers.filter(u => u.id !== currentUser.id)}
          channels={initialChannels}
          friends={initialFriends}
          blockedUsers={blockedUsers}
          onBlockUser={handleBlockUser}
        />
      </Sidebar>
      <SidebarInset>
        <ChatView
          chat={selectedChat}
          messages={messages.filter(m => m.chatId === selectedChat?.id)}
          onSendMessage={handleSendMessage}
          onBlockUser={selectedChat?.type !== 'channel' ? () => handleBlockUser(selectedChat as User) : undefined}
          isBlocked={!!(selectedChat && selectedChat.type !== 'channel' && blockedUsers.includes(selectedChat.id))}
        />
      </SidebarInset>
    </SidebarProvider>
  );
}
