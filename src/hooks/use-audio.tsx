"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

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

const soundDebounce: { [key: string]: boolean } = {};

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [soundToPlay, setSoundToPlay] = useState<SoundType | null>(null);

  useEffect(() => {
    // Create a single, reusable Audio element.
    audioRef.current = new Audio();
    audioRef.current.volume = 0.5;

    // A cleanup function to ensure we don't have dangling audio elements.
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (soundToPlay && audioRef.current) {
      // Set the source for the sound to play
      audioRef.current.src = soundFiles[soundToPlay];
      
      // Play the sound
      audioRef.current.play().catch(error => {
        // This catch block is important to handle browsers' autoplay policies.
        // The user must interact with the document first.
        // We log it quietly, as it's an expected browser behavior.
        console.warn(`Could not play sound "${soundToPlay}":`, error.message);
      });

      // Reset the state so the same sound can be triggered again
      setSoundToPlay(null);
    }
  }, [soundToPlay]);

  const playSound = useCallback((sound: SoundType) => {
    const debounceMs = sound === 'message' ? 300 : 0;
    if (debounceMs > 0) {
        if (soundDebounce[sound]) return;
        soundDebounce[sound] = true;
        setTimeout(() => {
            delete soundDebounce[sound];
        }, debounceMs);
    }
    setSoundToPlay(sound);
  }, []);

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
