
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
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '../ui/tooltip';
import { useAudioActivity } from '@/hooks/use-audio-activity';

type VoiceChannelViewProps = {
  users: User[];
  onLeave: () => void;
  onToggleScreenShare: () => void;
  isSharingScreen: boolean;
  t: typeof translations['en'];
  usersSharingScreen: string[];
  onViewScreenShare: (userId: string) => void;
  remoteStreams: Map<string, MediaStream>;
  currentUserId?: string;
  localStream: MediaStream | null;
};

const UserVoiceEntry = ({ 
    user, 
    isSpeaking,
    isMuted, 
    volume, 
    onVolumeChange, 
    onToggleMute,
    onViewScreenShare,
    isUserSharingScreen
 }: { 
    user: User, 
    isSpeaking: boolean,
    isMuted: boolean,
    volume: number,
    onVolumeChange: (vol: number[]) => void,
    onToggleMute: () => void,
    onViewScreenShare: (userId: string) => void,
    isUserSharingScreen: boolean
}) => {
    
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
            <div 
                className="group/voice-user flex w-full h-auto justify-start p-2 rounded-md hover:bg-accent cursor-pointer"
            >
                <div className="flex items-center gap-3 w-full">
                    <Avatar className={cn("h-8 w-8 transition-shadow", isSpeaking && "shadow-lg shadow-primary ring-2 ring-primary")}>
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
                            onToggleMute();
                        }}
                    >
                        {isMuted || volume === 0 ? <VolumeX className="h-4 w-4 text-muted-foreground" /> : <Volume2 className="h-4 w-4 text-muted-foreground" />}
                        <span className="sr-only">{isMuted ? 'Unmute' : 'Mute'}</span>
                    </Button>
                </div>
            </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent onContextMenu={(e) => e.preventDefault()} className="w-56">
            <div className="p-2 flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-muted-foreground" />
                <Slider
                    value={[isMuted ? 0 : volume]}
                    max={100}
                    step={1}
                    onValueChange={onVolumeChange}
                    className="w-full"
                />
            </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};


export function VoiceChannelView({ users, onLeave, onToggleScreenShare, isSharingScreen, t, usersSharingScreen, onViewScreenShare, remoteStreams, currentUserId, localStream }: VoiceChannelViewProps) {
    const [isMicMuted, setIsMicMuted] = useState(false);
    const [isDeafened, setIsDeafened] = useState(false);
    const [masterVolume, setMasterVolume] = useState(50);
    const [userVolumes, setUserVolumes] = useState<Record<string, number>>({});
    const [userMutes, setUserMutes] = useState<Record<string, boolean>>({});

    const isCurrentUserSpeaking = useAudioActivity(localStream, !isMicMuted);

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
            const isCurrentUser = user.uid === currentUserId;
            return (
                <UserVoiceEntryWithActivity
                    key={user.id}
                    user={user}
                    isCurrentUser={isCurrentUser}
                    isCurrentUserSpeaking={isCurrentUserSpeaking}
                    stream={remoteStreams.get(user.uid)}
                    isMuted={isCurrentUser ? isMicMuted : (userMutes[user.id] || isDeafened)}
                    volume={isCurrentUser ? 100 : userVolumes[user.id] ?? 100}
                    onVolumeChange={(vol) => handleVolumeChange(user.id, vol)}
                    onToggleMute={() => !isCurrentUser && toggleUserMute(user.id)}
                    isUserSharingScreen={usersSharingScreen.includes(user.uid) && !isCurrentUser}
                    onViewScreenShare={onViewScreenShare}
                />
            );
        })}
      </div>
      <Separator />
      <div className="space-y-4 p-4">
         <div className="flex items-center gap-2">
            {masterVolume === 0 || isDeafened ? <VolumeX className="h-5 w-5 text-muted-foreground" /> : <Volume2 className="h-5 w-5 text-muted-foreground" />}
            <Slider
                value={[isDeafened ? 0 : masterVolume]}
                max={100}
                step={1}
                onValueChange={handleMasterVolumeChange}
                disabled={isDeafened}
                className="group"
            />
         </div>
         <div className="flex items-center justify-center gap-2">
            <Button 
                variant="secondary" 
                size="icon" 
                className={cn("rounded-full", isMicMuted && "bg-destructive text-destructive-foreground hover:bg-destructive/90")}
                onClick={() => setIsMicMuted(prev => !prev)}
            >
                {isMicMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                <span className="sr-only">{isMicMuted ? t.unmute : t.mute}</span>
            </Button>
            <Button
                variant="secondary"
                size="icon"
                className={cn("rounded-full", isDeafened && "bg-destructive text-destructive-foreground hover:bg-destructive/90")}
                onClick={() => setIsDeafened(prev => !prev)}
            >
                 {isDeafened ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                <span className="sr-only">{isDeafened ? 'Undeafen' : 'Deafen'}</span>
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

// Wrapper component to handle the audio activity hook conditionally
const UserVoiceEntryWithActivity = (props: {
    user: User,
    stream: MediaStream | undefined,
    isCurrentUser: boolean,
    isCurrentUserSpeaking: boolean,
} & Omit<React.ComponentProps<typeof UserVoiceEntry>, 'isSpeaking' | 'stream'>) => {
    
    const isRemoteUserSpeaking = useAudioActivity(props.stream, !props.isMuted);
    const isSpeaking = props.isCurrentUser ? props.isCurrentUserSpeaking : isRemoteUserSpeaking;
    
    return <UserVoiceEntry {...props} isSpeaking={isSpeaking} />;
};

    