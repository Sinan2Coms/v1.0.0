
'use client';

import React, { useMemo, useRef } from 'react';
import { useTracks } from '@livekit/components-react';
import { Track } from 'livekit-client';

export function ScreenShareView() {
    const screenShareTracks = useTracks([Track.Source.ScreenShare]);
    
    const trackRef = useMemo(() => {
        return screenShareTracks.find(t => t.publication.isSubscribed)?.publication.track;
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
    
    if (!trackRef) {
        return (
            <div className="flex-1 h-full flex items-center justify-center bg-black/90">
                 <p className="text-white">No screen share active.</p>
            </div>
        );
    }

    return (
        <div className="flex-1 h-full flex items-center justify-center p-4 bg-black/90">
           <video ref={videoEl} className='w-full h-full object-contain' />
        </div>
    )
}
