
"use client";

import React, { useState, useEffect } from 'react';
import { SidebarProvider, Sidebar, SidebarInset } from '@/components/ui/sidebar';
import { UserList } from './user-list';
import { ChatView } from './chat-view';
import { VoiceChannelView } from './voice-channel-view';
import { channels as initialChannels, messages as initialMessages, friends as initialFriends, blockedUsers as initialBlockedUsers } from '@/lib/data';
import type { Chat, Message, User } from '@/lib/types';
import { useToast } from "@/hooks/use-toast";
import { translations } from '@/lib/translations';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { SettingsDialog } from './settings-dialog';
import { useFirestore, useUser } from '@/firebase';
import { collection, doc, onSnapshot, setDoc, query, where } from 'firebase/firestore';


export default function ChatLayout() {
  const { toast } = useToast();
  const { user: authUser } = useUser();
  const firestore = useFirestore();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);

  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [blockedUsers, setBlockedUsers] = useState<string[]>(initialBlockedUsers);

  const [inVoiceChat, setInVoiceChat] = useState(false);
  const [voiceChatUsers, setVoiceChatUsers] = useState<User[]>([]);
  
  const [language, setLanguage] = useState('en');
  const t = translations[language as keyof typeof translations];
  const [showReactionLimitAlert, setShowReactionLimitAlert] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  useEffect(() => {
    if (!firestore || !authUser) return;

    // Fetch current user's profile
    const unsubCurrentUser = onSnapshot(doc(firestore, 'users', authUser.uid), (doc) => {
        if (doc.exists()) {
            setCurrentUser(doc.data() as User);
        }
    });

    // Fetch all other users
    const usersQuery = query(collection(firestore, 'users'), where('uid', '!=', authUser.uid));
    const unsubUsers = onSnapshot(usersQuery, (snapshot) => {
        const fetchedUsers = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as User));
        setUsers(fetchedUsers);
    });

    return () => {
        unsubCurrentUser();
        unsubUsers();
    };

  }, [firestore, authUser]);

  useEffect(() => {
    if (inVoiceChat && currentUser) {
      if (!voiceChatUsers.some(u => u.id === currentUser.id)) {
        setVoiceChatUsers(prev => [...prev, currentUser]);
      }
    } else if (currentUser) {
      setVoiceChatUsers(prev => prev.filter(u => u.id !== currentUser.id));
    }
  }, [inVoiceChat, currentUser]);

  // Simulate other users joining/leaving voice chat
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (inVoiceChat && currentUser) {
      interval = setInterval(() => {
        setVoiceChatUsers(currentUsers => {
          const otherUsers = users.filter(u => u.id !== currentUser.id && initialFriends.includes(u.id));
          if (Math.random() > 0.7 && currentUsers.length > 1) {
            // Randomly remove a user
            const userToRemove = currentUsers.find(u => u.id !== currentUser.id);
            return userToRemove ? currentUsers.filter(u => u.id !== userToRemove.id) : currentUsers;
          } else if (Math.random() > 0.5 && currentUsers.length < otherUsers.length + 1) {
            // Randomly add a user
            const usersNotInCall = otherUsers.filter(u => !currentUsers.some(cu => cu.id === u.id));
            if (usersNotInCall.length > 0) {
              const userToAdd = usersNotInCall[Math.floor(Math.random() * usersNotInCall.length)];
              return [...currentUsers, userToAdd];
            }
          }
          return currentUsers;
        });
      }, 3000);
    } else {
        setVoiceChatUsers([]);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [inVoiceChat, currentUser, users]);

  useEffect(() => {
    if (!selectedChat && users.length > 0) {
      const firstFriend = users.find(u => initialFriends.includes(u.id));
      if (firstFriend) {
        handleSelectChat(firstFriend);
      } else if (initialChannels.length > 0) {
        handleSelectChat(initialChannels[0]);
      }
    }
  }, [users, selectedChat]); 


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
    if (!selectedChat || !currentUser) return;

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

  const handleToggleVoiceChat = () => {
    if (selectedChat?.id === 'channel-1') {
      setInVoiceChat(prev => !prev);
    }
  };

  const handleReaction = (messageId: string, emoji: string) => {
    if(!currentUser) return;
    setMessages(prevMessages =>
      prevMessages.map(message => {
        if (message.id === messageId) {
          const reactions = { ...(message.reactions || {}) };
          const users = reactions[emoji] || [];
          const currentUserHasReactedWithThisEmoji = users.includes(currentUser.id);
          
          if (currentUserHasReactedWithThisEmoji) {
            // User is removing their reaction
            const filteredUsers = users.filter(id => id !== currentUser.id);
            if (filteredUsers.length === 0) {
              delete reactions[emoji];
            } else {
              reactions[emoji] = filteredUsers;
            }
          } else {
            // User is adding a reaction
            const uniqueReactionCount = Object.keys(reactions).reduce((acc, currentEmoji) => {
                if(!reactions[currentEmoji].includes(currentUser.id)) {
                    return acc + 1;
                }
                return acc;
            }, 0);

            if (Object.keys(reactions).length >= 9 && !reactions[emoji]) {
                setShowReactionLimitAlert(true);
                return message;
            }
            reactions[emoji] = [...users, currentUser.id];
          }

          return { ...message, reactions };
        }
        return message;
      })
    );
  };
  
  const handleUpdateProfile = async (newName: string, newAvatarUrl: string) => {
    if (!currentUser || !firestore) return;
    const userRef = doc(firestore, 'users', currentUser.id);
    try {
        await setDoc(userRef, { name: newName, avatarUrl: newAvatarUrl }, { merge: true });
        toast({
            title: "Profile Updated",
            description: "Your profile has been successfully updated.",
        });
    } catch (error) {
        console.error("Error updating profile: ", error);
        toast({
            title: "Update Failed",
            description: "Could not update your profile.",
            variant: "destructive"
        });
    }
  };
  
  if (!currentUser) {
    return (
        <div className="flex h-screen w-screen items-center justify-center">
            <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-primary"></div>
        </div>
    );
  }


  return (
    <SidebarProvider>
      <Sidebar>
        <UserList
          currentUser={currentUser}
          onUpdateProfile={handleUpdateProfile}
          onSelectChat={handleSelectChat}
          selectedChat={selectedChat}
          users={users}
          channels={initialChannels}
          friends={initialFriends}
          blockedUsers={blockedUsers}
          onBlockUser={handleBlockUser}
          language={language}
          setLanguage={setLanguage}
          onOpenSettings={() => setIsSettingsOpen(true)}
          t={t}
        />
      </Sidebar>
      <SidebarInset>
        <div className="flex h-full">
            <ChatView
              chat={selectedChat}
              messages={messages.filter(m => m.chatId === selectedChat?.id)}
              onSendMessage={handleSendMessage}
              onBlockUser={selectedChat?.type !== 'channel' ? () => handleBlockUser(selectedChat as User) : undefined}
              isBlocked={!!(selectedChat && selectedChat.type !== 'channel' && blockedUsers.includes(selectedChat.id))}
              onJoinVoice={selectedChat?.id === 'channel-1' ? handleToggleVoiceChat : undefined}
              inVoiceChat={inVoiceChat}
              t={t}
              onReaction={handleReaction}
              allUsers={[currentUser, ...users]}
              currentUserId={currentUser.id}
            />
            {inVoiceChat && selectedChat?.id === 'channel-1' && (
              <VoiceChannelView users={voiceChatUsers} onLeave={handleToggleVoiceChat} t={t} />
            )}
        </div>
      </SidebarInset>
      <AlertDialog open={showReactionLimitAlert} onOpenChange={setShowReactionLimitAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.reactionLimitTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.reactionLimitDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowReactionLimitAlert(false)}>
              Ok
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <SettingsDialog
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
        t={t}
      />
    </SidebarProvider>
  );
}
