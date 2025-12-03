
'use client';

import { useTracks, useRoomContext } from '@livekit/components-react';
import { Track } from 'livekit-client';
import { Maximize, X } from 'lucide-react';
import { Button } from '../ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import React, { useMemo, useRef } from 'react';

export function ScreenShareView() {
    const room = useRoomContext();
    const screenShareTracks = useTracks([Track.Source.ScreenShare]);
    
    const trackRef = useMemo(() => {
        const remoteTrack = screenShareTracks.find(t => t.publication.isSubscribed && t.participant.identity !== room.localParticipant.identity)?.publication.track;
        const localTrack = screenShareTracks.find(t => t.participant.isLocal)?.publication.track;
        return remoteTrack || localTrack;
    }, [screenShareTracks, room.localParticipant.identity]);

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
             <video ref={videoEl} width="100%" height="100%" style={{ objectFit: 'contain' }} />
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
