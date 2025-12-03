
'use client';

import { useTracks, useLocalParticipant, useRoomContext } from '@livekit/components-react';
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

interface ScreenShareViewProps {
    onStop: () => void;
}

export function ScreenShareView({ onStop }: ScreenShareViewProps) {
    const screenShareTracks = useTracks([Track.Source.ScreenShare]);
    const { localParticipant } = useLocalParticipant();
    
    // Find the first remote screen share track, otherwise use the local one.
    const trackRef = useMemo(() => {
        const remoteTrack = screenShareTracks.find(t => !t.participant.isLocal)?.publication.track;
        const localTrack = screenShareTracks.find(t => t.participant.isLocal)?.publication.track;
        return remoteTrack || localTrack;
    }, [screenShareTracks]);

    const videoEl = useRef<HTMLVideoElement>(null);

    React.useEffect(() => {
        if (videoEl.current && trackRef) {
            trackRef.attach(videoEl.current);
        }
        return () => {
            if (trackRef) {
                trackRef.detach();
            }
        }
    }, [trackRef]);
    
    const handleFullscreen = () => {
        if (videoEl.current?.requestFullscreen) {
            videoEl.current.requestFullscreen();
        }
    }
    
    const handleStopViewing = () => {
        if (localParticipant?.isScreenShareEnabled) {
            localParticipant.setScreenShareEnabled(false);
        }
        onStop();
    }

    if (!trackRef) {
        return (
             <div className="relative flex-1 bg-black/80 flex items-center justify-center p-4">
                <p className="text-muted-foreground text-center">Waiting for screen share...</p>
                 <Button
                    variant="secondary"
                    className="absolute top-4 right-4 z-10"
                    onClick={handleStopViewing}
                >
                    <X className="mr-2 h-4 w-4"/>
                    Close Viewer
                </Button>
            </div>
        )
    }

    return (
        <div className="relative flex-1 bg-black/80 flex items-center justify-center">
             <video ref={videoEl} autoPlay style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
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

                <Button
                    variant="secondary"
                    onClick={handleStopViewing}
                >
                    <X className="mr-2 h-4 w-4"/>
                    {localParticipant.isScreenShareEnabled ? 'Stop Sharing' : 'Stop Viewing'}
                </Button>
            </div>
        </div>
    );
}

    