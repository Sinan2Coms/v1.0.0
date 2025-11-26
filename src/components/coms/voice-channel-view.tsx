"use client";

import type { User } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { PhoneOff, Mic, MicOff, Settings } from 'lucide-react';
import { Separator } from '../ui/separator';
import { useState } from 'react';
import { cn } from '@/lib/utils';

type VoiceChannelViewProps = {
  users: User[];
  onLeave: () => void;
};

export function VoiceChannelView({ users, onLeave }: VoiceChannelViewProps) {
    const [isMuted, setIsMuted] = useState(false);

  return (
    <div className="flex h-full w-64 flex-col border-l bg-secondary/50">
      <header className="border-b p-4">
        <h2 className="font-semibold">Voice Connected</h2>
        <p className="text-xs text-muted-foreground">general</p>
      </header>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {users.map(user => (
          <div key={user.id} className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
              <AvatarImage src={user.avatarUrl} alt={user.name} />
              <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <span className="font-medium">{user.name}</span>
          </div>
        ))}
      </div>
      <Separator />
      <div className="p-4">
         <div className="flex items-center justify-center gap-2">
            <Button 
                variant="secondary" 
                size="icon" 
                className={cn("rounded-full", isMuted && "bg-destructive text-destructive-foreground hover:bg-destructive/90")}
                onClick={() => setIsMuted(prev => !prev)}
            >
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                <span className="sr-only">{isMuted ? 'Unmute' : 'Mute'}</span>
            </Button>
            <Button variant="destructive" size="icon" className="rounded-full" onClick={onLeave}>
                <PhoneOff className="h-5 w-5" />
                <span className="sr-only">Leave Call</span>
            </Button>
             <Button variant="secondary" size="icon" className="rounded-full">
                <Settings className="h-5 w-5" />
                <span className="sr-only">Settings</span>
            </Button>
         </div>
      </div>
    </div>
  );
}
