
'use client';

import { useTracks } from '@livekit/components-react';
import { Track } from 'livekit-client';
import { X } from 'lucide-react';
import { Button } from '../ui/button';

interface ScreenShareViewProps {
    onStop: () => void;
}

export function ScreenShareView({ onStop }: ScreenShareViewProps) {
    const screenShareTracks = useTracks([Track.Source.ScreenShare]);

    const track = screenShareTracks.length > 0 ? screenShareTracks[0] : null;

    return (
        <div className="relative flex-1 bg-black/80 flex items-center justify-center">
             {track && <video ref={ref => { if(ref) ref.srcObject = track.publication.mediaStream!}} autoPlay style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
            <Button
                variant="destructive"
                className="absolute top-4 right-4 z-10"
                onClick={onStop}
            >
                <X className="mr-2 h-4 w-4"/>
                Stop Viewing
            </Button>
        </div>
    );
}
