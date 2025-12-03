
'use client';
import React, { useEffect, useMemo, useState, useRef } from 'react';
import {
  LiveKitRoom as LiveKitRoomComponent,
  useRoomContext,
  useTracks,
  useLocalParticipant,
  useParticipants,
} from '@livekit/components-react';
import type { User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { translations } from '@/lib/translations';
import '@livekit/components-styles';
import { RoomOptions, Track, ConnectionState } from 'livekit-client';
import { Mic, MicOff, PhoneOff, ScreenShare, ScreenShareOff } from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';
import { Separator } from '../ui/separator';
import { ScrollArea } from '../ui/scroll-area';
import { ParticipantTile } from './participant-tile';

function CustomVoiceUI({ t }: { t: typeof translations['en'] }) {
    const room = useRoomContext();
    const allParticipants = useParticipants(); // Includes local participant

    return (
        <div className="flex flex-col h-full">
            <header className="p-4">
                <h2 className="font-semibold">{t.voiceConnected}</h2>
                <p className="text-sm text-muted-foreground">{room.name}</p>
            </header>
            <ScrollArea className="flex-1 px-4">
                <div className="space-y-4">
                    {allParticipants.map((p) => (
                        <ParticipantTile key={p.sid} participant={p} isLocal={p.isLocal} />
                    ))}
                </div>
            </ScrollArea>
        </div>
    );
}


function InnerLiveKitRoom({ onScreenShareChange, t }: { onScreenShareChange: (isActive: boolean) => void; t: typeof translations['en'] }) {
    const room = useRoomContext();
    const { localParticipant } = useLocalParticipant();
    const screenShareTracks = useTracks([Track.Source.ScreenShare]);
    const isScreenShareEnabledByAnyone = screenShareTracks.length > 0;
    
    useEffect(() => {
        onScreenShareChange(isScreenShareEnabledByAnyone);
    }, [isScreenShareEnabledByAnyone, onScreenShareChange]);

    const { isMicrophoneEnabled, isScreenShareEnabled } = localParticipant;

    const toggleScreenShare = () => {
        localParticipant.setScreenShareEnabled(!isScreenShareEnabled);
    }

    if (room.state !== ConnectionState.Connected) {
        return (
            <div className="flex flex-col w-64 border-l bg-secondary/50 items-center justify-center h-full">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
                <p className="mt-4 text-muted-foreground text-sm p-4 text-center">{t.joinVoice}...</p>
            </div>
        );
    }
    
    return (
        <div className="flex flex-col w-64 h-full border-l bg-secondary/30">
            <div className="flex-1 flex flex-col min-h-0">
               <CustomVoiceUI t={t} />
            </div>
            <Separator />
            <div className="flex justify-around items-center p-2 bg-secondary/50">
                <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full w-12 h-12"
                    onClick={() => localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled)}
                    >
                    {isMicrophoneEnabled ? <Mic /> : <MicOff className="text-red-500" />}
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className={cn("rounded-full w-12 h-12", isScreenShareEnabled && "text-green-500")}
                    onClick={toggleScreenShare}
                    >
                    {isScreenShareEnabled ? <ScreenShareOff /> : <ScreenShare />}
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
        </div>
    );
}

interface LiveKitRoomProps {
  user: User;
  roomName: string;
  onLeave?: () => void;
  onScreenShareChange: (isActive: boolean) => void;
  t: typeof translations['en'];
}

export default function LiveKitRoom({
  user,
  roomName,
  onLeave,
  onScreenShareChange,
  t,
}: LiveKitRoomProps) {
  const [token, setToken] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    let token = '';
    const userMetadata = JSON.stringify({
        displayName: user.displayName,
        photoURL: user.photoURL,
    });

    (async () => {
      try {
        const resp = await fetch(
          `/api/livekit?room=${roomName}&username=${user.displayName}`
        );
        const data = await resp.json();
        token = data.token;
        setToken(token);
      } catch (e) {
        console.error(e);
        toast({
            title: t.featureUnderConstructionTitle,
            description: t.featureUnderConstructionDesc,
            variant: "destructive"
        })
      }
    })();
  }, [roomName, user.displayName, user.photoURL, t, toast]);

  if (token === '') {
    return (
        <div className="flex flex-col w-64 border-l bg-secondary/50 items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
            <p className="mt-4 text-muted-foreground text-sm p-4 text-center">{t.joinVoice}...</p>
        </div>
    );
  }

  const roomOptions: RoomOptions = {
    publishDefaults: {
        videoCodec: 'vp9',
        screenShareEncoding: { maxFramerate: 15, maxBitrate: 1_500_000 },
    },
    adaptiveStream: true,
  }

  return (
    <LiveKitRoomComponent
      video={true}
      audio={true}
      token={token}
      serverUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL}
      data-lk-theme="default"
      onDisconnected={onLeave}
      connectOptions={{...roomOptions, metadata: JSON.stringify({ displayName: user.displayName, photoURL: user.photoURL })}}
      options={roomOptions}
      className='flex'
    >
        <InnerLiveKitRoom onScreenShareChange={onScreenShareChange} t={t} />
    </LiveKitRoomComponent>
  );
}
