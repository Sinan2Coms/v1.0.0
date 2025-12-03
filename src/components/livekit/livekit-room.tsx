
'use client';
import React, { useEffect, useMemo, useState, useRef } from 'react';
import {
  LiveKitRoom as LiveKitRoomComponent,
  useRoomContext,
  useTracks,
  useLocalParticipant,
  useParticipants,
  useIsSpeaking,
} from '@livekit/components-react';
import type { User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { translations } from '@/lib/translations';
import '@livekit/components-styles';
import { RoomOptions, Track, Participant, ConnectionState } from 'livekit-client';
import { Maximize, X, Mic, MicOff, PhoneOff, ScreenShare, ScreenShareOff } from 'lucide-react';
import { Button } from '../ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Separator } from '../ui/separator';

type ParticipantViewProps = {
    participant: Participant,
    trackSource: Track.Source.Camera | Track.Source.ScreenShare,
    onDoubleClick?: () => void,
}

function ParticipantView({ participant, trackSource, onDoubleClick }: ParticipantViewProps) {
    const videoEl = useRef<HTMLVideoElement>(null);
    const isSpeaking = useIsSpeaking(participant);

    const track = useTracks([trackSource], { participant }).find(t => t.publication.isSubscribed);

    React.useEffect(() => {
        const el = videoEl.current;
        if (el && track?.publication.track) {
            track.publication.track.attach(el);
        }
        return () => {
            if (el && track?.publication.track) {
                track.publication.track.detach(el);
            }
        }
    }, [track]);

    const metadata: User | undefined = participant.metadata ? JSON.parse(participant.metadata) : undefined;
    const displayName = metadata?.displayName || participant.identity;
    const photoURL = metadata?.photoURL;
    
    return (
        <div 
            onDoubleClick={onDoubleClick}
            className={cn(
                "relative flex items-center justify-center bg-secondary rounded-lg overflow-hidden h-full w-full",
                isSpeaking && trackSource !== Track.Source.ScreenShare && "ring-2 ring-green-500",
                onDoubleClick && "cursor-pointer"
            )}
        >
            <video ref={videoEl} width="100%" height="100%" style={{ objectFit: 'contain' }} />
            {!track && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                    <Avatar className="h-16 w-16">
                        <AvatarImage src={photoURL} alt={displayName} />
                        <AvatarFallback>{displayName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <p className="font-semibold">{displayName}</p>
                    {trackSource === Track.Source.ScreenShare && <p className='text-sm text-muted-foreground'>Stream Paused</p>}
                </div>
            )}
        </div>
    )
}

function InnerLiveKitRoom({ onScreenShareChange, t }: { onScreenShareChange: (isActive: boolean) => void, t: typeof translations['en'] }) {
    const room = useRoomContext();
    const { localParticipant } = useLocalParticipant();
    const participants = useParticipants();

    const allParticipants = [localParticipant, ...participants];
    
    const screenShareTracks = useTracks([Track.Source.ScreenShare]);
    const isScreenShareActive = screenShareTracks.length > 0;
    const screenShareParticipant = screenShareTracks[0]?.participant;

    useEffect(() => {
        onScreenShareChange(isScreenShareActive);
    }, [isScreenShareActive, onScreenShareChange]);

    const [mainParticipant, setMainParticipant] = useState<Participant | undefined>(screenShareParticipant || participants[0] || localParticipant);

    useEffect(() => {
        if (screenShareParticipant) {
            setMainParticipant(screenShareParticipant);
        } else {
            // If screen share ends, default to first remote participant or self
            setMainParticipant(participants[0] || localParticipant);
        }
    }, [screenShareParticipant, participants, localParticipant]);
    
    const filmstripParticipants = allParticipants.filter(p => p !== mainParticipant);

    const mainTrackSource = (mainParticipant && mainParticipant === screenShareParticipant) ? Track.Source.ScreenShare : Track.Source.Camera;

    const handleTileDoubleClick = (participant: Participant) => {
        setMainParticipant(participant);
    }
    
    const { isMicrophoneEnabled, isScreenShareEnabled } = localParticipant;

    const toggleScreenShare = () => {
        localParticipant.setScreenShareEnabled(!isScreenShareEnabled);
    }

    if (room.state !== ConnectionState.Connected) {
        return (
            <div className="flex flex-col flex-1 border-l bg-secondary/50 items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
                <p className="mt-4 text-muted-foreground text-sm p-4 text-center">{t.joinVoice}...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col flex-1 h-full bg-background">
            {/* Main View */}
            <div className="flex-1 flex items-center justify-center p-2 bg-black/80">
                {mainParticipant && <ParticipantView participant={mainParticipant} trackSource={mainTrackSource} />}
            </div>
            
            {/* Filmstrip View */}
            {filmstripParticipants.length > 0 && (
                <div className={cn("flex items-center justify-center gap-2 p-2 bg-secondary/30 h-32")}>
                    {filmstripParticipants.map(p => (
                       <div key={p.sid} className="h-full">
                         <ParticipantView
                            participant={p}
                            trackSource={p === screenShareParticipant ? Track.Source.ScreenShare : Track.Source.Camera}
                            onDoubleClick={() => handleTileDoubleClick(p)}
                        />
                       </div>
                    ))}
                </div>
            )}

            <Separator />
            
            {/* Controls */}
             <div className="flex justify-around items-center p-2">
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
        <div className="flex flex-col flex-1 border-l bg-secondary/50 items-center justify-center">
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
      className='flex-1'
    >
        <InnerLiveKitRoom onScreenShareChange={onScreenShareChange} t={t} />
    </LiveKitRoomComponent>
  );
}
