
'use client';
import React, { useEffect, useState } from 'react';
import { LiveKitRoom } from '@livekit/components-react';
import type { User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { translations } from '@/lib/translations';
import { RoomOptions } from 'livekit-client';

interface HeadlessLiveKitProps {
  user: User;
  roomName: string;
  onLeave?: () => void;
  t: typeof translations['en'];
  children?: React.ReactNode;
}

export default function HeadlessLiveKit({
  user,
  roomName,
  onLeave,
  t,
  children
}: HeadlessLiveKitProps) {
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
    // We can show a small loading indicator or nothing at all
    return null;
  }

  const roomOptions: RoomOptions = {
    publishDefaults: {
        videoCodec: 'vp9',
        screenShareEncoding: { maxFramerate: 15, maxBitrate: 1_500_000 },
    },
    adaptiveStream: true,
  }

  return (
    <LiveKitRoom
      video={false}
      audio={true}
      token={token}
      serverUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL}
      onDisconnected={onLeave}
      connectOptions={{...roomOptions, metadata: JSON.stringify({ name: user.displayName, photoURL: user.photoURL })}}
      options={roomOptions}
    >
        {children}
    </LiveKitRoom>
  );
}
