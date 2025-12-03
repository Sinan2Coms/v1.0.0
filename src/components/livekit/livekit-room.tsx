
'use client';
import { useEffect, useState } from 'react';
import {
  LiveKitRoom as LiveKitRoomComponent,
  useTracks,
} from '@livekit/components-react';
import type { User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { translations } from '@/lib/translations';
import '@livekit/components-styles';
import { CustomVoiceUI } from './custom-voice-ui';
import { RoomOptions, Track } from 'livekit-client';
import { ScreenShareView } from './screen-share-view';

interface LiveKitRoomProps {
  user: User;
  roomName: string;
  onLeave?: () => void;
  t: typeof translations['en'];
}

function RoomContent({ onLeave, t }: Omit<LiveKitRoomProps, 'user' | 'roomName'> & { onLeave?: () => void }) {
  const [isScreenShareEnabled, setIsScreenShareEnabled] = useState(false);
  const screenShareTracks = useTracks([Track.Source.ScreenShare]);

  useEffect(() => {
    setIsScreenShareEnabled(screenShareTracks.length > 0);
  }, [screenShareTracks]);

  const handleStopScreenShare = () => {
    // This is handled by the toggle in CustomVoiceUI now
  };
  
  if (isScreenShareEnabled) {
    return <ScreenShareView onStop={handleStopScreenShare} />;
  }

  return <CustomVoiceUI onScreenShareChange={setIsScreenShareEnabled} t={t} />;
}

export default function LiveKitRoom({
  user,
  roomName,
  onLeave,
  t,
}: LiveKitRoomProps) {
  const [token, setToken] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    let token = '';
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
  }, [roomName, user.displayName, t, toast]);

  if (token === '') {
    return (
        <div className="flex flex-col w-64 border-l bg-secondary/50 items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
            <p className="mt-4 text-muted-foreground text-sm p-4 text-center">{t.joinVoice}...</p>
        </div>
    );
  }

  const roomOptions: RoomOptions = {
    publishDefaults: {
        videoCodec: 'vp9',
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
      style={{ height: '100%' }}
      onDisconnected={onLeave}
      connectOptions={roomOptions}
      options={roomOptions}
    >
      <RoomContent onLeave={onLeave} t={t} />
    </LiveKitRoomComponent>
  );
}
