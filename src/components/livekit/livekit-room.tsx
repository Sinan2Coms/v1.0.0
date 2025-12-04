
'use client';
import React, { useEffect, useMemo, useState } from 'react';
import {
  LiveKitRoom as LiveKitRoomComponent,
  useRoomContext,
  useTracks,
  useLocalParticipant,
  ParticipantTile,
  AudioTrack,
  useParticipants,
} from '@livekit/components-react';
import type { User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { translations } from '@/lib/translations';
import '@livekit/components-styles';
import { RoomOptions, Track, ConnectionState, RemoteParticipant } from 'livekit-client';
import { Mic, MicOff, PhoneOff, ScreenShare, ScreenShareOff } from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';
import { Separator } from '../ui/separator';
import { ScrollArea } from '../ui/scroll-area';

function ScreenShareView() {
    const videoEl = React.useRef<HTMLVideoElement>(null);

    const screenShareTracks = useTracks([Track.Source.ScreenShare]);
    
    const trackRef = useMemo(() => {
        return screenShareTracks.find(t => t.publication.isSubscribed)?.publication.track;
    }, [screenShareTracks]);

    useEffect(() => {
        const el = videoEl.current;
        if (el && trackRef) {
        trackRef.attach(el);
        return () => {
            trackRef.detach(el);
        };
        }
    }, [trackRef]);

    if (!trackRef) {
        return (
        <div className="flex-1 h-full flex items-center justify-center bg-black/90 p-4">
            <p className="text-white">Connecting to screen share...</p>
        </div>
        );
    }

    return (
        <div className="flex-1 h-full flex items-center justify-center p-4 bg-black/90">
        <video ref={videoEl} className="w-full h-full object-contain" />
        </div>
    );
}

function CustomVoiceUI({ t }: { t: typeof translations['en'] }) {
    const room = useRoomContext();
    const { localParticipant } = useLocalParticipant();
    const remoteParticipants = useParticipants();

    return (
        <div className="flex flex-col h-full">
            <header className="p-4">
                <h2 className="font-semibold">{t.voiceConnected}</h2>
                <p className="text-sm text-muted-foreground">{room.name}</p>
            </header>
            <ScrollArea className="flex-1 px-4">
                <div className="grid grid-cols-1 gap-4">
                    <ParticipantTile key={localParticipant.sid} participant={localParticipant} />
                    {remoteParticipants.map((p) => (
                        <ParticipantTile key={p.sid} participant={p} />
                    ))}
                    {remoteParticipants.map(p => <AudioTrack key={p.sid} participant={p} />)}
                </div>
            </ScrollArea>
        </div>
    );
}


function InnerLiveKitRoom({
  t
}: {
  t: typeof translations['en'];
}) {
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();
  const screenShareTracks = useTracks([Track.Source.ScreenShare]);
  const isScreenShareEnabledByAnyone = screenShareTracks.length > 0;
  
  const { isMicrophoneEnabled, isScreenShareEnabled: isLocalScreenShareEnabled } = localParticipant;

  const toggleScreenShare = () => {
      localParticipant.setScreenShareEnabled(!isLocalScreenShareEnabled);
  }

  if (room.state !== ConnectionState.Connected) {
      return (
          <div className="flex flex-col items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
              <p className="mt-4 text-muted-foreground text-sm p-4 text-center">{t.joinVoice}...</p>
          </div>
      );
  }
  
  return (
      <div className="flex flex-col w-full h-full border-l bg-secondary/30 flex-shrink-0">
          <div className="flex-1 flex flex-col min-h-0">
              {isScreenShareEnabledByAnyone ? <ScreenShareView /> : <CustomVoiceUI t={t} />}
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
                  className={cn("rounded-full w-12 h-12", isLocalScreenShareEnabled && "text-green-500")}
                  onClick={toggleScreenShare}
                  >
                  {isLocalScreenShareEnabled ? <ScreenShareOff /> : <ScreenShare />}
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
  t: typeof translations['en'];
}

export default function LiveKitRoom({
  user,
  roomName,
  onLeave,
  t,
  ...props
}: LiveKitRoomProps) {
  const [token, setToken] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      try {
        const resp = await fetch(
          `/api/livekit?room=${roomName}&username=${user.displayName}`
        );
        if (!resp.ok) {
            throw new Error('Failed to fetch token');
        }
        const data = await resp.json();
        setToken(data.token);
      } catch (e) {
        console.error(e);
        toast({
            title: t.featureUnderConstructionTitle,
            description: t.featureUnderConstructionDesc,
            variant: "destructive"
        })
        if (onLeave) {
            onLeave();
        }
      }
    })();
  }, [roomName, user.displayName, t, toast, onLeave]);

  if (token === '') {
    return (
        <div className="flex flex-col w-80 border-l bg-secondary/50 items-center justify-center h-full flex-shrink-0">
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
      video={false}
      audio={true}
      token={token}
      serverUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL}
      data-lk-theme="default"
      onDisconnected={onLeave}
      connectOptions={{...roomOptions, metadata: JSON.stringify({ displayName: user.displayName, photoURL: user.photoURL })}}
      options={roomOptions}
      className='flex-shrink-0 w-80'
    >
        <InnerLiveKitRoom t={t} {...props} />
    </LiveKitRoomComponent>
  );
}
