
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
  getDoc,
  DocumentData,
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

  const cleanup = useCallback(async () => {
    localStream?.getTracks().forEach((track) => track.stop());
    setLocalStream(null);

    peerConnectionsRef.current.forEach((pc) => pc.close());
    peerConnectionsRef.current.clear();
    setRemoteStreams(new Map());
    setUsersSharingScreen([]);
    setIsSharingScreen(false);
    setConnectedUsers([]);

    if (userId && roomId) {
        const presenceRef = doc(firestore, 'webrtc', roomId, 'presence', userId);
        try {
            await deleteDoc(presenceRef);
        } catch (error) {
            console.error("Error removing presence doc:", error);
        }

        const callsCollection = collection(firestore, 'webrtc', roomId, 'calls');
        const q = query(callsCollection, where('callerId', '==', userId));
        const querySnapshot = await getDocs(q);
        const batch = writeBatch(firestore);
        querySnapshot.forEach((doc) => {
            batch.delete(doc.ref);
        });
        await batch.commit().catch(err => console.error("Error cleaning up calls:", err));
    }
  }, [localStream, userId, roomId, firestore]);
  
  useEffect(() => {
    if (!userId || !roomId) return;

    const presenceRef = doc(firestore, 'webrtc', roomId, 'presence', userId);
    let unsubPresence: (() => void) | undefined;
    let keepaliveInterval: NodeJS.Timeout;

    if (localStream) {
        setDoc(presenceRef, { online: true, timestamp: new Date() });

        keepaliveInterval = setInterval(() => {
            setDoc(presenceRef, { online: true, timestamp: new Date() }, { merge: true });
        }, 15000);

        unsubPresence = onSnapshot(collection(firestore, 'webrtc', roomId, 'presence'), (snapshot) => {
            const currentUsers: string[] = [];
            snapshot.forEach((doc) => {
                const data = doc.data();
                const isOnline = data.online && (new Date().getTime() - data.timestamp.toDate().getTime()) < 30000;
                if (isOnline && doc.id !== userId) {
                    currentUsers.push(doc.id);
                }
            });
            
            const newUsers = currentUsers.filter(id => !connectedUsers.includes(id));
            const oldUsers = connectedUsers.filter(id => !currentUsers.includes(id) && id !== userId);
            
            newUsers.forEach(id => callUser(id));
            
            oldUsers.forEach(id => {
                peerConnectionsRef.current.get(id)?.close();
                peerConnectionsRef.current.delete(id);
                setRemoteStreams(prev => {
                    const newMap = new Map(prev);
                    newMap.delete(id);
                    return newMap;
                });
            });
            
            setConnectedUsers(currentUsers.concat(userId));
        });
    }

    return () => {
        if (unsubPresence) unsubPresence();
        if (keepaliveInterval) clearInterval(keepaliveInterval);
    };

  }, [firestore, userId, roomId, localStream]);


  const joinRoom = useCallback(async () => {
    if (!userId || !roomId) return;
    
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        setLocalStream(stream);

        const roomRef = doc(firestore, 'webrtc', roomId);
        const callsCollection = collection(roomRef, 'calls');
        
        const q = query(callsCollection, where('calleeId', '==', userId));
        const unsubCalls = onSnapshot(q, (snapshot) => {
            snapshot.docChanges().forEach(async (change) => {
                const data = change.doc.data();
                const callerId = data.callerId;
                const callId = change.doc.id;

                if (change.type === 'added') {
                    if (peerConnectionsRef.current.has(callerId)) return;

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
                    
                    const offerDescription = new RTCSessionDescription(data.offer);
                    await pc.setRemoteDescription(offerDescription);

                    const answerDescription = await pc.createAnswer();
                    await pc.setLocalDescription(answerDescription);

                    const answer = { type: answerDescription.type, sdp: answerDescription.sdp };
                    await updateDoc(doc(callsCollection, callId), { answer });

                    pc.onicecandidate = (event) => {
                        event.candidate && addDoc(collection(doc(callsCollection, callId), 'calleeCandidates'), event.candidate.toJSON());
                    };

                    onSnapshot(collection(doc(callsCollection, callId), 'callerCandidates'), (iceSnapshot) => {
                        iceSnapshot.docChanges().forEach((iceChange) => {
                            if (iceChange.type === 'added') {
                                pc.addIceCandidate(new RTCIceCandidate(iceChange.doc.data()));
                            }
                        });
                    });
                }
            });
        });
        return () => unsubCalls();


    } catch (error) {
        console.error("Could not join room:", error);
        toast({ title: 'Error', description: 'Could not access microphone.', variant: 'destructive' });
    }
  }, [firestore, userId, roomId, toast]);
  
  const callUser = useCallback(async (targetUserId: string) => {
    if (!localStream || !userId || !roomId || peerConnectionsRef.current.has(targetUserId)) return;
    
    const roomRef = doc(firestore, 'webrtc', roomId);
    const callsCollection = collection(roomRef, 'calls');

    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnectionsRef.current.set(targetUserId, pc);

    localStream.getTracks().forEach(track => pc.addTrack(track, localStream));

    pc.ontrack = (event) => {
        const remoteStream = event.streams[0];
        setRemoteStreams(prev => new Map(prev).set(targetUserId, remoteStream));
        
        if (remoteStream.getVideoTracks().length > 0) {
            setUsersSharingScreen(prev => [...new Set([...prev, targetUserId])]);
        } else {
            setUsersSharingScreen(prev => prev.filter(id => id !== targetUserId));
        }
    };
    
    const callDocRef = await addDoc(callsCollection, { callerId: userId, calleeId: targetUserId });
    callIdsRef.current.set(targetUserId, callDocRef.id);

    pc.onicecandidate = (event) => {
        event.candidate && addDoc(collection(callDocRef, 'callerCandidates'), event.candidate.toJSON());
    };
    
    const offerDescription = await pc.createOffer();
    await pc.setLocalDescription(offerDescription);
    
    const offer = { sdp: offerDescription.sdp, type: offerDescription.type };
    await updateDoc(callDocRef, { offer });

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
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: { cursor: "always" }, audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 44100 } });
        setIsSharingScreen(true);
        if(userId) setUsersSharingScreen(prev => [...new Set([...prev, userId])]);
        
        screenStream.getTracks().forEach(track => {
            track.onended = () => stopScreenShare();
        });
        
        const videoTrack = screenStream.getVideoTracks()[0];
        const audioTrack = screenStream.getAudioTracks()[0];
        
        peerConnectionsRef.current.forEach(pc => {
            const videoSender = pc.getSenders().find(s => s.track?.kind === 'video');
            if (videoSender) {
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

        setLocalStream(prevStream => {
            prevStream?.getTracks().forEach(track => track.stop());
            return screenStream;
        });

    } catch (error) {
        console.error("Error starting screen share:", error);
        toast({ title: "Screen Share Failed", description: "Could not start screen sharing.", variant: "destructive" });
    }
  }, [userId, roomId, toast]);

  const stopScreenShare = useCallback(async () => {
    if(!localStream || !userId) return;
    
    localStream.getTracks().forEach(track => track.stop());
    setIsSharingScreen(false);
    setUsersSharingScreen(prev => prev.filter(uid => uid !== userId));
    
    try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        setLocalStream(audioStream);

        peerConnectionsRef.current.forEach(pc => {
            const videoSender = pc.getSenders().find(s => s.track?.kind === 'video');
            if(videoSender && videoSender.track) {
                pc.removeTrack(videoSender);
            }

            const audioSender = pc.getSenders().find(s => s.track?.kind === 'audio');
            if(audioSender) {
                audioSender.replaceTrack(audioStream.getAudioTracks()[0]);
            } else {
                pc.addTrack(audioStream.getAudioTracks()[0], audioStream);
            }
        });

    } catch(err) {
        console.error("Error resetting to audio stream", err);
    }
  }, [localStream, userId]);

  return {
    localStream,
    remoteStreams,
    isSharingScreen,
    startScreenShare,
    stopScreenShare,
    joinRoom,
    leaveRoom,
    callUser,
    usersSharingScreen,
    connectedUsers
  };
}

    