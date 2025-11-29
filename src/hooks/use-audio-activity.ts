
'use client';

import { useState, useEffect, useRef } from 'react';

const FFT_SIZE = 512;
const SPEAKING_THRESHOLD = 5; // Sensitivity for speaking detection
const UPDATE_INTERVAL = 200; // ms

export function useAudioActivity(stream: MediaStream | undefined, isEnabled: boolean): boolean {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameId = useRef<number | null>(null);

  useEffect(() => {
    if (!stream || !stream.getAudioTracks().length || !isEnabled) {
      setIsSpeaking(false);
      return;
    }

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = FFT_SIZE;
    source.connect(analyser);

    analyserRef.current = analyser;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let lastCheck = 0;

    const checkSpeaking = (time: number) => {
      if (time - lastCheck > UPDATE_INTERVAL) {
        lastCheck = time;
        if (analyserRef.current) {
          analyserRef.current.getByteFrequencyData(dataArray);
          const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
          
          if (average > SPEAKING_THRESHOLD) {
            setIsSpeaking(true);
          } else {
            setIsSpeaking(false);
          }
        }
      }
      animationFrameId.current = requestAnimationFrame(checkSpeaking);
    };

    animationFrameId.current = requestAnimationFrame(checkSpeaking);

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      source.disconnect();
      analyser.disconnect();
      audioContext.close().catch(console.error);
      analyserRef.current = null;
      setIsSpeaking(false);
    };
  }, [stream, isEnabled]);

  return isSpeaking;
}
