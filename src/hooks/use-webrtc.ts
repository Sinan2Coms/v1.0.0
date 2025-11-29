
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
  query,
  where,
  serverTimestamp,
  getDoc,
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
  const callIdsRef = useRef<Map<string, string>>(new Map());
  const [connectedUsers, setConnectedUsers] = useState<string[]>([]);
  
  const cleanupRefs = useRef<{
    presence?: () => void;
    calls?: () => void;
    keepalive?: NodeJS.Timeout;
    unsubscribes?: Map<string, () => void>;
  }>({ unsubscribes: new Map() });

  const cleanupConnections = useCallback(async (isLeaving = true) => {
    // Stop local media tracks only if user is intentionally leaving
    if (isLeaving) {
      localStream?.getTracks().forEach((track) => track.stop());
      setLocalStream(null);
      setIsSharingScreen(false);
    }

    // Close all peer connections
    peerConnectionsRef.current.forEach((pc) => pc.close());
    peerConnectionsRef.current.clear();
    
    // Clear relevant state
    setRemoteStreams(new Map());
    setUsersSharingScreen([]);
    setConnectedUsers([]);
    callIdsRef.current.clear();

    // Cleanup Firestore listeners and intervals
    if (cleanupRefs.current.presence) cleanupRefs.current.presence();
    if (cleanupRefs.current.calls) cleanupRefs.current.calls();
    if (cleanupRefs.current.keepalive) clearInterval(cleanupRefs.current.keepalive);
    cleanupRefs.current.unsubscribes?.forEach(unsub => unsub());
    cleanupRefs.current = { unsubscribes: new Map() };

    // Attempt to clean up Firestore documents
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
                querySnapshot.forEach((doc) => {
                    batch.delete(doc.ref);
                });
                await batch.commit();
            }
        } catch (err) {
            console.error("Error cleaning up calls:", err);
        }
    }
  }, [localStream, userId, roomId, firestore]);
  
  const stopScreenShare = useCallback(async () => {
    if(!localStream || !userId) return;
    
    // Stop all tracks in the current local stream (which is the screen share stream)
    localStream.getTracks().forEach(track => track.stop());

    try {
        // Reacquire the microphone
        const audioStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        setLocalStream(audioStream);

        // Replace the tracks on all peer connections
        peerConnectionsRef.current.forEach(pc => {
            const audioSender = pc.getSenders().find(s => s.track?.kind === 'audio');
            if (audioSender && audioStream.getAudioTracks()[0]) {
                audioSender.replaceTrack(audioStream.getAudioTracks()[0]);
            }
             const videoSender = pc.getSenders().find(s => s.track?.kind === 'video');
            if (videoSender) {
                 pc.removeTrack(videoSender);
            }
        });
        
        setIsSharingScreen(false);

    } catch (error) {
        console.error("Error getting audio stream after screen share stop:", error);
        toast({ title: "Audio Error", description: "Could not re-enable microphone.", variant: "destructive" });
    }
  }, [localStream, userId, toast]);

  const startScreenShare = useCallback(async () => {
    if (!userId || !roomId || !localStream) return;
    
    try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: { cursor: "always" }, audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 44100 } });
        
        screenStream.getVideoTracks().forEach(track => {
            track.onended = () => stopScreenShare();
        });
        
        const videoTrack = screenStream.getVideoTracks()[0];
        const audioTrack = screenStream.getAudioTracks()[0] ?? localStream.getAudioTracks()[0]; // Fallback to mic audio
        
        // Replace tracks on existing peer connections
        peerConnectionsRef.current.forEach(pc => {
            const videoSender = pc.getSenders().find(s => s.track?.kind === 'video');
            if (videoSender && videoTrack) {
                videoSender.replaceTrack(videoTrack);
            } else if (videoTrack) {
                pc.addTrack(videoTrack, screenStream);
            }

            const audioSender = pc.getSenders().find(s => s.track?.kind === 'audio');
            if (audioSender && audioTrack) {
                audioSender.replaceTrack(audioTrack);
            } else if (audioTrack) {
                pc.addTrack(audioTrack, screenStream);
            }
        });
        
        setIsSharingScreen(true);
        // Stop old stream tracks before setting the new one
        localStream.getTracks().forEach(t => t.stop());
        setLocalStream(screenStream);
    } catch (error) {
        console.error("Error starting screen share:", error);
        toast({ title: "Screen Share Failed", description: "Could not start screen sharing.", variant: "destructive" });
    }
  }, [userId, roomId, toast, stopScreenShare, localStream]);


  const callUser = useCallback(async (targetUserId: string, stream: MediaStream) => {
    if (!userId || !roomId || peerConnectionsRef.current.has(targetUserId)) return;
    
    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnectionsRef.current.set(targetUserId, pc);

    stream.getTracks().forEach(track => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
        const remoteStream = event.streams[0];
        setRemoteStreams(prev => new Map(prev).set(targetUserId, remoteStream));
        
        if (remoteStream.getVideoTracks().length > 0) {
            setUsersSharingScreen(prev => [...new Set([...prev, targetUserId])]);
        } else {
             setUsersSharingScreen(prev => prev.filter(id => id !== targetUserId));
        }
    };
    
    const callsCollection = collection(firestore, 'webrtc', roomId, 'calls');
    const callDocRef = await addDoc(callsCollection, { callerId: userId, calleeId: targetUserId });
    callIdsRef.current.set(targetUserId, callDocRef.id);

    pc.onicecandidate = (event) => {
        event.candidate && addDoc(collection(callDocRef, 'callerCandidates'), event.candidate.toJSON());
    };
    
    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed' || pc.connectionState === 'failed') {
            pc.close();
            peerConnectionsRef.current.delete(targetUserId);
        }
    }
    
    if (pc.signalingState === 'closed') {
        console.warn(`Peer connection with ${targetUserId} was closed before offer could be created.`);
        return;
    }

    const offerDescription = await pc.createOffer();
    await pc.setLocalDescription(offerDescription);
    
    const offer = { sdp: offerDescription.sdp, type: offerDescription.type };
    await updateDoc(callDocRef, { offer });

    const unsubAnswer = onSnapshot(callDocRef, async (snapshot) => {
        const data = snapshot.data();
        if (pc.signalingState !== 'closed' && !pc.currentRemoteDescription && data?.answer) {
            const answerDescription = new RTCSessionDescription(data.answer);
            await pc.setRemoteDescription(answerDescription);
        }
    });

    cleanupRefs.current.unsubscribes?.set(targetUserId + '-answer', unsubAnswer);
    
    const unsubCalleeCandidates = onSnapshot(collection(callDocRef, 'calleeCandidates'), (snapshot) => {
        snapshot.docChanges().forEach((change) => {
            if (change.type === 'added' && pc.signalingState !== 'closed') {
                pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
            }
        });
    });
    cleanupRefs.current.unsubscribes?.set(targetUserId + '-calleeCandidates', unsubCalleeCandidates);

  }, [userId, roomId, firestore]);

  const handleIncomingCall = useCallback(async (callId: string, callData: any, stream: MediaStream) => {
    const callerId = callData.callerId;
    if (!roomId || !userId || peerConnectionsRef.current.has(callerId)) return;

    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnectionsRef.current.set(callerId, pc);
    callIdsRef.current.set(callerId, callId);
    
    stream.getTracks().forEach(track => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
        const remoteStream = event.streams[0];
        setRemoteStreams(prev => new Map(prev).set(callerId, remoteStream));
        if (remoteStream.getVideoTracks().length > 0) {
            setUsersSharingScreen(prev => [...new Set([...prev, callerId])]);
        } else {
            setUsersSharingScreen(prev => prev.filter(id => id !== callerId));
        }
    };
    
    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed' || pc.connectionState === 'failed') {
            pc.close();
            peerConnectionsRef.current.delete(callerId);
        }
    }
    
    const offerDescription = new RTCSessionDescription(callData.offer);
    await pc.setRemoteDescription(offerDescription);

    const answerDescription = await pc.createAnswer();
    await pc.setLocalDescription(answerDescription);

    const answer = { type: answerDescription.type, sdp: answerDescription.sdp };
    await updateDoc(doc(firestore, 'webrtc', roomId, 'calls', callId), { answer });

    pc.onicecandidate = (event) => {
        event.candidate && addDoc(collection(doc(firestore, 'webrtc', roomId, 'calls', callId), 'calleeCandidates'), event.candidate.toJSON());
    };

    const unsubCallerCandidates = onSnapshot(collection(doc(firestore, 'webrtc', roomId, 'calls', callId), 'callerCandidates'), (iceSnapshot) => {
        iceSnapshot.docChanges().forEach((iceChange) => {
            if (iceChange.type === 'added' && pc.signalingState !== 'closed') {
                pc.addIceCandidate(new RTCIceCandidate(iceChange.doc.data()));
            }
        });
    });
    cleanupRefs.current.unsubscribes?.set(callerId + '-callerCandidates', unsubCallerCandidates);

  }, [firestore, roomId, userId]);

  const joinRoom = useCallback(async () => {
    if (!userId || !roomId) return;
    await cleanupConnections(false); // Clean up previous state without logging out
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        setLocalStream(stream);

        // Set presence
        const presenceDocRef = doc(firestore, 'webrtc', roomId, 'presence', userId);
        await setDoc(presenceDocRef, { online: true, timestamp: serverTimestamp() });
        
        // Keepalive
        if (cleanupRefs.current.keepalive) clearInterval(cleanupRefs.current.keepalive);
        cleanupRefs.current.keepalive = setInterval(() => {
            if(document.visibilityState === 'visible') {
                setDoc(presenceDocRef, { online: true, timestamp: serverTimestamp() }, { merge: true });
            }
        }, 15000);

    } catch (error) {
        console.error("Could not join room:", error);
        toast({ title: 'Error', description: 'Could not access microphone.', variant: 'destructive' });
    }
  }, [userId, roomId, toast, firestore, cleanupConnections]);

  const leaveRoom = useCallback(() => {
    cleanupConnections(true);
  }, [cleanupConnections]);

  useEffect(() => {
    if (!userId || !roomId || !localStream) return;

    // Listen for other users
    const presenceCollection = collection(firestore, 'webrtc', roomId, 'presence');
    const unsubPresence = onSnapshot(presenceCollection, (snapshot) => {
        const currentPeers = new Set<string>();
        const latestConnectedUsers: string[] = [];
        if (userId) { // Always include self if connected
             latestConnectedUsers.push(userId);
        }
        
        snapshot.forEach((doc) => {
            const data = doc.data();
            const isOnline = data.online && (new Date().getTime() - data.timestamp?.toDate().getTime()) < 30000;
            if (isOnline && doc.id !== userId) {
                latestConnectedUsers.push(doc.id);
                currentPeers.add(doc.id);
            }
        });
        
        setConnectedUsers(latestConnectedUsers);
        
        currentPeers.forEach(peerId => {
            if (!peerConnectionsRef.current.has(peerId)) {
                callUser(peerId, localStream);
            }
        });

        peerConnectionsRef.current.forEach((pc, peerId) => {
            if (!currentPeers.has(peerId)) {
                pc.close();
                peerConnectionsRef.current.delete(peerId);
                setRemoteStreams(prev => {
                    const newMap = new Map(prev);
                    newMap.delete(peerId);
                    return newMap;
                });
                setUsersSharingScreen(prev => prev.filter(id => id !== peerId));
                cleanupRefs.current.unsubscribes?.get(peerId + '-answer')?.();
                cleanupRefs.current.unsubscribes?.get(peerId + '-calleeCandidates')?.();
                cleanupRefs.current.unsubscribes?.delete(peerId + '-answer');
                cleanupRefs.current.unsubscribes?.delete(peerId + '-calleeCandidates');
            }
        });
    });
    cleanupRefs.current.presence = unsubPresence;


    // Listen for incoming calls
    const callsCollection = collection(firestore, 'webrtc', roomId, 'calls');
    const incomingCallsQuery = query(callsCollection, where('calleeId', '==', userId));
    const unsubCalls = onSnapshot(incomingCallsQuery, (snapshot) => {
        snapshot.docChanges().forEach(async (change) => {
            if (change.type === 'added') {
                const callData = change.doc.data();
                const callDoc = await getDoc(doc(firestore, 'webrtc', roomId, 'calls', change.doc.id));
                if(callDoc.exists() && !callDoc.data()?.answer) {
                  await handleIncomingCall(change.doc.id, callData, localStream);
                }
            }
        });
    });
    cleanupRefs.current.calls = unsubCalls;

    return () => {
        unsubPresence();
        unsubCalls();
        if (cleanupRefs.current.keepalive) {
            clearInterval(cleanupRefs.current.keepalive);
        }
    }
  }, [userId, roomId, firestore, localStream, callUser, handleIncomingCall]);

  
  useEffect(() => {
    // This is the final cleanup when the component using the hook unmounts.
    return () => {
      leaveRoom();
    };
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

    

    