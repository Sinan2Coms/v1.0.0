
'use client';

import { useTracks, useParticipants, useLocalParticipant, useIsSpeaking, useRoomContext } from '@livekit/components-react';
import { Track } from 'livekit-client';
import { Mic, MicOff, PhoneOff, ScreenShare, ScreenShareOff } from 'lucide-react';
import { Button } from '../ui/button';
import { ScrollArea } from '../ui/scroll-area';
import { Separator } from '../ui/separator';
import { ParticipantTile } from './participant-tile';
import { translations } from '@/lib/translations';

interface CustomVoiceUIProps {
    onScreenShareChange: (isSharing: boolean) => void;
    t: typeof translations['en'];
}

export function CustomVoiceUI({ onScreenShareChange, t }: CustomVoiceUIProps) {
  const room = useRoomContext();
  const localParticipant = useLocalParticipant();
  const participants = useParticipants();
  const isSpeaking = useIsSpeaking(localParticipant.localParticipant);

  const audioTracks = useTracks([Track.Source.Audio], { onlySubscribed: true });
  const screenShareTracks = useTracks([Track.Source.ScreenShare]);

  const { isMuted, isScreenShareEnabled, toggleMicrophone, toggleScreenShare } = localParticipant;

  const handleToggleScreenShare = async () => {
    const isSharing = await toggleScreenShare();
    onScreenShareChange(!!isSharing);
  };

  return (
    <div className="flex flex-col h-full w-64 border-l bg-secondary/50 p-4">
      <div className="flex-1">
        <h3 className="font-bold text-lg mb-2">{t.voiceConnected}</h3>
        <ScrollArea className="flex-1 pr-2">
            <div className="space-y-4">
                <ParticipantTile
                    participant={localParticipant.localParticipant}
                    isSpeaking={isSpeaking}
                    isMuted={isMuted}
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
          onClick={toggleMicrophone}
        >
          {isMuted ? <MicOff className="text-red-500" /> : <Mic />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full w-12 h-12"
          onClick={handleToggleScreenShare}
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
