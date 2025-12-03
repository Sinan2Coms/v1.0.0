
'use client';
import { useTracks, useRoomContext } from '@livekit/components-react';
import { Track } from 'livekit-client';

export function useScreenShare(roomName?: string | null) {
  const room = useRoomContext();
  const screenShareTracks = useTracks([Track.Source.ScreenShare], { room: room });
  const isScreenShareEnabled = screenShareTracks.length > 0;
  
  const stopScreenShare = () => {
    if (room.localParticipant.isScreenShareEnabled) {
      room.localParticipant.setScreenShareEnabled(false);
    }
  };

  return { isScreenShareEnabled, stopScreenShare };
}
