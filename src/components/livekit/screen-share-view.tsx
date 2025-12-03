
'use client';
import { useMemo, useRef, useEffect } from 'react';
import { Room, Track } from 'livekit-client';
import { RoomContext, useTracks } from '@livekit/components-react';

export function ScreenShareView({ room }: { room: Room }) {
  const videoEl = useRef<HTMLVideoElement>(null);

  const screenShareTracks = useTracks([Track.Source.ScreenShare], { room });
  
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

export default function ScreenShareViewWrapper(props: { room: Room | null }) {
    if (!props.room) {
        return (
            <div className="flex-1 h-full flex items-center justify-center bg-black/90 p-4">
                <p className="text-white">Waiting for room...</p>
            </div>
        );
    }
    return (
        <RoomContext.Provider value={props.room}>
            <ScreenShareView room={props.room} />
        </RoomContext.Provider>
    );
}
