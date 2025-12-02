
'use client';
import { useEffect, useState } from 'react';
import {
  LiveKitRoom as LiveKitRoomComponent,
  VideoConference,
  formatChatMessageLinks,
  useTracks,
  LocalUserChoices,
} from '@livekit/components-react';
import { Track } from 'livekit-client';
import type { User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { translations } from '@/lib/translations';
import '@livekit/components-styles';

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
        <div className="flex flex-col flex-1 items-center justify-center bg-secondary/50">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
            <p className="mt-4 text-muted-foreground">{t.joinVoice}...</p>
        </div>
    );
  }

  return (
    <div className="w-64 border-l bg-secondary/50">
        <LiveKitRoomComponent
        video={false}
        audio={true}
        token={token}
        serverUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL}
        // Use the default user choices.
        // The user's choice is persisted in localStorage.
        data-lk-theme="default"
        style={{ height: '100dvh' }}
        onDisconnected={onLeave}
        >
        {/* Your custom component with basic video conferencing functionality. */}
        <VideoConference />
        </LiveKitRoomComponent>
    </div>
  );
}
