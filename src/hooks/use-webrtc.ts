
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
  setDoc,
  type Firestore,
  DocumentData,
  query,
  where,
} from 'firebase/firestore';
import { useToast } from './use-toast';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

// Custom hook for WebRTC
export function useWebRTC(firestore: Firestore, userId?: string, roomId?: string) {
  const { toast } = useToast();
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  
  const cleanup = useCallback(async () => {
    localStream?.getTracks().forEach((track) => track.stop());
    setLocalStream(null);

    peerConnectionsRef.current.forEach((pc) => pc.close());
    peerConnectionsRef.current.clear();
    setRemoteStreams(new Map());

    setIsSharingScreen(false);

    // Clean up firestore signaling data for this user
    if (userId && roomId) {
        const callsQuery = query(collection(firestore, 'webrtc', roomId, 'calls'), where('callerId', '==', userId));
        const callsSnapshot = await getDocs(callsQuery);
        const batch = writeBatch(firestore);
        callsSnapshot.forEach(callDoc => batch.delete(callDoc.ref));
        await batch.commit();
    }
  }, [localStream, userId, roomId, firestore]);

  const joinRoom = useCallback(async () => {
    if (!userId || !roomId) return;
    
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        setLocalStream(stream);

        const roomRef = doc(firestore, 'webrtc', roomId);
        const callsCollection = collection(roomRef, 'calls');
        
        onSnapshot(callsCollection, (snapshot) => {
            snapshot.docChanges().forEach(async (change) => {
                const data = change.doc.data();

                // If a new call is created for me
                if (change.type === 'added' && data.calleeId === userId) {
                    const callId = change.doc.id;
                    const pc = new RTCPeerConnection(ICE_SERVERS);
                    peerConnectionsRef.current.set(data.callerId, pc);

                    stream.getTracks().forEach(track => pc.addTrack(track, stream));

                    pc.ontrack = (event) => {
                        setRemoteStreams(prev => new Map(prev).set(data.callerId, event.streams[0]));
                    };
                    
                    const offerDescription = new RTCSessionDescription(data.offer);
                    await pc.setRemoteDescription(offerDescription);

                    const answerDescription = await pc.createAnswer();
                    await pc.setLocalDescription(answerDescription);

                    const answer = { type: answerDescription.type, sdp: answerDescription.sdp };
                    await updateDoc(doc(callsCollection, callId), { answer });

                    pc.onicecandidate = (event) => {
                        event.candidate && addDoc(collection(doc(callsCollection, callId), 'calleeCandidates'), event.candidate.toJSON());
                    };

                    onSnapshot(collection(doc(callsCollection, callId), 'callerCandidates'), (snapshot) => {
                        snapshot.docChanges().forEach((change) => {
                            if (change.type === 'added') {
                                pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
                            }
                        });
                    });
                }
            });
        });


    } catch (error) {
        console.error("Could not join room:", error);
        toast({ title: 'Error', description: 'Could not access microphone.', variant: 'destructive' });
    }
  }, [firestore, userId, roomId, toast]);
  
  const callUser = useCallback(async (targetUserId: string) => {
    if (!localStream || !userId || !roomId) return;
    
    const roomRef = doc(firestore, 'webrtc', roomId);
    const callsCollection = collection(roomRef, 'calls');

    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnectionsRef.current.set(targetUserId, pc);

    localStream.getTracks().forEach(track => pc.addTrack(track, localStream));

    pc.ontrack = (event) => {
        setRemoteStreams(prev => new Map(prev).set(targetUserId, event.streams[0]));
    };
    
    pc.onicecandidate = (event) => {
        event.candidate && addDoc(collection(callDocRef, 'callerCandidates'), event.candidate.toJSON());
    };
    
    const offerDescription = await pc.createOffer();
    await pc.setLocalDescription(offerDescription);
    
    const offer = { sdp: offerDescription.sdp, type: offerDescription.type };
    
    const callDocRef = await addDoc(callsCollection, { offer, callerId: userId, calleeId: targetUserId });

    onSnapshot(callDocRef, async (snapshot) => {
        const data = snapshot.data();
        if (!pc.currentRemoteDescription && data?.answer) {
            const answerDescription = new RTCSessionDescription(data.answer);
            await pc.setRemoteDescription(answerDescription);
        }
    });
    
    onSnapshot(collection(callDocRef, 'calleeCandidates'), (snapshot) => {
        snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
                pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
            }
        });
    });

  }, [localStream, firestore, userId, roomId]);

  const leaveRoom = useCallback(() => {
    cleanup();
  }, [cleanup]);

  const startScreenShare = useCallback(async () => {
    if (!userId || !roomId) return;
    
    try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        setIsSharingScreen(true);
        
        screenStream.getTracks()[0].onended = () => stopScreenShare();
        
        const videoTrack = screenStream.getVideoTracks()[0];
        
        peerConnectionsRef.current.forEach(pc => {
            const sender = pc.getSenders().find(s => s.track?.kind === 'video');
            if (sender) {
                sender.replaceTrack(videoTrack);
            }
        });

        // Set local stream to screen share to show preview
        setLocalStream(screenStream);

    } catch (error) {
        console.error("Error starting screen share:", error);
        toast({ title: "Screen Share Failed", description: "Could not start screen sharing.", variant: "destructive" });
    }
  }, [userId, roomId, toast]);

  const stopScreenShare = useCallback(async () => {
    if(!localStream) return;
    
    localStream.getTracks().forEach(track => track.stop());
    setIsSharingScreen(false);
    
    try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        setLocalStream(audioStream);
        const audioTrack = audioStream.getAudioTracks()[0];
        peerConnectionsRef.current.forEach(pc => {
            const sender = pc.getSenders().find(s => s.track?.kind === 'audio');
            if(sender) {
                sender.replaceTrack(audioTrack);
            }
        });

    } catch(err) {
        console.error("Error resetting to audio stream", err);
    }
  }, [localStream]);

  return {
    localStream,
    remoteStreams,
    isSharingScreen,
    startScreenShare,
    stopScreenShare,
    joinRoom,
    leaveRoom,
    callUser
  };
}
