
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
  const presenceCleanupRef = useRef<() => void>();
  const callsCleanupRef = useRef<() => void>();
  const keepaliveIntervalRef = useRef<NodeJS.Timeout>();

  const cleanupConnections = useCallback(async () => {
    localStream?.getTracks().forEach((track) => track.stop());
    setLocalStream(null);

    peerConnectionsRef.current.forEach((pc) => pc.close());
    peerConnectionsRef.current.clear();
    
    setRemoteStreams(new Map());
    setUsersSharingScreen([]);
    setIsSharingScreen(false);
    setConnectedUsers([]);
    callIdsRef.current.clear();

    if (presenceCleanupRef.current) presenceCleanupRef.current();
    if (callsCleanupRef.current) callsCleanupRef.current();
    if (keepaliveIntervalRef.current) clearInterval(keepaliveIntervalRef.current);
    presenceCleanupRef.current = undefined;
    callsCleanupRef.current = undefined;
    keepaliveIntervalRef.current = undefined;

    if (userId && roomId) {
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
    
    // Stop only video tracks from screen share
    localStream.getVideoTracks().forEach(track => track.stop());

    // Get a new audio-only stream
    const audioStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
    
    // Replace the tracks in peer connections
    peerConnectionsRef.current.forEach(pc => {
      const audioSender = pc.getSenders().find(s => s.track?.kind === 'audio');
      if (audioSender) {
        audioSender.replaceTrack(audioStream.getAudioTracks()[0]);
      }
      const videoSender = pc.getSenders().find(s => s.track?.kind === 'video');
      if(videoSender) {
          pc.removeTrack(videoSender);
      }
    });

    setIsSharingScreen(false);
    setUsersSharingScreen(prev => prev.filter(uid => uid !== userId));
    setLocalStream(audioStream);

  }, [localStream, userId]);


  const startScreenShare = useCallback(async () => {
    if (!userId || !roomId || !localStream) return;
    
    try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: { cursor: "always" }, audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 44100 } });
        setIsSharingScreen(true);
        if(userId) setUsersSharingScreen(prev => [...new Set([...prev, userId])]);
        
        screenStream.getVideoTracks().forEach(track => {
            track.onended = () => stopScreenShare();
        });
        
        const videoTrack = screenStream.getVideoTracks()[0];
        
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const audioTrack = audioStream.getAudioTracks()[0];

        screenStream.addTrack(audioTrack);
        
        peerConnectionsRef.current.forEach(pc => {
            const videoSender = pc.getSenders().find(s => s.track?.kind === 'video');
            if (videoSender && videoTrack) {
                videoSender.replaceTrack(videoTrack);
            } else if (videoTrack) {
                pc.addTrack(videoTrack, screenStream);
            }

            const audioSender = pc.getSenders().find(s => s.track?.kind === 'audio');
            if(audioSender && audioTrack) {
                audioSender.replaceTrack(audioTrack);
            } else if (audioTrack) {
                pc.addTrack(audioTrack, screenStream);
            }
        });

        // Stop the old local stream tracks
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
            remoteStream.getVideoTracks().forEach(track => {
                track.onended = () => {
                    setUsersSharingScreen(prev => prev.filter(id => id !== targetUserId));
                };
            });
        }
    };
    
    const callsCollection = collection(firestore, 'webrtc', roomId, 'calls');
    const callDocRef = await addDoc(callsCollection, { callerId: userId, calleeId: targetUserId });
    callIdsRef.current.set(targetUserId, callDocRef.id);

    pc.onicecandidate = (event) => {
        event.candidate && addDoc(collection(callDocRef, 'callerCandidates'), event.candidate.toJSON());
    };
    
    const offerDescription = await pc.createOffer();
    await pc.setLocalDescription(offerDescription);
    
    const offer = { sdp: offerDescription.sdp, type: offerDescription.type };
    await updateDoc(callDocRef, { offer });

    const unsubAnswer = onSnapshot(callDocRef, async (snapshot) => {
        const data = snapshot.data();
        if (!pc.currentRemoteDescription && data?.answer) {
            unsubAnswer();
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
            remoteStream.getVideoTracks().forEach(track => {
                track.onended = () => {
                    setUsersSharingScreen(prev => prev.filter(id => id !== callerId));
                };
            });
        }
    };
    
    const offerDescription = new RTCSessionDescription(callData.offer);
    await pc.setRemoteDescription(offerDescription);

    const answerDescription = await pc.createAnswer();
    await pc.setLocalDescription(answerDescription);

    const answer = { type: answerDescription.type, sdp: answerDescription.sdp };
    await updateDoc(doc(firestore, 'webrtc', roomId, 'calls', callId), { answer });

    pc.onicecandidate = (event) => {
        event.candidate && addDoc(collection(doc(firestore, 'webrtc', roomId, 'calls', callId), 'calleeCandidates'), event.candidate.toJSON());
    };

    onSnapshot(collection(doc(firestore, 'webrtc', roomId, 'calls', callId), 'callerCandidates'), (iceSnapshot) => {
        iceSnapshot.docChanges().forEach((iceChange) => {
            if (iceChange.type === 'added') {
                pc.addIceCandidate(new RTCIceCandidate(iceChange.doc.data()));
            }
        });
    });
  }, [firestore, roomId, userId]);

  const joinRoom = useCallback(async () => {
    if (!userId || !roomId) return;
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        setLocalStream(stream);
    } catch (error) {
        console.error("Could not join room:", error);
        toast({ title: 'Error', description: 'Could not access microphone.', variant: 'destructive' });
    }
  }, [userId, roomId, toast]);

  const leaveRoom = useCallback(() => {
    cleanupConnections();
  }, [cleanupConnections]);

  useEffect(() => {
    if (!userId || !roomId || !localStream) return;

    const setupSignaling = async () => {
      // Set presence
      const presenceDocRef = doc(firestore, 'webrtc', roomId, 'presence', userId);
      await setDoc(presenceDocRef, { online: true, timestamp: serverTimestamp() });
      
      // Keepalive
      if (keepaliveIntervalRef.current) clearInterval(keepaliveIntervalRef.current);
      keepaliveIntervalRef.current = setInterval(() => {
          if(document.visibilityState === 'visible') {
              setDoc(presenceDocRef, { online: true, timestamp: serverTimestamp() }, { merge: true });
          }
      }, 15000);

      // Listen for other users
      const presenceCollection = collection(firestore, 'webrtc', roomId, 'presence');
      presenceCleanupRef.current = onSnapshot(presenceCollection, (snapshot) => {
          const currentPeers = new Set<string>();
          snapshot.forEach((doc) => {
              const data = doc.data();
              const isOnline = data.online && (new Date().getTime() - data.timestamp?.toDate().getTime()) < 30000;
              if (isOnline && doc.id !== userId) {
                  currentPeers.add(doc.id);
              }
          });
          
          setConnectedUsers(Array.from(currentPeers).concat(userId));
          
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
              }
          });
      });

      // Listen for incoming calls
      const callsCollection = collection(firestore, 'webrtc', roomId, 'calls');
      const incomingCallsQuery = query(callsCollection, where('calleeId', '==', userId));
      callsCleanupRef.current = onSnapshot(incomingCallsQuery, (snapshot) => {
          snapshot.docChanges().forEach(async (change) => {
              if (change.type === 'added') {
                  await handleIncomingCall(change.doc.id, change.doc.data(), localStream);
              }
          });
      });
    };
    
    setupSignaling();

    return () => {
      if (presenceCleanupRef.current) presenceCleanupRef.current();
      if (callsCleanupRef.current) callsCleanupRef.current();
      if (keepaliveIntervalRef.current) clearInterval(keepaliveIntervalRef.current);
    }
  }, [userId, roomId, firestore, localStream, callUser, handleIncomingCall]);

  
  useEffect(() => {
    // Main cleanup on component unmount
    return () => {
      cleanupConnections();
    };
  }, [cleanupConnections]);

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

    