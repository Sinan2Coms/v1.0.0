
'use client';
import { Participant, Track } from 'livekit-client';
import { useIsSpeaking, AudioTrack } from '@livekit/components-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { cn } from '@/lib/utils';
import { MicOff } from 'lucide-react';
import type { User } from '@/lib/types';
import { VolumeControl } from './volume-control';

interface ParticipantTileProps {
    participant: Participant;
    isLocal?: boolean;
}

export function ParticipantTile({ participant, isLocal = false }: ParticipantTileProps) {
  const isSpeaking = useIsSpeaking(participant);
  const metadata: User | undefined = participant.metadata ? JSON.parse(participant.metadata) : undefined;
  
  const displayName = metadata?.displayName || participant.identity;
  const photoURL = metadata?.photoURL;
  
  const isMuted = participant.isMicrophoneMuted;

  return (
    <div className="flex items-center gap-3 group" key={participant.sid}>
        {!isLocal && <AudioTrack participant={participant} />}
        <div className="relative">
            <Avatar className={cn("h-10 w-10 border-2", isSpeaking ? "border-green-500" : "border-transparent", "transition-all duration-100")}>
                <AvatarImage src={photoURL} alt={displayName} />
                <AvatarFallback>{displayName.charAt(0)}</AvatarFallback>
            </Avatar>
            {isMuted && (
                <div className="absolute bottom-0 right-0 bg-secondary rounded-full p-0.5">
                    <MicOff className="h-3 w-3 text-red-500" />
                </div>
            )}
        </div>
        <p className="font-semibold truncate flex-1">{displayName}</p>
        {!isLocal && (
            <VolumeControl participant={participant} />
        )}
    </div>
  );
}
