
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
  serverTimestamp,
  getDocs,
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
  const [usersSharingScreen, setUsersSharingScreen] = useState<string[]>([]);
  const [connectedUsers, setConnectedUsers] = useState<string[]>([]);
  
  const cleanupRefs = useRef<(() => void)[]>([]);

  const cleanupConnections = useCallback(async (isLeaving = true) => {
    // Stop local media tracks
    if (isLeaving) {
        localStream?.getTracks().forEach((track) => track.stop());
        setLocalStream(null);
        setIsSharingScreen(false);
    }
    
    // Close all peer connections
    peerConnectionsRef.current.forEach((pc) => pc.close());
    peerConnectionsRef.current.clear();
    
    // Clear state
    setRemoteStreams(new Map());
    setUsersSharingScreen([]);
    setConnectedUsers([]);

    // Run all cleanup functions
    cleanupRefs.current.forEach(cleanup => cleanup());
    cleanupRefs.current = [];

    // Clean up Firestore documents
    if (userId && roomId && isLeaving) {
        const presenceDocRef = doc(firestore, 'webrtc', roomId, 'presence', userId);
        try {
            await deleteDoc(presenceDocRef);
        } catch (error) {
            console.error("Error removing presence doc:", error);
        }

        const callsCollection = collection(firestore, 'webrtc', roomId, 'calls');
        const q = query(callsCollection, where('callerId', '==', userId));
        try {
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                const batch = writeBatch(firestore);
                querySnapshot.forEach((doc) => batch.delete(doc.ref));
                await batch.commit();
            }
        } catch (err) {
            console.error("Error cleaning up calls:", err);
        }
    }
  }, [localStream, userId, roomId, firestore]);
  
  const stopScreenShare = useCallback(async () => {
    if(!localStream || !userId) return;
    
    localStream.getTracks().forEach(track => track.stop());

    try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        setLocalStream(audioStream);

        for (const pc of peerConnectionsRef.current.values()) {
            const audioSender = pc.getSenders().find(s => s.track?.kind === 'audio');
            if (audioSender && audioStream.getAudioTracks()[0]) {
                await audioSender.replaceTrack(audioStream.getAudioTracks()[0]);
            }
            const videoSender = pc.getSenders().find(s => s.track?.kind === 'video');
            if (videoSender) {
                 pc.removeTrack(videoSender);
            }
        }
        setIsSharingScreen(false);
    } catch (error) {
        console.error("Error getting audio stream after screen share stop:", error);
        toast({ title: "Audio Error", description: "Could not re-enable microphone.", variant: "destructive" });
    }
  }, [localStream, userId, toast]);

  const startScreenShare = useCallback(async () => {
    if (!userId || !localStream) return;
    
    try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: { cursor: "always" }, audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 44100 } });
        
        screenStream.getVideoTracks()[0].onended = () => stopScreenShare();
        
        const videoTrack = screenStream.getVideoTracks()[0];
        const audioTrack = screenStream.getAudioTracks()[0] || localStream.getAudioTracks()[0];
        
        for (const pc of peerConnectionsRef.current.values()) {
            const videoSender = pc.getSenders().find(s => s.track?.kind === 'video');
            if (videoSender && videoTrack) {
                await videoSender.replaceTrack(videoTrack);
            } else if (videoTrack) {
                pc.addTrack(videoTrack, screenStream);
            }

            const audioSender = pc.getSenders().find(s => s.track?.kind === 'audio');
            if (audioSender && audioTrack) {
                await audioSender.replaceTrack(audioTrack);
            } else if (audioTrack) {
                pc.addTrack(audioTrack, screenStream);
            }
        }
        
        setIsSharingScreen(true);
        localStream.getTracks().forEach(t => t.stop());
        setLocalStream(screenStream);
    } catch (error) {
        console.error("Error starting screen share:", error);
        toast({ title: "Screen Share Failed", description: "Could not start screen sharing.", variant: "destructive" });
    }
  }, [userId, toast, stopScreenShare, localStream]);


  const createPeerConnection = useCallback((peerId: string) => {
    if (!firestore || !roomId || !userId || !localStream) return;

    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnectionsRef.current.set(peerId, pc);

    localStream.getTracks().forEach(track => pc.addTrack(track, localStream));

    pc.ontrack = (event) => {
        setRemoteStreams(prev => new Map(prev).set(peerId, event.streams[0]));
        
        if (event.track.kind === 'video') {
            setUsersSharingScreen(prev => [...new Set([...prev, peerId])]);
        }
    };
    
    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed' || pc.connectionState === 'failed') {
            pc.close();
            peerConnectionsRef.current.delete(peerId);
            setRemoteStreams(prev => { const n = new Map(prev); n.delete(peerId); return n; });
            setUsersSharingScreen(prev => prev.filter(id => id !== peerId));
        }
    };

    return pc;
  }, [firestore, roomId, userId, localStream]);

  const joinRoom = useCallback(async () => {
    if (!userId || !roomId) return;

    await cleanupConnections(false);

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        setLocalStream(stream);

        const presenceDocRef = doc(firestore, 'webrtc', roomId, 'presence', userId);
        await setDoc(presenceDocRef, { online: true, timestamp: serverTimestamp() });
        const keepalive = setInterval(() => {
            if(document.visibilityState === 'visible') {
                setDoc(presenceDocRef, { online: true, timestamp: serverTimestamp() }, { merge: true });
            }
        }, 15000);
        cleanupRefs.current.push(() => clearInterval(keepalive));
    } catch (error) {
        console.error("Could not join room:", error);
        toast({ title: 'Error', description: 'Could not access microphone.', variant: 'destructive' });
    }
  }, [userId, roomId, toast, firestore, cleanupConnections]);

  const leaveRoom = useCallback(() => {
    cleanupConnections(true);
  }, [cleanupConnections]);

  useEffect(() => {
    if (!userId || !roomId || !firestore || !localStream) return;
    
    // === Presence Listener ===
    const presenceCollection = collection(firestore, 'webrtc', roomId, 'presence');
    const unsubPresence = onSnapshot(presenceCollection, (snapshot) => {
        const currentPeers = new Set<string>();
        snapshot.forEach((doc) => {
            const data = doc.data();
            const isOnline = data.online && (new Date().getTime() - data.timestamp?.toDate().getTime()) < 30000;
            if (isOnline && doc.id !== userId) {
                currentPeers.add(doc.id);
            }
        });

        // Set connected users including self
        setConnectedUsers([userId, ...Array.from(currentPeers)]);
        
        // Connect to new peers
        currentPeers.forEach(peerId => {
            if (!peerConnectionsRef.current.has(peerId)) {
                // We are the caller
                const pc = createPeerConnection(peerId);
                if (!pc) return;
                
                const callDocRef = doc(collection(firestore, 'webrtc', roomId, 'calls'));
                
                pc.onicecandidate = (event) => {
                    event.candidate && addDoc(collection(callDocRef, 'callerCandidates'), event.candidate.toJSON());
                };
                
                pc.createOffer().then(offer => {
                    return pc.setLocalDescription(offer);
                }).then(() => {
                    const offerPayload = { sdp: pc.localDescription?.sdp, type: pc.localDescription?.type };
                    setDoc(callDocRef, { callerId: userId, calleeId: peerId, offer: offerPayload });
                });

                const unsubAnswer = onSnapshot(callDocRef, (snapshot) => {
                    const data = snapshot.data();
                    if (!pc.currentRemoteDescription && data?.answer) {
                        pc.setRemoteDescription(new RTCSessionDescription(data.answer));
                    }
                });
                const unsubCalleeCandidates = onSnapshot(collection(callDocRef, 'calleeCandidates'), (candSnapshot) => {
                    candSnapshot.docChanges().forEach(change => {
                        if (change.type === 'added') pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
                    });
                });
                cleanupRefs.current.push(unsubAnswer, unsubCalleeCandidates);
            }
        });

        // Disconnect from peers that left
        peerConnectionsRef.current.forEach((pc, peerId) => {
            if (!currentPeers.has(peerId)) {
                pc.close();
                peerConnectionsRef.current.delete(peerId);
            }
        });
    });

    // === Incoming Call Listener ===
    const callsCollection = collection(firestore, 'webrtc', roomId, 'calls');
    const incomingCallsQuery = query(callsCollection, where('calleeId', '==', userId));
    const unsubCalls = onSnapshot(incomingCallsQuery, (snapshot) => {
        snapshot.docChanges().forEach(async (change) => {
            if (change.type === 'added') {
                const callData = change.doc.data();
                const callerId = callData.callerId;
                const callDocRef = doc(firestore, 'webrtc', roomId, 'calls', change.doc.id);

                if (peerConnectionsRef.current.has(callerId)) return;

                const pc = createPeerConnection(callerId);
                if (!pc) return;

                pc.onicecandidate = event => {
                    event.candidate && addDoc(collection(callDocRef, 'calleeCandidates'), event.candidate.toJSON());
                };

                await pc.setRemoteDescription(new RTCSessionDescription(callData.offer));
                const answerDescription = await pc.createAnswer();
                await pc.setLocalDescription(answerDescription);
                await updateDoc(callDocRef, { answer: { type: answerDescription.type, sdp: answerDescription.sdp } });
                
                const unsubCallerCandidates = onSnapshot(collection(callDocRef, 'callerCandidates'), (candSnapshot) => {
                    candSnapshot.docChanges().forEach(candChange => {
                        if (candChange.type === 'added') pc.addIceCandidate(new RTCIceCandidate(candChange.doc.data()));
                    });
                });
                cleanupRefs.current.push(unsubCallerCandidates);
            }
        });
    });

    cleanupRefs.current.push(unsubPresence, unsubCalls);

    return () => {
        cleanupRefs.current.forEach(cleanup => cleanup());
        cleanupRefs.current = [];
    }
  }, [userId, roomId, firestore, localStream, createPeerConnection]);

  
  useEffect(() => {
    // Final cleanup when the component unmounts
    return () => leaveRoom();
  }, [leaveRoom]);

  return {
    localStream,
    remoteStreams,
    isSharingScreen,
    startScreenShare,
    stopScreenShare,
    joinRoom,
    leaveRoom,
    usersSharingScreen,
    connectedUsers
  };
}
