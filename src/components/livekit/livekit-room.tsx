
'use client';
import React, { useEffect, useMemo, useState } from 'react';
import {
  useRoomContext,
  useTracks,
  useLocalParticipant,
} from '@livekit/components-react';
import type { User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { translations } from '@/lib/translations';
import '@livekit/components-styles';
import { RoomOptions, Track, ConnectionState } from 'livekit-client';
import { Mic, MicOff, PhoneOff, ScreenShare, ScreenShareOff } from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';
import { Separator } from '../ui/separator';
import { ScrollArea } from '../ui/scroll-area';
import { ParticipantTile } from './participant-tile';


export function ScreenShareView() {
    const videoEl = React.useRef<HTMLVideoElement>(null);

    const screenShareTracks = useTracks([Track.Source.ScreenShare]);
    
    const trackRef = useMemo(() => {
        return screenShareTracks.find(t => t.publication.isSubscribed)?.publication.track;
    }, [screenShareTracks]);

    useEffect(() => {
        const el = videoEl.current;
        if (el && trackRef) {
        trackRef.attach(el);
        return () => {
            trackRef.detach(el);
        };
        }
    }, [trackRef]);

    if (!trackRef) {
        return (
        <div className="flex-1 h-full flex items-center justify-center bg-black/90 p-4">
            <p className="text-white">Connecting to screen share...</p>
        </div>
        );
    }

    return (
        <div className="flex-1 h-full flex items-center justify-center p-4 bg-black/90">
        <video ref={videoEl} className="w-full h-full object-contain" />
        </div>
    );
}
