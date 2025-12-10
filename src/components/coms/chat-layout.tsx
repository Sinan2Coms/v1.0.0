
"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SidebarProvider, Sidebar, SidebarInset } from '@/components/ui/sidebar';
import { UserList } from './user-list';
import { ChatView } from './chat-view';
import type { Chat, Message, User, Channel, TypingStatus } from '@/lib/types';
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
import { ChangelogDialog } from './changelog-dialog';
import { useFirestore, useUser } from '@/firebase';
import { collection, doc, onSnapshot, setDoc, query, where, addDoc, serverTimestamp, orderBy, updateDoc, writeBatch, getDocs, deleteField, arrayUnion, arrayRemove, deleteDoc } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import HeadlessLiveKit from '../livekit/headless-livekit';
import { ScreenShareView } from '../livekit/livekit-room';
import { useTracks, AudioTrack, useParticipants } from '@livekit/components-react';
import { Participant, Track } from 'livekit-client';
import { CreateChannelDialog } from './create-channel-dialog';
import { playJoinVoiceSound, playLeaveVoiceSound, playMessageReceivedSound } from '@/lib/sounds';

function MainView({ chat, messages, onSendMessage, onTyping, typingUsers, onBlockUser, isBlocked, t, onReaction, onDeleteMessage, allUsers, currentUserId }: any) {
    const screenShareTracks = useTracks([Track.Source.ScreenShare]);
    const isScreenShareEnabled = screenShareTracks.length > 0;

    return (
        isScreenShareEnabled ? (
            <div className="flex-1 flex flex-col h-full">
                <div className="h-1/2 flex-shrink-0">
                    <ScreenShareView />
                </div>
                <div className="flex-1 min-h-0">
                    <ChatView
                        chat={chat}
                        messages={messages}
                        onSendMessage={onSendMessage}
                        onTyping={onTyping}
                        typingUsers={typingUsers}
                        onBlockUser={onBlockUser}
                        isBlocked={isBlocked}
                        t={t}
                        onReaction={onReaction}
                        onDeleteMessage={onDeleteMessage}
                        allUsers={allUsers}
                        currentUserId={currentUserId}
                    />
                </div>
            </div>
        ) : (
            <ChatView
                chat={chat}
                messages={messages}
                onSendMessage={onSendMessage}
                onTyping={onTyping}
                typingUsers={typingUsers}
                onBlockUser={onBlockUser}
                isBlocked={isBlocked}
                t={t}
                onReaction={onReaction}
                onDeleteMessage={onDeleteMessage}
                allUsers={allUsers}
                currentUserId={currentUserId}
            />
        )
    );
}

const RoomAudioRenderer = () => {
    const tracks = useTracks(
        [
            { source: Track.Source.Microphone, withPlaceholder: false },
        ],
        { onlySubscribed: true },
    );
    return (
        <>
            {tracks.map((trackRef) => (
                <AudioTrack key={trackRef.publication.trackSid} trackRef={trackRef} />
            ))}
        </>
    );
};

const LayoutWithVoice = ({ children }: { children: (participants: Participant[]) => React.ReactNode }) => {
    const allParticipants = useParticipants({
        updateOnlyOn: [],
    });
    return <>{children(allParticipants)}</>
}


export default function ChatLayout() {
  const { toast } = useToast();
  const { user: authUser } = useUser();
  const firestore = useFirestore();
  const storage = getStorage();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);

  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [typingUsers, setTypingUsers] = useState<User[]>([]);

  const [language, setLanguage] = useState('en');
  const t = translations[language as keyof typeof translations];
  const [showReactionLimitAlert, setShowReactionLimitAlert] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isChangelogOpen, setIsChangelogOpen] = useState(false);
  const [isCreateChannelOpen, setIsCreateChannelOpen] = useState(false);
  
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [activeVoiceChannel, setVoiceChannel] = useState<Channel | null>(null);

  useEffect(() => {
    if (!firestore || !authUser) return;

    const unsubCurrentUser = onSnapshot(doc(firestore, 'users', authUser.uid), (doc) => {
        if (doc.exists()) {
            const userData = { ...doc.data(), id: doc.id, uid: doc.id } as User;
            setCurrentUser(userData);
        }
    });

    const usersQuery = query(collection(firestore, 'users'), where('uid', '!=', authUser.uid));
    const unsubUsers = onSnapshot(usersQuery, (snapshot) => {
        const fetchedUsers = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, uid: doc.id } as User));
        setUsers(fetchedUsers);
    });

    const channelsCollection = collection(firestore, 'channels');

    getDocs(channelsCollection).then(snapshot => {
      if (snapshot.empty) {
        const batch = writeBatch(firestore);
        const defaultChannels = [
          { id: 'general', name: 'general', channelType: 'text' },
          { id: 'random', name: 'random', channelType: 'text' },
          { id: 'voice-chat', name: 'voice-chat', channelType: 'voice' },
          { id: 'chatting', name: 'chatting', channelType: 'text' },
          { id: 'text-only', name: 'text-only', channelType: 'text' },
        ];
        defaultChannels.forEach(channel => {
            const docRef = doc(firestore, 'channels', channel.id);
            batch.set(docRef, { name: channel.name, channelType: channel.channelType });
        });

        batch.commit().catch(async (serverError) => {
            const permissionError = new FirestorePermissionError({
                path: '/channels/{channelId}',
                operation: 'create',
                requestResourceData: {name: 'general', channelType: 'text'},
            });
            errorEmitter.emit('permission-error', permissionError);
        });
      }
    });
    
    const unsubChannels = onSnapshot(channelsCollection, (snapshot) => {
        const fetchedChannels = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, type: 'channel' } as Channel));
        setChannels(fetchedChannels);
    });


    return () => {
        unsubCurrentUser();
        unsubUsers();
        unsubChannels();
    };

  }, [firestore, authUser]);

  const isFirstMessageLoad = useRef(true);
  useEffect(() => {
    if (!firestore || !selectedChat) {
      setMessages([]);
      isFirstMessageLoad.current = true;
      return;
    }

    const messagesQuery = query(
        collection(firestore, 'chats', selectedChat.id, 'messages'),
        orderBy('timestamp', 'asc')
    );

    const unsubMessages = onSnapshot(messagesQuery, (snapshot) => {
        const newMessages = snapshot.docChanges()
            .filter(change => change.type === 'added')
            .map(change => ({
                ...change.doc.data(),
                id: change.doc.id,
            } as Message));

        if (!isFirstMessageLoad.current && newMessages.length > 0) {
            const latestMessage = newMessages[newMessages.length - 1];
            if (latestMessage.senderId !== authUser?.uid) {
                playMessageReceivedSound();
            }
        }
        
        const allMessages = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Message));
        setMessages(allMessages);
        
        if (isFirstMessageLoad.current) {
            isFirstMessageLoad.current = false;
        }
    }, (error) => {
      // Handle permission errors for messages if needed
    });

    const typingDocRef = doc(firestore, 'typing', selectedChat.id);
    const unsubTyping = onSnapshot(typingDocRef, 
      (doc) => {
        const typingData = doc.data() as TypingStatus | undefined;
        if (typingData) {
            const now = Date.now();
            const typingUids = Object.keys(typingData).filter(uid => {
                if (uid === authUser?.uid) return false;
                const timestamp = (typingData[uid] as any)?.toDate();
                return timestamp && (now - timestamp.getTime()) < 5000;
            });
            const typingUserObjects = users.filter(u => typingUids.includes(u.uid));
            setTypingUsers(typingUserObjects);
        } else {
            setTypingUsers([]);
        }
    },
    async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: `typing/${selectedChat.id}`,
            operation: 'get',
        });
        errorEmitter.emit('permission-error', permissionError);
    });

    return () => {
        unsubMessages();
        unsubTyping();
        isFirstMessageLoad.current = true;
    };

  }, [firestore, selectedChat, users, authUser]);

  const handleSelectChat = (chat: Chat) => {
    if (currentUser?.blockedUsers?.includes(chat.id)) {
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

  const stopTyping = useCallback(() => {
    if (!selectedChat || !currentUser || !firestore) return;
    const typingDocRef = doc(firestore, 'typing', selectedChat.id);
    updateDoc(typingDocRef, { [currentUser.uid]: deleteField() }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: `typing/${selectedChat.id}`,
            operation: 'update',
            requestResourceData: { [currentUser.uid]: null }
        });
        errorEmitter.emit('permission-error', permissionError);
    });
  }, [selectedChat, currentUser, firestore]);

  const handleSendMessage = useCallback(async (content: string, imageFile?: File) => {
    if (!selectedChat || !currentUser || !firestore) return;

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    stopTyping();

    let imageUrl: string | undefined = undefined;

    try {
        if (imageFile) {
            const storageRef = ref(storage, `chat-images/${selectedChat.id}/${Date.now()}_${imageFile.name}`);
            const snapshot = await uploadBytes(storageRef, imageFile);
            imageUrl = await getDownloadURL(snapshot.ref);
        }

        const messageData: Partial<Message> & { senderId: string; timestamp: any } = {
            senderId: currentUser.uid,
            timestamp: serverTimestamp(),
            reactions: {},
        };

        if (content.trim()) {
            messageData.content = content.trim();
        }

        if (imageUrl) {
            messageData.imageUrl = imageUrl;
        }

        if (messageData.content || messageData.imageUrl) {
            const messagesCollection = collection(firestore, 'chats', selectedChat.id, 'messages');
            addDoc(messagesCollection, messageData).catch(async (serverError) => {
                const permissionError = new FirestorePermissionError({
                    path: `chats/${selectedChat.id}/messages/newMessage`,
                    operation: 'create',
                    requestResourceData: messageData
                });
                errorEmitter.emit('permission-error', permissionError);
            });
        }
    } catch (error) {
        console.error("Error sending message:", error);
        toast({
            title: "Error Sending Message",
            description: "There was a problem sending your message.",
            variant: "destructive",
        });
    }
}, [selectedChat, currentUser, firestore, storage, stopTyping, toast]);

  const handleDeleteMessage = async (messageId: string) => {
    if (!selectedChat || !firestore) return;
    
    const messageRef = doc(firestore, 'chats', selectedChat.id, 'messages', messageId);
    
    deleteDoc(messageRef).catch(async (serverError) => {
      const permissionError = new FirestorePermissionError({
        path: messageRef.path,
        operation: 'delete',
      });
      errorEmitter.emit('permission-error', permissionError);
    });
  };

  const handleTyping = () => {
    if (!selectedChat || !currentUser || !firestore) return;

    const typingDocRef = doc(firestore, 'typing', selectedChat.id);
    const payload = { [currentUser.uid]: serverTimestamp() };
    setDoc(typingDocRef, payload, { merge: true })
      .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: `typing/${selectedChat.id}`,
            operation: 'update',
            requestResourceData: payload
        });
        errorEmitter.emit('permission-error', permissionError);
      });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, 3000);
  };
  
    const handleSendFriendRequest = async (targetUser: User) => {
        if (!currentUser || !firestore) return;
        const currentUserRef = doc(firestore, 'users', currentUser.uid);
        const targetUserRef = doc(firestore, 'users', targetUser.uid);

        const batch = writeBatch(firestore);
        batch.update(currentUserRef, { friendRequestsSent: arrayUnion(targetUser.uid) });
        batch.update(targetUserRef, { friendRequestsReceived: arrayUnion(currentUser.uid) });

        batch.commit().then(() => {
            toast({ title: t.requestSent, description: `${t.friendRequestTo} ${targetUser.displayName} ${t.wasSent}.` });
        }).catch(async (serverError) => {
            const permissionError = new FirestorePermissionError({
                path: targetUserRef.path,
                operation: 'update',
                requestResourceData: { friendRequestsReceived: arrayUnion(currentUser.uid) }
            });
            errorEmitter.emit('permission-error', permissionError);
        });
    };

    const handleCancelFriendRequest = async (targetUser: User) => {
        if (!currentUser || !firestore) return;
        const currentUserRef = doc(firestore, 'users', currentUser.uid);
        const targetUserRef = doc(firestore, 'users', targetUser.uid);
        
        const batch = writeBatch(firestore);
        batch.update(currentUserRef, { friendRequestsSent: arrayRemove(targetUser.uid) });
        batch.update(targetUserRef, { friendRequestsReceived: arrayRemove(currentUser.uid) });
        
        batch.commit().then(() => {
            toast({ title: t.requestCancelled, description: `${t.yourFriendRequestTo} ${targetUser.displayName} ${t.wasCancelled}.` });
        }).catch(async (serverError) => {
            const permissionError = new FirestorePermissionError({
                path: targetUserRef.path,
                operation: 'update',
                requestResourceData: { friendRequestsReceived: arrayRemove(currentUser.uid) }
            });
            errorEmitter.emit('permission-error', permissionError);
        });
    };

    const handleAcceptFriendRequest = async (requestingUser: User) => {
        if (!currentUser || !firestore) return;
        const currentUserRef = doc(firestore, 'users', currentUser.uid);
        const requestingUserRef = doc(firestore, 'users', requestingUser.uid);

        const batch = writeBatch(firestore);
        batch.update(currentUserRef, { friends: arrayUnion(requestingUser.uid) });
        batch.update(requestingUserRef, { friends: arrayUnion(currentUser.uid) });
        batch.update(currentUserRef, { friendRequestsReceived: arrayRemove(requestingUser.uid) });
        batch.update(requestingUserRef, { friendRequestsSent: arrayRemove(currentUser.uid) });

        batch.commit().then(() => {
            toast({ title: t.friendAdded, description: `${t.youAreNowFriendsWith} ${requestingUser.displayName}.` });
        }).catch(async (serverError) => {
            const permissionError = new FirestorePermissionError({
                path: currentUserRef.path,
                operation: 'update',
                requestResourceData: { friends: arrayUnion(requestingUser.uid) }
            });
            errorEmitter.emit('permission-error', permissionError);
        });
    };

    const handleDeclineFriendRequest = async (requestingUser: User) => {
        if (!currentUser || !firestore) return;
        const currentUserRef = doc(firestore, 'users', currentUser.uid);
        const requestingUserRef = doc(firestore, 'users', requestingUser.uid);
        
        const batch = writeBatch(firestore);
        batch.update(currentUserRef, { friendRequestsReceived: arrayRemove(requestingUser.uid) });
        batch.update(requestingUserRef, { friendRequestsSent: arrayRemove(currentUser.uid) });
        
        batch.commit().then(() => {
            toast({ title: t.requestDeclined, description: `${t.youDeclinedRequestFrom} ${requestingUser.displayName}.` });
        }).catch(async (serverError) => {
            const permissionError = new FirestorePermissionError({
                path: currentUserRef.path,
                operation: 'update',
                requestResourceData: { friendRequestsReceived: arrayRemove(requestingUser.uid) }
            });
            errorEmitter.emit('permission-error', permissionError);
        });
    };

    const handleRemoveFriend = async (friend: User) => {
        if (!currentUser || !firestore) return;
        const currentUserRef = doc(firestore, 'users', currentUser.uid);
        const friendRef = doc(firestore, 'users', friend.uid);

        const batch = writeBatch(firestore);
        batch.update(currentUserRef, { friends: arrayRemove(friend.uid) });
        batch.update(friendRef, { friends: arrayRemove(currentUser.uid) });

        batch.commit().then(() => {
            toast({ title: t.friendRemoved, description: `${friend.displayName} ${t.hasBeenRemoved}.` });
        }).catch(async (serverError) => {
            const permissionError = new FirestorePermissionError({
                path: currentUserRef.path,
                operation: 'update',
                requestResourceData: { friends: arrayRemove(friend.uid) }
            });
            errorEmitter.emit('permission-error', permissionError);
        });
    };

  const handleBlockUser = async (userToBlock: User) => {
    if (!currentUser || !firestore) return;
    const currentUserRef = doc(firestore, 'users', currentUser.uid);
    const isBlocked = currentUser.blockedUsers?.includes(userToBlock.uid);

    const operation = isBlocked ? arrayRemove : arrayUnion;
    const updateData = { blockedUsers: operation(userToBlock.uid) };

    updateDoc(currentUserRef, updateData).then(() => {
        if (isBlocked) {
            toast({ title: t.unblockUser, description: `${userToBlock.displayName} ${t.hasBeenUnblocked}.` });
        } else {
            toast({ title: t.blockUser, description: `${userToBlock.displayName} ${t.hasBeenBlocked}.` });
            if (selectedChat?.id === userToBlock.id) {
                setSelectedChat(null);
            }
        }
    }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: currentUserRef.path,
            operation: 'update',
            requestResourceData: updateData
        });
        errorEmitter.emit('permission-error', permissionError);
    });
  };

  const handleReaction = async (messageId: string, emoji: string) => {
    if (!selectedChat || !currentUser || !firestore) return;
  
    const messageRef = doc(firestore, 'chats', selectedChat.id, 'messages', messageId);
    
    const message = messages.find(m => m.id === messageId);
    if (!message) return;
  
    const currentReactions = message.reactions || {};
    const userList = currentReactions[emoji] || [];
    
    let newReactions = { ...currentReactions };
  
    if (userList.includes(currentUser.uid)) {
        const updatedUserList = userList.filter(uid => uid !== currentUser.uid);
        if (updatedUserList.length > 0) {
            newReactions[emoji] = updatedUserList;
        } else {
            delete newReactions[emoji];
        }
    } else {
        if (!Object.keys(newReactions).includes(emoji) && Object.keys(newReactions).length >= 9) {
            setShowReactionLimitAlert(true);
            return;
        }
        newReactions[emoji] = [...userList, currentUser.uid];
    }
  
    updateDoc(messageRef, { reactions: newReactions }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: `chats/${selectedChat.id}/messages/${messageId}`,
            operation: 'update',
            requestResourceData: { reactions: newReactions }
        });
        errorEmitter.emit('permission-error', permissionError);
    });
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

  const handleUpdateStatus = async (status: User['status']) => {
    if (!currentUser || !firestore) return;
    const userRef = doc(firestore, 'users', currentUser.uid);
    try {
      await updateDoc(userRef, { status: status });
    } catch (error: any) {
        toast({
            title: "Status Update Failed",
            description: error.message,
            variant: "destructive",
        });
    }
  };

  const handleJoinVoice = (channel: Channel) => {
    if (channel.channelType !== 'voice') {
      handleSelectChat(channel);
      return;
    }
    if (activeVoiceChannel?.id === channel.id) {
        setVoiceChannel(null); // Leave if already in it
        playLeaveVoiceSound();
    } else {
        setVoiceChannel(channel);
        playJoinVoiceSound();
    }
  };

  const handleOpenSettings = () => setIsSettingsOpen(true);
  const handleOpenChangelog = () => setIsChangelogOpen(true);
  const handleOpenCreateChannel = () => setIsCreateChannelOpen(true);

  const handleCreateChannel = (channelName: string, channelType: 'text' | 'voice') => {
    if (!firestore) return;
    const newChannelName = channelName.trim().toLowerCase().replace(/\s+/g, '-');
    if (!newChannelName) {
        toast({ title: "Invalid Name", description: "Channel name cannot be empty.", variant: "destructive" });
        return;
    }

    const channelRef = doc(firestore, 'channels', newChannelName);
    setDoc(channelRef, { name: newChannelName, channelType: channelType }).then(() => {
        toast({ title: "Channel Created", description: `Channel #${newChannelName} has been created.`});
        setIsCreateChannelOpen(false);
    }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: channelRef.path,
            operation: 'create',
            requestResourceData: { name: newChannelName, channelType: channelType }
        });
        errorEmitter.emit('permission-error', permissionError);
        toast({ title: "Creation Failed", description: "Could not create the channel.", variant: "destructive" });
    });
  };


  if (!currentUser) {
    return (
        <div className="flex h-screen w-screen items-center justify-center">
            <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-primary"></div>
        </div>
    );
  }
  
  const isBlocked = !!(currentUser && selectedChat && selectedChat.type !== 'channel' && currentUser.blockedUsers?.includes(selectedChat.id));

  const renderLayout = (participants: Participant[] = []) => (
    <SidebarProvider>
        <Sidebar>
            <UserList
                currentUser={currentUser}
                onUpdateProfile={handleUpdateProfile}
                onUpdateStatus={handleUpdateStatus}
                onSelectChat={handleSelectChat}
                selectedChat={selectedChat}
                users={users}
                channels={channels}
                allParticipants={participants}
                onSendFriendRequest={handleSendFriendRequest}
                onCancelFriendRequest={handleCancelFriendRequest}
                onAcceptFriendRequest={handleAcceptFriendRequest}
                onDeclineFriendRequest={handleDeclineFriendRequest}
                onRemoveFriend={handleRemoveFriend}
                onBlockUser={handleBlockUser}
                language={language}
                setLanguage={setLanguage}
                onOpenSettings={handleOpenSettings}
                onOpenChangelog={handleOpenChangelog}
                onJoinVoice={handleJoinVoice}
                activeVoiceChannel={activeVoiceChannel}
                onCreateChannel={handleOpenCreateChannel}
                t={t}
            />
        </Sidebar>
        <SidebarInset>
            <main className='flex-1 flex min-h-0'>
                <ChatView
                    chat={selectedChat}
                    messages={messages}
                    onSendMessage={handleSendMessage}
                    onTyping={handleTyping}
                    typingUsers={typingUsers}
                    onBlockUser={selectedChat?.type !== 'channel' ? () => handleBlockUser(selectedChat as User) : undefined}
                    isBlocked={isBlocked}
                    t={t}
                    onReaction={handleReaction}
                    onDeleteMessage={handleDeleteMessage}
                    allUsers={[currentUser, ...users]}
                    currentUserId={currentUser.uid}
                />
            </main>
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
      <ChangelogDialog
        open={isChangelogOpen}
        onOpenChange={setIsChangelogOpen}
        t={t}
      />
      <CreateChannelDialog
        open={isCreateChannelOpen}
        onOpenChange={setIsCreateChannelOpen}
        onCreate={handleCreateChannel}
        t={t}
      />
    </SidebarProvider>
  );

  if (activeVoiceChannel) {
    return (
      <HeadlessLiveKit
        user={currentUser}
        roomName={activeVoiceChannel.id}
        onLeave={() => {
          setVoiceChannel(null);
          playLeaveVoiceSound();
        }}
        t={t}
      >
        <RoomAudioRenderer />
        <LayoutWithVoice>
            {(participants) => (
                <SidebarProvider>
                    <Sidebar>
                        <UserList
                            currentUser={currentUser}
                            onUpdateProfile={handleUpdateProfile}
                            onUpdateStatus={handleUpdateStatus}
                            onSelectChat={handleSelectChat}
                            selectedChat={selectedChat}
                            users={users}
                            channels={channels}
                            allParticipants={participants}
                            onSendFriendRequest={handleSendFriendRequest}
                            onCancelFriendRequest={handleCancelFriendRequest}
                            onAcceptFriendRequest={handleAcceptFriendRequest}
                            onDeclineFriendRequest={handleDeclineFriendRequest}
                            onRemoveFriend={handleRemoveFriend}
                            onBlockUser={handleBlockUser}
                            language={language}
                            setLanguage={setLanguage}
                            onOpenSettings={handleOpenSettings}
                            onOpenChangelog={handleOpenChangelog}
                            onJoinVoice={handleJoinVoice}
                            activeVoiceChannel={activeVoiceChannel}
                            onCreateChannel={handleOpenCreateChannel}
                            t={t}
                        />
                    </Sidebar>
                    <SidebarInset>
                        <main className='flex-1 flex min-h-0'>
                           <MainView
                                chat={selectedChat}
                                messages={messages}
                                onSendMessage={handleSendMessage}
                                onTyping={handleTyping}
                                typingUsers={typingUsers}
                                onBlockUser={selectedChat?.type !== 'channel' ? () => handleBlockUser(selectedChat as User) : undefined}
                                isBlocked={isBlocked}
                                t={t}
                                onReaction={handleReaction}
                                onDeleteMessage={handleDeleteMessage}
                                allUsers={[currentUser, ...users]}
                                currentUserId={currentUser.uid}
                           />
                        </main>
                    </SidebarInset>
                </SidebarProvider>
            )}
        </LayoutWithVoice>
      </HeadlessLiveKit>
    );
  }

  return renderLayout();
}
