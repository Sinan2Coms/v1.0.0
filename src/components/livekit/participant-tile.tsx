
'use client';
import { Participant, Track } from 'livekit-client';
import {
  useTrackMuted,
  useIsSpeaking,
  AudioTrack,
} from '@livekit/components-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { VolumeControl } from './volume-control';
import { Mic, MicOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAudioActivity } from '@/hooks/use-audio-activity';

interface ParticipantTileProps {
  participant: Participant;
  isLocal: boolean;
}

export function ParticipantTile({ participant, isLocal }: ParticipantTileProps) {
  const isMuted = useTrackMuted(Track.Source.Microphone, { participant });
  const isSpeaking = useIsSpeaking(participant);

  let metadata;
  try {
    metadata = JSON.parse(participant.metadata || '{}');
  } catch (e) {
    metadata = {};
  }
  const { name, photoURL } = {
    name: metadata.displayName || participant.identity,
    photoURL: metadata.photoURL || '',
  };
  
  return (
    <div className={cn("flex items-center justify-between p-2 rounded-md", isSpeaking && "bg-sidebar-accent")}>
      <div className="flex items-center gap-2 overflow-hidden">
        <Avatar className="h-8 w-8">
          <AvatarImage src={photoURL} alt={name} />
          <AvatarFallback>{name.charAt(0)}</AvatarFallback>
        </Avatar>
        <p className="truncate text-sm font-medium">{name}</p>
      </div>
      <div className="flex items-center gap-1">
        {isMuted || !participant.isMicrophoneEnabled ? (
          <MicOff className="h-4 w-4 text-red-500" />
        ) : (
          <Mic className="h-4 w-4 text-muted-foreground" />
        )}
        {!isLocal && <VolumeControl participant={participant} />}
      </div>
      {!isLocal && <AudioTrack participant={participant} />}
    </div>
  );
}
