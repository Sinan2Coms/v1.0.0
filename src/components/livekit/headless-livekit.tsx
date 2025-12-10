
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

// Extend the window type to include our preload API
declare global {
  interface Window {
    electronAPI: {
      getLiveKitToken: (args: { room: string, username: string }) => Promise<{ token?: string, error?: string }>
    }
  }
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
        // Check if we are in an Electron environment
        if (window.electronAPI) {
          console.log('Electron environment detected, using IPC for token.');
          const data = await window.electronAPI.getLiveKitToken({
            room: roomName,
            username: user.displayName
          });

          if (data.error) {
            throw new Error(data.error);
          }
          if (data.token) {
            setToken(data.token);
          } else {
            throw new Error('Token was not returned from main process.');
          }
        } else {
           console.error('Non-Electron environment detected. LiveKit token fetching is not supported in a static web build.');
           toast({
                title: "Feature Not Available",
                description: "Voice and video features are only available in the desktop application.",
                variant: "destructive"
           });
           if(onLeave) onLeave();
        }
      } catch (e: any) {
        console.error(e);
        toast({
            title: "LiveKit Connection Failed",
            description: e.message || 'Could not get connection token.',
            variant: "destructive"
        })
        if (onLeave) {
            onLeave();
        }
      }
    })();
  }, [roomName, user.displayName, t, toast, onLeave]);

  if (token === '') {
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
      connectOptions={{ metadata: JSON.stringify({ name: user.displayName, photoURL: user.photoURL }) }}
      options={roomOptions}
    >
        {children}
    </LiveKitRoom>
  );
}
