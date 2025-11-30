
'use client';

import { useEffect, useRef } from 'react';

interface RemoteAudioProps {
    streams: Map<string, MediaStream>;
    viewingScreenShareOf: string | null;
}

export function RemoteAudio({ streams, viewingScreenShareOf }: RemoteAudioProps) {
    const audioContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!audioContainerRef.current) return;

        const activeAudioElements = new Set<string>();

        streams.forEach((stream, userId) => {
            // Don't play separate audio for the user whose screen is being viewed,
            // as their video element will handle the audio.
            if (userId === viewingScreenShareOf) {
                return;
            }
            
            activeAudioElements.add(userId);
            let audioEl = document.getElementById(`audio-${userId}`) as HTMLAudioElement;
            
            if (!audioEl) {
                audioEl = document.createElement('audio');
                audioEl.id = `audio-${userId}`;
                audioEl.autoplay = true;
                audioContainerRef.current?.appendChild(audioEl);
            }

            if (audioEl.srcObject !== stream) {
                audioEl.srcObject = stream;
            }
        });

        // Clean up audio elements for users who are no longer streaming
        if (audioContainerRef.current) {
            const children = Array.from(audioContainerRef.current.children);
            children.forEach(child => {
                const audioEl = child as HTMLAudioElement;
                const userId = audioEl.id.replace('audio-', '');
                if (!activeAudioElements.has(userId)) {
                    audioEl.srcObject = null; // Detach stream
                    audioContainerRef.current?.removeChild(audioEl);
                }
            });
        }

    }, [streams, viewingScreenShareOf]);

    return <div ref={audioContainerRef} style={{ display: 'none' }} />;
}
