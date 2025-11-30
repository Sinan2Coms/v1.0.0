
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
  Unsubscribe,
} from 'firebase/firestore';
import { useToast } from './use-toast';
import type { User } from '@/lib/types';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function useWebRTC(firestore: Firestore, currentUser: User | null, roomId?: string, allUsers?: User[]) {
  const { toast } = useToast();
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const [usersSharingScreen, setUsersSharingScreen] = useState<string[]>([]);
  const [connectedUsers, setConnectedUsers] = useState<string[]>([]);
  const [voiceChatUsers, setVoiceChatUsers] = useState<User[]>([]);

  const cleanupRef = useRef<() => void>(() => {});
  const userId = currentUser?.uid;

  const stopScreenShare = useCallback(async () => {
    if(!isSharingScreen || !localStream) return;
    
    localStream.getTracks().forEach(track => track.stop());

    try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        setLocalStream(audioStream);

        for (const pc of peerConnectionsRef.current.values()) {
            const videoSender = pc.getSenders().find(s => s.track?.kind === 'video');
            if (videoSender) {
                 pc.removeTrack(videoSender);
            }
            const audioSender = pc.getSenders().find(s => s.track?.kind === 'audio');
            if (audioSender && audioStream.getAudioTracks()[0]) {
                await audioSender.replaceTrack(audioStream.getAudioTracks()[0]);
            }
        }
        setIsSharingScreen(false);
        if (userId) {
          setUsersSharingScreen(prev => prev.filter(id => id !== userId));
        }

    } catch (error) {
        console.error("Error getting audio stream after screen share stop:", error);
        toast({ title: "Audio Error", description: "Could not re-enable microphone.", variant: "destructive" });
    }
  }, [isSharingScreen, localStream, toast, userId]);

  const startScreenShare = useCallback(async () => {
    if (!userId || !localStream) return;
    
    try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: { cursor: "always" }, audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 44100 } });
        
        screenStream.getVideoTracks()[0].onended = () => stopScreenShare();
        
        const videoTrack = screenStream.getVideoTracks()[0];
        const audioTrack = screenStream.getAudioTracks()[0];
        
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
        if (userId) {
          setUsersSharingScreen(prev => [...new Set([...prev, userId])]);
        }
        
        // Stop the original audio tracks, but keep the stream object
        localStream.getAudioTracks().forEach(t => t.stop());
        
        // Combine streams
        const combinedStream = new MediaStream([...screenStream.getTracks()]);
        setLocalStream(combinedStream);

    } catch (error: any) {
        console.error("Error starting screen share:", error);
        if (error.name === 'NotAllowedError') {
          toast({
            title: "Screen Share Permission Denied",
            description: "You need to grant permission to share your screen. Please check your browser settings.",
            variant: "destructive",
          });
        } else {
          toast({ title: "Screen Share Failed", description: "Could not start screen sharing.", variant: "destructive" });
        }
    }
  }, [userId, toast, stopScreenShare, localStream]);

  const createPeerConnection = useCallback((peerId: string): RTCPeerConnection => {
    const pc = new RTCPeerConnection(ICE_SERVERS);

    localStream?.getTracks().forEach(track => {
        try {
            pc.addTrack(track, localStream);
        } catch (error) {
            console.error('Error adding track:', error);
        }
    });

    pc.ontrack = (event) => {
        setRemoteStreams(prev => {
            const newStreams = new Map(prev);
            let stream = newStreams.get(peerId) || new MediaStream();
            stream.addTrack(event.track);
            newStreams.set(peerId, stream);
            return newStreams;
        });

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

    peerConnectionsRef.current.set(peerId, pc);
    return pc;
  }, [localStream]);

  const callUser = useCallback((peerId: string) => {
    if (!userId || !roomId || !firestore || !localStream) return;
    
    const pc = createPeerConnection(peerId);
    
    const callDocRef = doc(collection(firestore, 'webrtc', roomId, 'calls'));
    let candidateUnsub: Unsubscribe | null = null;
    let answerUnsub: Unsubscribe | null = null;
    
    pc.onicecandidate = (event) => {
        event.candidate && addDoc(collection(callDocRef, 'callerCandidates'), event.candidate.toJSON());
    };
    
    pc.createOffer().then(offer => pc.setLocalDescription(offer)).then(() => {
        setDoc(callDocRef, { callerId: userId, calleeId: peerId, offer: pc.localDescription?.toJSON() });
        answerUnsub = onSnapshot(callDocRef, (snapshot) => {
            const data = snapshot.data();
            if (!pc.currentRemoteDescription && data?.answer) {
                pc.setRemoteDescription(new RTCSessionDescription(data.answer));
            }
        });
        candidateUnsub = onSnapshot(collection(callDocRef, 'calleeCandidates'), (candSnapshot) => {
            candSnapshot.docChanges().forEach(change => {
                if (change.type === 'added') pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
            });
        });
    });

    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed' || pc.connectionState === 'failed') {
            candidateUnsub?.();
            answerUnsub?.();
        }
    };
  }, [userId, roomId, firestore, localStream, createPeerConnection]);
  
  const handleIncomingCall = useCallback(async (callId: string, callData: any) => {
    if (!userId || !roomId || !firestore || !localStream) return;
    const callerId = callData.callerId;
    if (peerConnectionsRef.current.has(callerId)) return;

    const pc = createPeerConnection(callerId);

    const callDocRef = doc(firestore, 'webrtc', roomId, 'calls', callId);
    pc.onicecandidate = event => {
        event.candidate && addDoc(collection(callDocRef, 'calleeCandidates'), event.candidate.toJSON());
    };

    await pc.setRemoteDescription(new RTCSessionDescription(callData.offer));
    const answerDescription = await pc.createAnswer();
    await pc.setLocalDescription(answerDescription);
    await updateDoc(callDocRef, { answer: answerDescription.toJSON() });

    onSnapshot(collection(callDocRef, 'callerCandidates'), (candSnapshot) => {
        candSnapshot.docChanges().forEach(candChange => {
            if (candChange.type === 'added') pc.addIceCandidate(new RTCIceCandidate(candChange.doc.data()));
        });
    });
  }, [userId, roomId, firestore, localStream, createPeerConnection]);

  const joinRoom = useCallback(async () => {
    if (!userId || !roomId || !firestore) return false;

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        setLocalStream(stream);

        const presenceDocRef = doc(firestore, 'webrtc', roomId, 'presence', userId);
        await setDoc(presenceDocRef, { online: true, timestamp: serverTimestamp() });
        
        setConnectedUsers(prev => [...new Set([...prev, userId])]);

        const keepalive = setInterval(() => {
            if(document.visibilityState === 'visible') {
                setDoc(presenceDocRef, { online: true, timestamp: serverTimestamp() }, { merge: true });
            }
        }, 15000);
        
        const presenceCollection = collection(firestore, 'webrtc', roomId, 'presence');
        const unsubPresence = onSnapshot(presenceCollection, (snapshot) => {
            const currentPeers = new Set<string>();
            snapshot.forEach((doc) => {
                const data = doc.data();
                const isOnline = data.online && (new Date().getTime() - (data.timestamp?.toDate()?.getTime() || 0)) < 30000;
                if (isOnline && doc.id !== userId) {
                    currentPeers.add(doc.id);
                }
            });
            setConnectedUsers([userId, ...Array.from(currentPeers)]);
            
            currentPeers.forEach(peerId => {
                if (!peerConnectionsRef.current.has(peerId)) {
                    callUser(peerId);
                }
            });

            peerConnectionsRef.current.forEach((pc, peerId) => {
                if (!currentPeers.has(peerId)) {
                    pc.close();
                    peerConnectionsRef.current.delete(peerId);
                    setRemoteStreams(prev => { const n = new Map(prev); n.delete(peerId); return n; });
                    setUsersSharingScreen(prev => prev.filter(id => id !== peerId));
                }
            });
        });

        const callsCollection = collection(firestore, 'webrtc', roomId, 'calls');
        const incomingCallsQuery = query(callsCollection, where('calleeId', '==', userId));
        const unsubCalls = onSnapshot(incomingCallsQuery, (snapshot) => {
            snapshot.docChanges().forEach(async (change) => {
                if (change.type === 'added') {
                    await handleIncomingCall(change.doc.id, change.doc.data());
                }
            });
        });

        cleanupRef.current = async () => {
            clearInterval(keepalive);
            unsubPresence();
            unsubCalls();
            localStream?.getTracks().forEach(track => track.stop());
            peerConnectionsRef.current.forEach(pc => pc.close());
            peerConnectionsRef.current.clear();
            setLocalStream(null);
            setRemoteStreams(new Map());
            setUsersSharingScreen([]);
            setConnectedUsers([]);
            setIsSharingScreen(false);

            try {
                await deleteDoc(presenceDocRef);
                const q = query(callsCollection, where('callerId', '==', userId));
                const querySnapshot = await getDocs(q);
                const batch = writeBatch(firestore);
                querySnapshot.forEach((doc) => batch.delete(doc.ref));
                await batch.commit();
            } catch (error) {
                console.error("Error during cleanup:", error);
            }
        };

        return true;

    } catch (error: any) {
        console.error("Could not join room:", error);
        if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError' || error.message.includes('Permission denied')) {
            toast({
              title: "Microphone Access Denied",
              description: "You need to grant permission to use your microphone for voice chat. Please check your browser settings and allow access.",
              variant: "destructive",
              duration: 9000,
            });
        } else {
            toast({ title: 'Error', description: 'Could not access your microphone. Please ensure it is connected and not in use by another application.', variant: 'destructive', duration: 9000 });
        }
        return false;
    }
  }, [userId, roomId, firestore, toast, callUser, handleIncomingCall]);

  const leaveRoom = useCallback(() => {
    cleanupRef.current();
  }, []);

  useEffect(() => {
    return () => leaveRoom();
  }, [leaveRoom]);

  useEffect(() => {
    if (connectedUsers.length > 0 && currentUser && allUsers) {
        const fullUserList = [currentUser, ...allUsers];
        const currentVoiceUsers = fullUserList.filter(u => connectedUsers.includes(u.uid));
        setVoiceChatUsers(currentVoiceUsers);
    } else {
        setVoiceChatUsers([]);
    }
  }, [connectedUsers, currentUser, allUsers]);

  useEffect(() => {
    const handleBeforeUnload = () => {
        if (userId && roomId) {
            const presenceDocRef = doc(firestore, 'webrtc', roomId, 'presence', userId);
            deleteDoc(presenceDocRef);
        }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [userId, roomId, firestore]);

  return {
    localStream,
    remoteStreams,
    isSharingScreen,
    startScreenShare,
    stopScreenShare,
    joinRoom,
    leaveRoom,
    usersSharingScreen,
    voiceChatUsers,
  };
}
