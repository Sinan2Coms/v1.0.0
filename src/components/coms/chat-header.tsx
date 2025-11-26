"use client";

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Chat, User } from '@/lib/types';
import { Phone, Video, MoreVertical, Hash, ShieldX, Headset } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from '../ui/sidebar';
import { translations } from '@/lib/translations';


type ChatHeaderProps = {
  chat: Chat;
  onBlockUser?: () => void;
  isBlocked?: boolean;
  onJoinVoice?: () => void;
  inVoiceChat?: boolean;
  t: typeof translations['en'];
};

const getStatusInfo = (status: User['status']) => {
  switch (status) {
    case 'active':
      return { color: 'text-green-500', text: 'Active' };
    case 'away':
      return { color: 'text-yellow-500', text: 'Away' };
    case 'offline':
      return { color: 'text-gray-500', text: 'Offline' };
    default:
      return { color: 'text-gray-500', text: 'Offline' };
  }
};

export function ChatHeader({ chat, onBlockUser, isBlocked, onJoinVoice, inVoiceChat, t }: ChatHeaderProps) {
  const isUser = chat.type !== 'channel';
  const user = isUser ? (chat as User) : null;
  const statusInfo = user ? getStatusInfo(user.status) : null;
  const isGeneralChannel = chat.id === 'channel-1';

  return (
    <header className="flex items-center gap-4 border-b p-4">
       <div className="md:hidden">
         <SidebarTrigger />
       </div>
      {isUser ? (
        <Avatar className="h-10 w-10">
          <AvatarImage src={user?.photoURL} alt={user?.displayName} />
          <AvatarFallback>{user?.displayName.charAt(0)}</AvatarFallback>
        </Avatar>
      ) : (
        <div className="h-10 w-10 flex items-center justify-center bg-secondary rounded-full">
            <Hash className="h-6 w-6 text-muted-foreground"/>
        </div>
      )}
      <div className="flex-1">
        <h2 className="text-lg font-semibold">{isUser ? user?.displayName : chat.name}</h2>
        {isUser && statusInfo && (
           <div className="flex items-center gap-1.5">
             <span className={cn('h-2 w-2 rounded-full', statusInfo.color.replace('text-', 'bg-'))} />
             <p className="text-xs text-muted-foreground">{statusInfo.text}</p>
           </div>
        )}
      </div>
       {isGeneralChannel && onJoinVoice && (
          <Button onClick={onJoinVoice} variant={inVoiceChat ? "secondary" : "outline"}>
            <Headset className="h-5 w-5 mr-2" />
            {inVoiceChat ? t.voiceConnected : t.joinVoice}
          </Button>
        )}
      {isUser && (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="rounded-full">
            <Phone className="h-5 w-5" />
            <span className="sr-only">Voice call</span>
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full">
            <Video className="h-5 w-5" />
            <span className="sr-only">Video call</span>
          </Button>
           <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                    <MoreVertical className="h-5 w-5" />
                    <span className="sr-only">More options</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={onBlockUser}>
                    <ShieldX className="mr-2 h-4 w-4" />
                    <span>{isBlocked ? t.unblockUser : t.blockUser}</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
           </DropdownMenu>
        </div>
      )}
    </header>
  );
}
