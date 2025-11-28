
"use client";

import { useEffect, useRef } from "react";
import { X } from 'lucide-react';
import { Button } from "../ui/button";
import { User } from "@/lib/types";

interface ViewScreenShareProps {
  stream: MediaStream;
  user: User;
  onStopViewing: () => void;
}

export function ViewScreenShare({ stream, user, onStopViewing }: ViewScreenShareProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="flex h-full flex-1 flex-col items-center justify-center bg-black p-4 relative">
      <div className="absolute top-4 left-4 z-10 bg-black/50 text-white p-2 rounded-md">
        <p>Viewing {user.displayName}'s screen</p>
      </div>
      <Button
        variant="destructive"
        className="absolute top-4 right-4 z-10"
        onClick={onStopViewing}
      >
        <X className="h-4 w-4 mr-2" />
        Stop Viewing
      </Button>
      <video
        ref={videoRef}
        className="h-full w-full object-contain"
        autoPlay
        playsInline
      />
    </div>
  );
}
