
'use client';
import React, { useEffect, useMemo, useState, useRef } from 'react';
import {
  LiveKitRoom as LiveKitRoomComponent,
  useRoomContext,
  useTracks,
  useLocalParticipant,
  useParticipants
} from '@livekit/components-react';
import type { User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { translations } from '@/lib/translations';
import '@livekit/components-styles';
import { CustomVoiceUI } from './custom-voice-ui';
import { RoomOptions, Track } from 'livekit-client';
import { Maximize, X } from 'lucide-react';
import { Button } from '../ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

function ScreenShareView() {
    const room = useRoomContext();
    const screenShareTracks = useTracks([Track.Source.ScreenShare]);
    
    const trackRef = useMemo(() => {
        const remoteTrack = screenShareTracks.find(t => t.publication.isSubscribed && !t.participant.isLocal)?.publication.track;
        const localTrack = screenShareTracks.find(t => t.participant.isLocal)?.publication.track;
        return remoteTrack || localTrack;
    }, [screenShareTracks]);

    const videoEl = useRef<HTMLVideoElement>(null);

    React.useEffect(() => {
        const el = videoEl.current;
        if (el && trackRef) {
            trackRef.attach(el);
        }
        return () => {
            if (el && trackRef) {
                trackRef.detach(el);
            }
        }
    }, [trackRef]);
    
    const handleFullscreen = () => {
        if (videoEl.current?.requestFullscreen) {
            videoEl.current.requestFullscreen();
        }
    }
    
    const handleStopSharing = () => {
        if (room.localParticipant.isScreenShareEnabled) {
            room.localParticipant.setScreenShareEnabled(false);
        }
    }

    if (!trackRef) {
        return (
             <div className="relative flex-1 bg-black/80 flex items-center justify-center p-4">
                <p className="text-muted-foreground text-center">Waiting for screen share...</p>
                 {room.localParticipant.isScreenShareEnabled && (
                    <Button
                        variant="secondary"
                        className="absolute top-4 right-4 z-10"
                        onClick={handleStopSharing}
                    >
                        <X className="mr-2 h-4 w-4"/>
                        Stop Sharing
                    </Button>
                )}
            </div>
        )
    }

    return (
        <div className="relative flex-1 bg-background flex items-center justify-center p-4">
             <video ref={videoEl} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            <div className='absolute top-4 right-4 z-10 flex gap-2'>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                             <Button
                                variant="secondary"
                                size="icon"
                                onClick={handleFullscreen}
                            >
                                <Maximize className="h-4 w-4"/>
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Fullscreen</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                {room.localParticipant.isScreenShareEnabled &&
                    <Button
                        variant="destructive"
                        onClick={handleStopSharing}
                    >
                        <X className="mr-2 h-4 w-4"/>
                        Stop Sharing
                    </Button>
                }
            </div>
        </div>
    );
}


const InnerLiveKitRoom = ({ t }: { t: typeof translations['en'] }) => {
  const screenShareTracks = useTracks([Track.Source.ScreenShare]);
  const isScreenShareEnabled = screenShareTracks.length > 0;

  return (
    <div className="w-64 border-l bg-secondary/50 h-full flex flex-col">
      {isScreenShareEnabled ? <ScreenShareView /> : <CustomVoiceUI t={t} />}
    </div>
  );
};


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
        <div className="flex flex-col w-64 border-l bg-secondary/50 items-center justify-center">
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
      connectOptions={roomOptions}
      options={roomOptions}
    >
        <InnerLiveKitRoom t={t} />
    </LiveKitRoomComponent>
  );
}
