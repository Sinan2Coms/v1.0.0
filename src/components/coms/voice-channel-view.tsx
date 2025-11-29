
"use client";

import type { User } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { PhoneOff, Mic, MicOff, Settings, Volume2, VolumeX, ScreenShare } from 'lucide-react';
import { Separator } from '../ui/separator';
import { Slider } from "@/components/ui/slider"
import { useState } from 'react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { translations } from '@/lib/translations';
import { Tooltip, TooltipProvider, TooltipTrigger } from '../ui/tooltip';

type VoiceChannelViewProps = {
  users: User[];
  onLeave: () => void;
  onToggleScreenShare: () => void;
  isSharingScreen: boolean;
  t: typeof translations['en'];
  usersSharingScreen: string[];
  onViewScreenShare: (userId: string) => void;
};

export function VoiceChannelView({ users, onLeave, onToggleScreenShare, isSharingScreen, t, usersSharingScreen, onViewScreenShare }: VoiceChannelViewProps) {
    const [isMuted, setIsMuted] = useState(false);
    const [masterVolume, setMasterVolume] = useState(50);
    const [userVolumes, setUserVolumes] = useState<Record<string, number>>({});
    const [userMutes, setUserMutes] = useState<Record<string, boolean>>({});

    const handleVolumeChange = (userId: string, volume: number[]) => {
        setUserVolumes(prev => ({ ...prev, [userId]: volume[0] }));
        if (volume[0] > 0 && userMutes[userId]) {
            setUserMutes(prev => ({...prev, [userId]: false}));
        }
    };

    const handleMasterVolumeChange = (volume: number[]) => {
      setMasterVolume(volume[0]);
    }

    const toggleUserMute = (userId: string) => {
        setUserMutes(prev => ({...prev, [userId]: !prev[userId]}));
    }

  return (
    <div className="flex h-full w-64 flex-col border-l bg-secondary/50">
      <header className="border-b p-4">
        <h2 className="font-semibold">{t.voiceConnected}</h2>
        <p className="text-xs text-muted-foreground">general</p>
      </header>
      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {users.map(user => {
            const isUserMuted = userMutes[user.id];
            const isUserSharingScreen = usersSharingScreen.includes(user.uid);
            return (
          <DropdownMenu key={user.id}>
             <DropdownMenuTrigger asChild>
                <div 
                  className="group/voice-user flex w-full h-auto justify-start p-2 rounded-md hover:bg-accent cursor-pointer"
                >
                    <div className="flex items-center gap-3 w-full">
                        <Avatar className="h-8 w-8">
                        <AvatarImage src={user.photoURL} alt={user.displayName} />
                        <AvatarFallback>{user.displayName.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 text-left flex items-center justify-between">
                            <span className="font-medium truncate">{user.displayName}</span>
                        </div>
                        {isUserSharingScreen && (
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7 text-primary hover:text-primary"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onViewScreenShare(user.uid);
                                            }}
                                        >
                                            <ScreenShare className="h-5 w-5" />
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>View Screen</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        )}
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 rounded-sm hover:bg-accent-foreground/10" 
                            onPointerDown={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                toggleUserMute(user.id)
                            }}
                        >
                           {isUserMuted || userVolumes[user.id] === 0 ? <VolumeX className="h-4 w-4 text-muted-foreground" /> : <Volume2 className="h-4 w-4 text-muted-foreground" />}
                           <span className="sr-only">{isUserMuted ? t.unmute : t.mute}</span>
                        </Button>
                    </div>
                </div>
             </DropdownMenuTrigger>
             <DropdownMenuContent onContextMenu={(e) => e.preventDefault()} className="w-56">
                <div className="p-2 flex items-center gap-2">
                    <Volume2 className="h-4 w-4 text-muted-foreground" />
                    <Slider
                        value={[isUserMuted ? 0 : userVolumes[user.id] ?? 100]}
                        max={100}
                        step={1}
                        onValueChange={(vol) => handleVolumeChange(user.id, vol)}
                        disabled={isMuted}
                        className="w-full"
                    />
                </div>
             </DropdownMenuContent>
          </DropdownMenu>
        )})}
      </div>
      <Separator />
      <div className="space-y-4 p-4">
         <div className="flex items-center gap-2">
            {masterVolume === 0 || isMuted ? <VolumeX className="h-5 w-5 text-muted-foreground" /> : <Volume2 className="h-5 w-5 text-muted-foreground" />}
            <Slider
                value={[isMuted ? 0 : masterVolume]}
                max={100}
                step={1}
                onValueChange={handleMasterVolumeChange}
                disabled={isMuted}
                className="group"
            />
         </div>
         <div className="flex items-center justify-center gap-2">
            <Button 
                variant="secondary" 
                size="icon" 
                className={cn("rounded-full", isMuted && "bg-destructive text-destructive-foreground hover:bg-destructive/90")}
                onClick={() => setIsMuted(prev => !prev)}
            >
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                <span className="sr-only">{isMuted ? t.unmute : t.mute}</span>
            </Button>
            <Button
              variant="secondary"
              size="icon"
              className={cn("rounded-full", isSharingScreen && "bg-primary text-primary-foreground hover:bg-primary/90")}
              onClick={onToggleScreenShare}
            >
              <ScreenShare className="h-5 w-5" />
              <span className="sr-only">{isSharingScreen ? 'Stop Sharing' : 'Share Screen'}</span>
            </Button>
            <Button variant="destructive" size="icon" className="rounded-full" onClick={onLeave}>
                <PhoneOff className="h-5 w-5" />
                <span className="sr-only">{t.leaveCall}</span>
            </Button>
             <Button variant="secondary" size="icon" className="rounded-full">
                <Settings className="h-5 w-5" />
                <span className="sr-only">{t.settings}</span>
            </Button>
         </div>
      </div>
    </div>
  );
}

    
