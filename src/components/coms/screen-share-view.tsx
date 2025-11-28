
"use client";

import { useEffect, useRef } from "react";

interface ScreenShareViewProps {
  stream: MediaStream;
}

export function ScreenShareView({ stream }: ScreenShareViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="flex h-full flex-1 flex-col items-center justify-center bg-black p-4">
      <video
        ref={videoRef}
        className="h-full w-full object-contain"
        autoPlay
        playsInline
        muted
      />
    </div>
  );
}
