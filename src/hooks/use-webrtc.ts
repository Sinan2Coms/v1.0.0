
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  collection,
  doc,
  addDoc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  writeBatch,
  setDoc,
  type Firestore,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { useToast } from './use-toast';
import type { User } from '@/lib/types';

// This hook is currently disabled as part of the v1.8.5 rollback.
// The implementation was unstable and is being preserved here for future development.

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function useWebRTC(firestore: Firestore | null, currentUser: User | null, roomId?: string) {
  const { toast } = useToast();
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  
  // All functionality is disabled
  const startScreenShare = useCallback(async () => {
    toast({
        title: "Feature Disabled",
        description: "Voice and video features are temporarily disabled for maintenance.",
        variant: "destructive"
    });
  }, [toast]);

  const stopScreenShare = useCallback(async () => {
    // Disabled
  }, []);
  
  const joinRoom = useCallback(async () => {
    toast({
        title: "Feature Disabled",
        description: "Voice and video features are temporarily disabled for maintenance.",
        variant: "destructive"
    });
    return false;
  }, [toast]);
  
  const leaveRoom = useCallback(() => {
    // Disabled
  }, []);

  return {
    localStream: null,
    remoteStreams: new Map(),
    isSharingScreen: false,
    startScreenShare,
    stopScreenShare,
    joinRoom,
    leaveRoom,
    usersSharingScreen: [],
    voiceChatUsers: [],
  };
}
