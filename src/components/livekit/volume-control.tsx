
"use client";

import { useState } from 'react';
import { Participant, Track } from 'livekit-client';
import { useTrackVolume } from '@livekit/components-react';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { Volume2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { cn } from '@/lib/utils';

interface VolumeControlProps {
  participant: Participant;
}

export function VolumeControl({ participant }: VolumeControlProps) {
  const [showSlider, setShowSlider] = useState(false);
  const audioTrack = participant.getTrack(Track.Source.Audio)?.publication;
  const { volume } = useTrackVolume(audioTrack);

  const handleVolumeChange = (value: number[]) => {
    if (audioTrack?.track) {
      audioTrack.track.setVolume(value[0] / 100);
    }
  };

  if (!participant.isMicrophoneEnabled || !audioTrack) {
    return null;
  }

  return (
    <Popover open={showSlider} onOpenChange={setShowSlider}>
        <PopoverTrigger asChild>
             <Button 
                variant="ghost" 
                size="icon" 
                className={cn(
                    "h-7 w-7 rounded-full text-muted-foreground transition-opacity",
                    showSlider && "opacity-100"
                )}
            >
                <Volume2 className="h-4 w-4" />
            </Button>
        </PopoverTrigger>
        <PopoverContent className="w-40 p-2" align="center" side="top">
            <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-muted-foreground"/>
                <Slider
                    defaultValue={[volume * 100]}
                    max={100}
                    step={1}
                    onValueChange={handleVolumeChange}
                />
            </div>
        </PopoverContent>
    </Popover>
  );
}
