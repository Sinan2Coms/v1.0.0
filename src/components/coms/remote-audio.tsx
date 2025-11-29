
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

        const currentAudioElements = new Map<string, HTMLAudioElement>();
        audioContainerRef.current.childNodes.forEach(node => {
            const audioEl = node as HTMLAudioElement;
            const userId = audioEl.dataset.userId;
            if (userId) {
                currentAudioElements.set(userId, audioEl);
            }
        });

        streams.forEach((stream, userId) => {
            // Don't play separate audio for the user whose screen is being viewed
            if (userId === viewingScreenShareOf) {
                if (currentAudioElements.has(userId)) {
                    audioContainerRef.current?.removeChild(currentAudioElements.get(userId)!);
                }
                return;
            }
            
            let audioEl = currentAudioElements.get(userId);
            if (!audioEl) {
                audioEl = document.createElement('audio');
                audioEl.dataset.userId = userId;
                audioEl.autoplay = true;
                audioContainerRef.current?.appendChild(audioEl);
            }

            if (audioEl.srcObject !== stream) {
                audioEl.srcObject = stream;
            }
        });

        // Remove audio elements for users who are no longer streaming
        currentAudioElements.forEach((audioEl, userId) => {
            if (!streams.has(userId)) {
                audioContainerRef.current?.removeChild(audioEl);
            }
        });

    }, [streams, viewingScreenShareOf]);

    return <div ref={audioContainerRef} />;
}

    