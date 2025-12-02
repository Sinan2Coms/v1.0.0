
'use client';

import { useTracks, useParticipants, useLocalParticipant, useRoomContext } from '@livekit/components-react';
import { Track } from 'livekit-client';
import { Mic, MicOff, PhoneOff, ScreenShare, ScreenShareOff } from 'lucide-react';
import { Button } from '../ui/button';
import { ScrollArea } from '../ui/scroll-area';
import { Separator } from '../ui/separator';
import { ParticipantTile } from './participant-tile';
import { translations } from '@/lib/translations';
import { cn } from '@/lib/utils';

interface CustomVoiceUIProps {
    onScreenShareChange: (isSharing: boolean) => void;
    t: typeof translations['en'];
}

export function CustomVoiceUI({ onScreenShareChange, t }: CustomVoiceUIProps) {
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();
  const participants = useParticipants();
  const audioTracks = useTracks([Track.Source.Audio], { onlySubscribed: true });
  
  const { isMicrophoneEnabled, isScreenShareEnabled } = localParticipant;

  const toggleScreenShare = () => {
    localParticipant.setScreenShareEnabled(!isScreenShareEnabled).then(() => {
        onScreenShareChange(!isScreenShareEnabled);
    });
  }

  const screenShareTrack = useTracks([Track.Source.ScreenShare], {
    participant: localParticipant,
  })[0];
  
  // Mute all remote participants
  const toggleMuteAll = () => {
    participants.forEach(p => {
        p.audioTracks.forEach(t => {
            if(t.track) {
                t.track.setMuted(!t.track.isMuted());
            }
        })
    })
  }

  return (
    <div className="flex flex-col h-full w-64 border-l bg-secondary/50 p-4">
      <div className="flex-1 min-h-0">
        <h3 className="font-bold text-lg mb-2">{t.voiceConnected}</h3>
        <ScrollArea className="flex-1 pr-2 h-full">
            <div className="space-y-4">
                <ParticipantTile
                    participant={localParticipant}
                    isLocal={true}
                />
                {participants.map((p) => (
                    <ParticipantTile key={p.sid} participant={p} />
                ))}
            </div>
        </ScrollArea>
      </div>

      <Separator className="my-4" />

      <div className="flex justify-around items-center">
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full w-12 h-12"
          onClick={() => localParticipant.setMicrophoneEnabled(!localParticipant.isMicrophoneEnabled)}
        >
          {isMicrophoneEnabled ? <Mic /> : <MicOff className="text-red-500" />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className={cn("rounded-full w-12 h-12", isScreenShareEnabled && "text-green-500")}
          onClick={toggleScreenShare}
        >
         {isScreenShareEnabled ? <ScreenShareOff className="text-red-500" /> : <ScreenShare />}
        </Button>
         <Button
          variant="destructive"
          size="icon"
          className="rounded-full w-12 h-12"
          onClick={() => room.disconnect()}
        >
          <PhoneOff />
        </Button>
      </div>
       {audioTracks.map(track => <audio key={track.publication.trackSid} ref={ref => { if(ref) ref.srcObject = track.publication.mediaStream! }} autoPlay />)}
    </div>
  );
}
