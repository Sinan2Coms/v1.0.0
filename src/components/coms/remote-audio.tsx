
'use client';

import { useEffect, useRef } from 'react';

interface RemoteAudioProps {
    streams: Map<string, MediaStream>;
    viewingScreenShareOf: string | null;
}

export function RemoteAudio({ streams, viewingScreenShareOf }: RemoteAudioProps) {
    const audioRefs = useRef<Map<string, HTMLAudioElement>>(new Map());

    useEffect(() => {
        const newRefs = new Map();
        
        streams.forEach((stream, userId) => {
            // Don't create an audio element for the user whose screen we are viewing,
            // as their audio will be part of the video stream.
            if (userId === viewingScreenShareOf) {
                // Clean up old audio element if we just started viewing this user
                const existingAudioEl = audioRefs.current.get(userId);
                if (existingAudioEl) {
                    existingAudioEl.remove();
                    audioRefs.current.delete(userId);
                }
                return;
            }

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

        // Cleanup old audio elements for users who are no longer in the stream map
        audioRefs.current.forEach((audioEl, userId) => {
            if (!newRefs.has(userId)) {
                audioEl.remove();
            }
        });

        audioRefs.current = newRefs;

        // Final cleanup when component unmounts
        return () => {
            audioRefs.current.forEach(audioEl => audioEl.remove());
        };
    }, [streams, viewingScreenShareOf]);

    return null;
}
