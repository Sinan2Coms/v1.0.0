
'use client';

import { useEffect, useRef } from 'react';

interface RemoteAudioProps {
    streams: Map<string, MediaStream>;
}

export function RemoteAudio({ streams }: RemoteAudioProps) {
    const audioRefs = useRef<Map<string, HTMLAudioElement>>(new Map());

    useEffect(() => {
        const newRefs = new Map();
        
        streams.forEach((stream, userId) => {
            let audioEl = audioRefs.current.get(userId);
            if (!audioEl) {
                audioEl = document.createElement('audio');
                audioEl.autoplay = true;
                document.body.appendChild(audioEl);
            }
            if (audioEl.srcObject !== stream) {
                audioEl.srcObject = stream;
            }
            newRefs.set(userId, audioEl);
        });

        // Cleanup old audio elements
        audioRefs.current.forEach((audioEl, userId) => {
            if (!newRefs.has(userId)) {
                audioEl.remove();
            }
        });

        audioRefs.current = newRefs;

        return () => {
            audioRefs.current.forEach(audioEl => audioEl.remove());
        };
    }, [streams]);

    return null;
}
