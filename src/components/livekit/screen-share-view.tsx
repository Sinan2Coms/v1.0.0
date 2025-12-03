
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
    
    return (
        <div className="flex-1 flex items-center justify-center p-2 bg-black/80 h-full w-full">
           <video ref={videoEl} className='w-full h-full object-contain' />
        </div>
    )
}
