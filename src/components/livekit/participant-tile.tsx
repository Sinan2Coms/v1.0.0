
'use client';
import { Participant, Track } from 'livekit-client';
import { useIsSpeaking } from '@livekit/components-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { cn } from '@/lib/utils';
import { MicOff } from 'lucide-react';
import type { User } from '@/lib/types';


interface ParticipantTileProps {
    participant: Participant;
    isSpeaking?: boolean; // Optional for remote, required for local
    isMuted?: boolean; // Optional for remote, required for local
}

export function ParticipantTile({ participant, ...props }: ParticipantTileProps) {
  const isSpeaking = useIsSpeaking(participant);
  const metadata: User | undefined = participant.metadata ? JSON.parse(participant.metadata) : undefined;
  
  const displayName = metadata?.displayName || participant.identity;
  const photoURL = metadata?.photoURL;
  
  const finalIsSpeaking = props.isSpeaking !== undefined ? props.isSpeaking : isSpeaking;
  const isMuted = props.isMuted !== undefined ? props.isMuted : participant.isMicrophoneMuted;

  return (
    <div className="flex items-center gap-3">
        <div className="relative">
            <Avatar className={cn("h-10 w-10 border-2", finalIsSpeaking ? "border-green-500" : "border-transparent", "transition-all duration-100")}>
                <AvatarImage src={photoURL} alt={displayName} />
                <AvatarFallback>{displayName.charAt(0)}</AvatarFallback>
            </Avatar>
            {isMuted && (
                <div className="absolute bottom-0 right-0 bg-secondary rounded-full p-0.5">
                    <MicOff className="h-3 w-3 text-red-500" />
                </div>
            )}
        </div>
      <p className="font-semibold truncate">{displayName}</p>
    </div>
  );
}
