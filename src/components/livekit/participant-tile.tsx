
'use client';
import React from 'react';
import type { Participant } from 'livekit-client';
import { AudioTrack, useParticipantInfo } from '@livekit/components-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { VolumeControl } from './volume-control';
import { MicOff } from 'lucide-react';
import { useAudioActivity } from '@/hooks/use-audio-activity';
import { cn } from '@/lib/utils';
import { useTracks } from '@livekit/components-react';
import { Track } from 'livekit-client';

interface ParticipantTileProps {
  participant: Participant;
  isLocal: boolean;
}

export function ParticipantTile({ participant, isLocal }: ParticipantTileProps) {
    const { metadata } = useParticipantInfo({participant});
    const { isMicrophoneEnabled } = participant;
    const micTrack = useTracks([Track.Source.Microphone], { participant: participant })[0]?.publication.track;
    const isSpeaking = useAudioActivity(micTrack?.mediaStream, isMicrophoneEnabled);

    const userMetadata = metadata ? JSON.parse(metadata) : {};

    return (
        <div className="flex items-center gap-3 p-2 rounded-lg bg-sidebar-accent relative group/participant">
             <div className={cn("relative rounded-full transition-all duration-200", isSpeaking && "ring-2 ring-primary")}>
                <Avatar className="h-10 w-10">
                    <AvatarImage src={userMetadata.photoURL} />
                    <AvatarFallback>{participant.identity.charAt(0)}</AvatarFallback>
                </Avatar>
                {!isMicrophoneEnabled && (
                    <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center">
                        <MicOff className="h-5 w-5 text-white" />
                    </div>
                )}
            </div>
            <p className="flex-1 truncate font-medium">{participant.identity}</p>
            <div className='opacity-0 group-hover/participant:opacity-100 transition-opacity'>
              {!isLocal && <VolumeControl participant={participant} />}
            </div>
            {!isLocal && <AudioTrack participant={participant} />}
        </div>
    );
}
