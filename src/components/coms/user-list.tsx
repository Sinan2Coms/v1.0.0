
"use client";

import React, { useState, useEffect } from 'react';
import {
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  SidebarMenuAction,
  SidebarFooter,
  SidebarGroupAction,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Circle, Hash, ShieldX, UserPlus, UserMinus, Search, Moon, Sun, Globe, Edit, LogOut, Gift, UserCheck, UserX, Mail, CheckCircle, AlertTriangle, XCircle, Clock, Volume2, Mic, MicOff, ScreenShare, ScreenShareOff, PhoneOff, Plus, Headphones } from 'lucide-react';
import type { Chat, User, Channel } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useTheme } from "next-themes"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu"
import { Input } from '../ui/input';
import { translations } from '@/lib/translations';
import { EditProfileDialog } from './edit-profile-dialog';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { signOut } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useLocalParticipant, useParticipants, AudioTrack } from '@livekit/components-react';
import { Participant } from 'livekit-client';
import { useAudioActivity } from '@/hooks/use-audio-activity';
import { Separator } from '../ui/separator';

type UserListProps = {
  currentUser: User;
  onUpdateProfile: (name: string, avatarUrl: string) => void;
  onUpdateStatus: (status: User['status']) => void;
  users: User[];
  channels: Channel[];
  selectedChat: Chat | null;
  onSelectChat: (chat: Chat) => void;
  onSendFriendRequest: (user: User) => void;
  onCancelFriendRequest: (user: User) => void;
  onAcceptFriendRequest: (user: User) => void;
  onDeclineFriendRequest: (user: User) => void;
  onRemoveFriend: (user: User) => void;
  onBlockUser: (user: User) => void;
  language: string;
  setLanguage: (lang: string) => void;
  onOpenSettings: () => void;
  onOpenChangelog: () => void;
  onCreateChannel: () => void;
  onJoinVoice: (channel: Channel) => void;
  activeVoiceChannel: Channel | null;
  t: typeof translations['en'];
};

const getStatusAppearance = (status: User['status']) => {
  switch (status) {
    case 'active':
      return { color: 'text-green-500 fill-green-500', icon: CheckCircle, label: 'Online' };
    case 'away':
      return { color: 'text-yellow-500 fill-yellow-500', icon: Clock, label: 'Away' };
    case 'busy':
        return { color: 'text-red-500 fill-red-500', icon: XCircle, label: 'Busy' };
    case 'offline':
      return { color: 'text-gray-500 fill-gray-500', icon: Circle, label: 'Offline' };
    default:
      return { color: 'text-gray-500 fill-gray-500', icon: Circle, label: 'Offline' };
  }
};


function VoiceParticipant({ participant }: { participant: Participant }) {
    const { isMicrophoneEnabled, isSpeaking, metadata } = participant;
    const { name, photoURL } = metadata ? JSON.parse(metadata) : { name: participant.identity, photoURL: '' };

    return (
        <div className={cn("flex items-center gap-2 px-2 py-1.5 rounded-md", isSpeaking && "bg-sidebar-accent")}>
            <Avatar className="h-6 w-6">
              <AvatarImage src={photoURL} alt={name} />
              <AvatarFallback>{name.charAt(0)}</AvatarFallback>
            </Avatar>
            <span className="truncate flex-1 text-sm">{name}</span>
            {isMicrophoneEnabled ? <Mic className="h-4 w-4 text-muted-foreground" /> : <MicOff className="h-4 w-4 text-red-500" />}
            <AudioTrack participant={participant} />
        </div>
    )
}

function VoiceChannelControls({ onLeave }: { onLeave: () => void; }) {
    const { localParticipant } = useLocalParticipant();
    if (!localParticipant) return null;

    const { isMicrophoneEnabled, isScreenShareEnabled } = localParticipant;

    return (
        <div className="px-2 pb-2">
            <Separator className="my-2" />
            <div className="flex justify-around items-center bg-sidebar-accent p-1 rounded-md">
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    onClick={() => localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled)}
                >
                    {isMicrophoneEnabled ? <Mic /> : <MicOff className="text-red-500" />}
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className={cn("h-9 w-9", isScreenShareEnabled && "text-green-500")}
                    onClick={() => localParticipant.setScreenShareEnabled(!isScreenShareEnabled)}
                >
                    {isScreenShareEnabled ? <ScreenShareOff /> : <ScreenShare />}
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-red-500"
                    onClick={onLeave}
                >
                    <PhoneOff />
                </Button>
            </div>
        </div>
    )
}


export function UserList({ 
    currentUser, onUpdateProfile, onUpdateStatus, users, channels,
    selectedChat, onSelectChat, onSendFriendRequest, onCancelFriendRequest, 
    onAcceptFriendRequest, onDeclineFriendRequest, onRemoveFriend, onBlockUser,
    language, setLanguage, onOpenSettings, onOpenChangelog, onCreateChannel, onJoinVoice, activeVoiceChannel,
    t
}: UserListProps) {
  const { setTheme, theme } = useTheme()
  const [mounted, setMounted] = useState(false);
  const [search, setSearch] = useState('');
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [showUpdate, setShowUpdate] = useState(false);
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  
  const allParticipants = useParticipants({ updateOnlyOn: [] });
  
  const friendIds = currentUser.friends || [];
  const requestsSentIds = currentUser.friendRequestsSent || [];
  const requestsReceivedIds = currentUser.friendRequestsReceived || [];
  const blockedUserIds = currentUser.blockedUsers || [];

  const friends = users.filter(u => friendIds.includes(u.uid));
  const requests = users.filter(u => requestsReceivedIds.includes(u.uid));
  const otherUsers = users.filter(u => 
    !friendIds.includes(u.uid) && 
    !requestsReceivedIds.includes(u.uid)
  );

  const filteredFriends = friends.filter(user =>
    user.displayName.toLowerCase().includes(search.toLowerCase())
  );
  const filteredRequests = requests.filter(user =>
    user.displayName.toLowerCase().includes(search.toLowerCase())
  );
  const filteredOtherUsers = otherUsers.filter(user =>
    user.displayName.toLowerCase().includes(search.toLowerCase())
  );
  
  const statusOptions: User['status'][] = ['active', 'away', 'busy', 'offline'];

  useEffect(() => {
    setMounted(true);

    const checkUpdates = () => {
        const showNotifications = localStorage.getItem('showUpdateNotifications') !== 'false';
        if (showNotifications) {
            const latestVersion = t.changelog[0]?.version;
            const lastSeenVersion = localStorage.getItem('lastSeenVersion');
            if (latestVersion && latestVersion !== lastSeenVersion) {
                setShowUpdate(true);
            }
        }
    };
    checkUpdates();

    window.addEventListener('storage', checkUpdates);

    return () => {
        window.removeEventListener('storage', checkUpdates);
    };
  }, [t.changelog]);

  const handleOpenChangelog = () => {
    onOpenChangelog();
    localStorage.setItem('lastSeenVersion', t.changelog[0]?.version);
    setShowUpdate(false);
  }

  const handleLogout = async () => {
    if (currentUser?.uid && firestore) {
      await updateDoc(doc(firestore, "users", currentUser.uid), {
        status: 'offline'
      });
    }
    await signOut(auth);
    router.push('/login');
  }

  const renderUserItem = (user: User) => {
    const isFriend = friendIds.includes(user.uid);
    const isRequestSent = requestsSentIds.includes(user.uid);
    const isRequestReceived = requestsReceivedIds.includes(user.uid);
    const isBlocked = blockedUserIds.includes(user.uid);
    const statusAppearance = getStatusAppearance(user.status);


    return (
      <SidebarMenuItem key={user.uid}>
        <SidebarMenuButton
          onClick={() => onSelectChat(user)}
          isActive={selectedChat?.id === user.uid}
          disabled={isBlocked}
          className="h-auto py-2"
        >
          <div className="flex items-center gap-3 w-full">
            <div className="relative flex-shrink-0">
                <Avatar className="h-8 w-8">
                    <AvatarImage src={user.photoURL} alt={user.displayName} />
                    <AvatarFallback>{user.displayName.charAt(0)}</AvatarFallback>
                </Avatar>
                <Circle className={cn('absolute -bottom-0.5 -right-0.5 h-3 w-3 border-2 border-sidebar-background rounded-full', statusAppearance.color)} />
            </div>
            <span className="truncate flex-1">{user.displayName}</span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {isRequestSent && <span className="text-xs text-muted-foreground">{t.pending}</span>}
            {isRequestReceived && <Mail className="h-4 w-4 text-accent"/>}
          </div>
        </SidebarMenuButton>
         <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuAction>
              <MoreHorizontal />
            </SidebarMenuAction>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {isFriend && (
                <DropdownMenuItem onSelect={() => onRemoveFriend(user)}><UserMinus className="mr-2 h-4 w-4" /><span>{t.removeFriend}</span></DropdownMenuItem>
            )}
            {isRequestSent && (
                <DropdownMenuItem onSelect={() => onCancelFriendRequest(user)}><UserX className="mr-2 h-4 w-4" /><span>{t.cancelRequest}</span></DropdownMenuItem>
            )}
            {isRequestReceived && (
                <>
                    <DropdownMenuItem onSelect={() => onAcceptFriendRequest(user)}><UserCheck className="mr-2 h-4 w-4" /><span>{t.acceptRequest}</span></DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => onDeclineFriendRequest(user)}><UserX className="mr-2 h-4 w-4" /><span>{t.declineRequest}</span></DropdownMenuItem>
                </>
            )}
            {!isFriend && !isRequestSent && !isRequestReceived && (
                <DropdownMenuItem onSelect={() => onSendFriendRequest(user)}><UserPlus className="mr-2 h-4 w-4" /><span>{t.addFriend}</span></DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onBlockUser(user)}>
                <ShieldX className="mr-2 h-4 w-4" />
                <span>{isBlocked ? t.unblockUser : t.blockUser}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    );
  }


  return (
    <>
    <div className="flex h-full flex-col">
      <SidebarHeader className="flex items-center justify-between p-4">
        <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold font-headline">COMS</h1>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <Globe className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuRadioGroup value={language} onValueChange={setLanguage}>
                  <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="tr">Türkçe</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
        </div>
        <div className="md:hidden">
            <SidebarTrigger />
        </div>
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t.channels}</SidebarGroupLabel>
            <SidebarGroupAction onClick={onCreateChannel}>
                <Plus />
            </SidebarGroupAction>
          <SidebarMenu>
            {channels.map(channel => (
              <React.Fragment key={channel.id}>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    onClick={() => onJoinVoice(channel)}
                    isActive={selectedChat?.id === channel.id && activeVoiceChannel?.id !== channel.id}
                  >
                     {channel.channelType === 'voice' ? 
                        <Headphones className="h-4 w-4 text-muted-foreground" /> : 
                        <Hash className="h-4 w-4 text-muted-foreground" />
                     }
                    <span>{channel.name}</span>
                  </SidebarMenuButton>
                   {channel.channelType === 'voice' && (
                        <SidebarMenuAction asChild>
                            <Button 
                                variant="ghost" 
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => onJoinVoice(channel)}
                            >
                                <Headphones className={cn("h-4 w-4 text-muted-foreground", activeVoiceChannel?.id === channel.id && "text-green-500")} />
                            </Button>
                        </SidebarMenuAction>
                   )}
                </SidebarMenuItem>
                {activeVoiceChannel?.id === channel.id && (
                  <div className='pl-6 pr-2 py-1 space-y-1'>
                      {allParticipants.map(p => <VoiceParticipant key={p.sid || p.identity} participant={p} />)}
                  </div>
                )}
              </React.Fragment>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        
        {activeVoiceChannel && <VoiceChannelControls onLeave={() => onJoinVoice(activeVoiceChannel)} />}

        <div className="px-2 pt-0 pb-2">
            <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder={t.search} className="pl-9 bg-background h-8" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
        </div>

        {filteredRequests.length > 0 && (
            <SidebarGroup>
                <SidebarGroupLabel>{t.requests}</SidebarGroupLabel>
                <SidebarMenu>
                    {filteredRequests.map(renderUserItem)}
                </SidebarMenu>
            </SidebarGroup>
        )}

        <SidebarGroup>
            <SidebarGroupLabel>{t.friends}</SidebarGroupLabel>
            <SidebarMenu>
                {filteredFriends.length > 0 ? (
                    filteredFriends.map(renderUserItem)
                ) : (
                    <p className="px-2 text-xs text-muted-foreground">{search ? t.noFriendsFound : t.noFriends}</p>
                )}
            </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
        <SidebarGroupLabel>{t.otherUsers}</SidebarGroupLabel>
        <SidebarMenu>
             {filteredOtherUsers.length > 0 ? (
                filteredOtherUsers.map(renderUserItem)
             ) : (
                <p className="px-2 text-xs text-muted-foreground">{search ? 'No matching users found' : ''}</p>
             )}
        </SidebarMenu>
        </SidebarGroup>
        
      </SidebarContent>
      <SidebarFooter className="border-t p-2">
        <div className="flex items-center justify-between w-full">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-auto p-2 flex-1 justify-start">
                  <div className="flex items-center gap-3 w-full">
                    <div className="relative">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={currentUser.photoURL} alt={currentUser.displayName} />
                        <AvatarFallback>{currentUser.displayName.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <Circle className={cn('absolute bottom-0 right-0 h-3 w-3 border-2 border-sidebar-background rounded-full', getStatusAppearance(currentUser.status).color)} />
                    </div>
                    <div className="flex-1 text-left overflow-hidden">
                      <p className="font-semibold truncate">{currentUser.displayName}</p>
                      <p className="text-xs text-muted-foreground truncate">{currentUser.statusMessage}</p>
                    </div>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56 mb-2">
                <DropdownMenuLabel>Set Status</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={currentUser.status} onValueChange={(s) => onUpdateStatus(s as User['status'])}>
                  {statusOptions.map(status => {
                    const appearance = getStatusAppearance(status);
                    return (
                      <DropdownMenuRadioItem key={status} value={status}>
                        <appearance.icon className={cn("mr-2 h-4 w-4", appearance.color)} />
                        <span>{appearance.label}</span>
                      </DropdownMenuRadioItem>
                    )
                  })}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="flex items-center">
                {mounted && (
                    <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                        {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                        <span className="sr-only">Toggle Theme</span>
                    </Button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-9 w-9">
                        <MoreHorizontal className="h-5 w-5 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56 mb-2">
                    <DropdownMenuLabel>{t.myAccount}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => setIsEditProfileOpen(true)}>
                        <Edit className="mr-2 h-4 w-4" />
                        <span>{t.editProfile}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={onOpenSettings}>
                        {t.settings}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={handleOpenChangelog} className="relative">
                      <Gift className="mr-2 h-4 w-4" />
                      <span>{t.whatsNew}</span>
                      {showUpdate && <span className="absolute right-2 h-2 w-2 rounded-full bg-primary" />}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive" onClick={handleLogout}>
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>{t.logOut}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
      </SidebarFooter>
    </div>
    <EditProfileDialog
        open={isEditProfileOpen}
        onOpenChange={setIsEditProfileOpen}
        user={currentUser}
        onSave={onUpdateProfile}
    />
    </>
  );
}

