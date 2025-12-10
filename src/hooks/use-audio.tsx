"use client";

import React, { createContext, useContext, useRef, useEffect } from 'react';

type SoundType = 'login' | 'message' | 'join' | 'leave';

interface AudioContextType {
  playSound: (sound: SoundType) => void;
}

const AudioContext = createContext<AudioContextType | null>(null);

const soundFiles: Record<SoundType, string> = {
  login: '/sounds/login.mp3',
  message: '/sounds/message.mp3',
  join: '/sounds/join.mp3',
  leave: '/sounds/leave.mp3',
};

// A simple in-memory debounce store
const soundDebounce: { [key in SoundType]?: boolean } = {};

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const audioElementsRef = useRef<Record<SoundType, HTMLAudioElement>>({} as any);

  // Pre-load audio elements when the component mounts
  useEffect(() => {
    Object.keys(soundFiles).forEach(key => {
      const soundKey = key as SoundType;
      const audio = new Audio(soundFiles[soundKey]);
      audio.volume = 0.5;
      audioElementsRef.current[soundKey] = audio;
    });
  }, []);

  const playSound = (sound: SoundType) => {
    // Debounce message sounds to prevent spamming
    if (sound === 'message') {
      if (soundDebounce.message) return;
      soundDebounce.message = true;
      setTimeout(() => {
        delete soundDebounce.message;
      }, 500); // 500ms debounce for message sounds
    }

    const audioElement = audioElementsRef.current[sound];

    if (audioElement) {
      // Ensure we rewind the audio to the start if it's already playing
      audioElement.currentTime = 0;
      audioElement.play().catch(error => {
        // This is a common browser restriction if the user hasn't interacted with the page yet.
        // We can log it quietly.
        console.warn(`Could not play sound "${sound}":`, error.message);
      });
    }
  };

  return (
    <AudioContext.Provider value={{ playSound }}>
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
};
