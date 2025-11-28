
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  collection,
  doc,
  addDoc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  getDocs,
  writeBatch,
  type Firestore,
  DocumentData,
} from 'firebase/firestore';
import { useToast } from './use-toast';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function useWebRTC(
  firestore: Firestore,
  userId?: string,
  roomId?: string
) {
  const { toast } = useToast();
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const roomRef = useRef<DocumentData | null>(null);

  const cleanup = useCallback(async () => {
    localStream?.getTracks().forEach((track) => track.stop());
    
    peerConnectionsRef.current.forEach(pc => pc.close());
    peerConnectionsRef.current.clear();
    
    if (roomRef.current) {
        const callsQuery = collection(firestore, 'webrtc', roomRef.current.id, 'calls');
        const callsSnapshot = await getDocs(callsQuery);
        const batch = writeBatch(firestore);
        callsSnapshot.forEach(callDoc => batch.delete(callDoc.ref));
        await batch.commit();
        
        await deleteDoc(roomRef.current.ref);
    }

    setLocalStream(null);
    setRemoteStream(null);
    setIsSharingScreen(false);
    roomRef.current = null;
  }, [localStream, firestore]);

  const joinRoom = useCallback(async () => {
    if (!firestore || !userId || !roomId) return;
    
    const roomDocRef = doc(firestore, 'webrtc', roomId);
    roomRef.current = { ref: roomDocRef, id: roomId };
    
    const callsCollection = collection(firestore, 'webrtc', roomId, 'calls');

    onSnapshot(doc(collection(firestore, 'users'), userId), (userDoc) => {
        const otherUsersInRoom = []; // This needs to be populated from your voiceChatUsers state
        
        otherUsersInRoom.forEach(peerId => {
            if (peerId !== userId && !peerConnectionsRef.current.has(peerId)) {
                const pc = new RTCPeerConnection(ICE_SERVERS);
                peerConnectionsRef.current.set(peerId, pc);
                // setup pc listeners
            }
        });
    });

  }, [firestore, userId, roomId]);

  const leaveRoom = useCallback(() => {
    cleanup();
  }, [cleanup]);

  const startScreenShare = useCallback(async () => {
    if (!firestore || !userId || !roomId) return;

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      setLocalStream(stream);
      setIsSharingScreen(true);
      
      stream.getTracks()[0].onended = () => {
          stopScreenShare();
      };

      const sessionDocRef = doc(firestore, 'webrtc', roomId);
      const offerCandidates = collection(sessionDocRef, 'offerCandidates', userId);
      const answerCandidates = collection(sessionDocRef, 'answerCandidates', userId);

      const pc = new RTCPeerConnection(ICE_SERVERS);

      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      pc.onicecandidate = event => {
        if(event.candidate) {
          addDoc(offerCandidates, event.candidate.toJSON());
        }
      };

      const offerDescription = await pc.createOffer();
      await pc.setLocalDescription(offerDescription);
      
      const offer = {
        sdp: offerDescription.sdp,
        type: offerDescription.type,
        uid: userId,
      };

      await setDoc(sessionDocRef, { offer }, { merge: true });

      onSnapshot(sessionDocRef, async (snapshot) => {
        const data = snapshot.data();
        if (!pc.currentRemoteDescription && data?.answer) {
          const answerDescription = new RTCSessionDescription(data.answer);
          await pc.setRemoteDescription(answerDescription);
        }
      });

      onSnapshot(collection(sessionDocRef, 'answerCandidates'), (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const candidate = new RTCIceCandidate(change.doc.data());
            pc.addIceCandidate(candidate);
          }
        });
      });

      peerConnectionsRef.current.set('presenter', pc);

    } catch (error) {
      console.error("Error starting screen share:", error);
      toast({
        title: "Screen Share Failed",
        description: "Could not start screen sharing. Please check browser permissions.",
        variant: "destructive",
      });
    }
  }, [firestore, userId, roomId, toast]);

  const stopScreenShare = useCallback(() => {
    cleanup();
  }, [cleanup]);

  // Effect for viewers to receive the stream
  useEffect(() => {
    if (isSharingScreen || !firestore || !userId || !roomId) return;

    const pc = new RTCPeerConnection(ICE_SERVERS);

    pc.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
    };

    const sessionDocRef = doc(firestore, 'webrtc', roomId);

    const unsub = onSnapshot(sessionDocRef, async (snapshot) => {
        const data = snapshot.data();
        if (data?.offer && !pc.currentRemoteDescription) {
            const offerDescription = new RTCSessionDescription(data.offer);
            await pc.setRemoteDescription(offerDescription);

            const answerDescription = await pc.createAnswer();
            await pc.setLocalDescription(answerDescription);

            const answer = {
                type: answerDescription.type,
                sdp: answerDescription.sdp,
                uid: userId
            };

            await updateDoc(sessionDocRef, { answer });

            pc.onicecandidate = event => {
                event.candidate && addDoc(collection(sessionDocRef, 'answerCandidates', userId), event.candidate.toJSON());
            };
            
            onSnapshot(collection(sessionDocRef, 'offerCandidates', data.offer.uid), (snapshot) => {
                snapshot.docChanges().forEach((change) => {
                    if (change.type === 'added') {
                        let data = change.doc.data();
                        pc.addIceCandidate(new RTCIceCandidate(data));
                    }
                });
            });
        }
        
        if (!snapshot.exists() && remoteStream) { // Stream ended
            setRemoteStream(null);
        }
    });

    peerConnectionsRef.current.set('viewer', pc);
    
    return () => unsub();

  }, [isSharingScreen, firestore, userId, roomId, remoteStream]);

  return {
    localStream,
    remoteStream,
    isSharingScreen,
    startScreenShare,
    stopScreenShare,
    joinRoom,
    leaveRoom,
  };
}
