
"use client";

import React, { useState, useEffect } from 'react';
import { SidebarProvider, Sidebar, SidebarInset } from '@/components/ui/sidebar';
import { UserList } from './user-list';
import { ChatView } from './chat-view';
import { VoiceChannelView } from './voice-channel-view';
import { messages as initialMessages, blockedUsers as initialBlockedUsers } from '@/lib/data';
import type { Chat, Message, User, Channel } from '@/lib/types';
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
import { collection, doc, onSnapshot, setDoc, query, where, addDoc, serverTimestamp, orderBy, updateDoc, getDoc, deleteField, writeBatch } from 'firebase/firestore';


export default function ChatLayout() {
  const { toast } = useToast();
  const { user: authUser } = useUser();
  const firestore = useFirestore();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);

  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<string[]>(initialBlockedUsers);

  const [inVoiceChat, setInVoiceChat] = useState(false);
  const [voiceChatUsers, setVoiceChatUsers] = useState<User[]>([]);
  
  const [language, setLanguage] = useState('en');
  const t = translations[language as keyof typeof translations];
  const [showReactionLimitAlert, setShowReactionLimitAlert] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  useEffect(() => {
    if (!firestore || !authUser) return;

    const unsubCurrentUser = onSnapshot(doc(firestore, 'users', authUser.uid), (doc) => {
        if (doc.exists()) {
            setCurrentUser({ ...doc.data(), id: doc.id, uid: doc.id } as User);
        }
    });

    const usersQuery = query(collection(firestore, 'users'), where('uid', '!=', authUser.uid));
    const unsubUsers = onSnapshot(usersQuery, (snapshot) => {
        const fetchedUsers = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, uid: doc.id } as User));
        setUsers(fetchedUsers);
    });

    const unsubChannels = onSnapshot(collection(firestore, 'channels'), async (snapshot) => {
        if (snapshot.empty) {
            // Seed initial channels if none exist
            const batch = writeBatch(firestore);
            const defaultChannels = [
                { id: 'general', name: 'general' },
                { id: 'random', name: 'random' },
                { id: 'dev-team', name: 'dev-team' },
            ];
            defaultChannels.forEach(channel => {
                const docRef = doc(firestore, 'channels', channel.id);
                batch.set(docRef, { name: channel.name, type: 'channel' });
            });
            await batch.commit();
        } else {
            const fetchedChannels = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Channel));
            setChannels(fetchedChannels);
            // If no chat is selected, select the first channel
            if (!selectedChat && fetchedChannels.length > 0) {
              // We are not auto-selecting a chat anymore.
              // setSelectedChat(fetchedChannels[0]);
            }
        }
    });

    return () => {
        unsubCurrentUser();
        unsubUsers();
        unsubChannels();
    };

  }, [firestore, authUser]);

  useEffect(() => {
    if (!firestore || !selectedChat) {
      setMessages([]);
      return;
    }

    const messagesQuery = query(
        collection(firestore, 'chats', selectedChat.id, 'messages'),
        orderBy('timestamp', 'asc')
    );

    const unsubMessages = onSnapshot(messagesQuery, (snapshot) => {
        const fetchedMessages = snapshot.docs.map(doc => {
            const data = doc.data();
            return { 
                ...data,
                id: doc.id,
                timestamp: data.timestamp
            } as Message;
        });
        setMessages(fetchedMessages);
    });

    return () => unsubMessages();

  }, [firestore, selectedChat]);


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
          const otherUsers = users.filter(u => u.id !== currentUser.id);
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

  const handleSendMessage = async (content: string) => {
    if (!selectedChat || !currentUser || !firestore) return;

    const messagesCollection = collection(firestore, 'chats', selectedChat.id, 'messages');

    await addDoc(messagesCollection, {
        senderId: currentUser.uid,
        content,
        timestamp: serverTimestamp(),
        reactions: {}
    });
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
    if (channels.find(c => c.name === 'general')) {
      setInVoiceChat(prev => !prev);
    }
  };

  const handleReaction = async (messageId: string, emoji: string) => {
    if(!currentUser || !firestore || !selectedChat) return;
    
    const messageRef = doc(firestore, 'chats', selectedChat.id, 'messages', messageId);
    
    try {
        const messageDoc = await getDoc(messageRef);
        if (!messageDoc.exists()) return;

        const messageData = messageDoc.data();
        const reactions = messageData.reactions || {};
        const usersWhoReacted = reactions[emoji] || [];
        
        const currentUserHasReacted = usersWhoReacted.includes(currentUser.uid);

        if (currentUserHasReacted) {
            // User is removing their reaction
            const updatedUsers = usersWhoReacted.filter((id: string) => id !== currentUser.uid);
            if (updatedUsers.length === 0) {
                 await updateDoc(messageRef, {
                    [`reactions.${emoji}`]: deleteField()
                });
            } else {
                await updateDoc(messageRef, {
                    [`reactions.${emoji}`]: updatedUsers
                });
            }
        } else {
            // User is adding a reaction
            if (Object.keys(reactions).length >= 20 && !reactions[emoji]) {
                setShowReactionLimitAlert(true);
                return;
            }
            const updatedUsers = [...usersWhoReacted, currentUser.uid];
            await updateDoc(messageRef, {
                [`reactions.${emoji}`]: updatedUsers
            });
        }
    } catch (error) {
        console.error("Error updating reaction: ", error);
        toast({
            title: "Reaction Failed",
            description: "Could not update reaction.",
            variant: "destructive"
        });
    }
  };
  
  const handleUpdateProfile = async (newName: string, newAvatarUrl: string) => {
    if (!currentUser || !firestore) return;
    const userRef = doc(firestore, 'users', currentUser.uid);
    try {
        await setDoc(userRef, { displayName: newName, photoURL: newAvatarUrl }, { merge: true });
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
          channels={channels}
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
              messages={messages}
              onSendMessage={handleSendMessage}
              onBlockUser={selectedChat?.type !== 'channel' ? () => handleBlockUser(selectedChat as User) : undefined}
              isBlocked={!!(selectedChat && selectedChat.type !== 'channel' && blockedUsers.includes(selectedChat.id))}
              onJoinVoice={channels.some(c => c.name === 'general') ? handleToggleVoiceChat : undefined}
              inVoiceChat={inVoiceChat}
              t={t}
              onReaction={handleReaction}
              allUsers={[currentUser, ...users]}
              currentUserId={currentUser.uid}
            />
            {inVoiceChat && channels.some(c => c.name === 'general') && (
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
