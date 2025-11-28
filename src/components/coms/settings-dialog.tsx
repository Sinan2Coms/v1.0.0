
"use client";

import { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { translations } from '@/lib/translations';
import { Mic, Volume2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';
import { Switch } from '../ui/switch';
import { Separator } from '../ui/separator';

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  t: typeof translations['en'];
}

export function SettingsDialog({ open, onOpenChange, t }: SettingsDialogProps) {
  const [audioInputs, setAudioInputs] = useState<MediaDeviceInfo[]>([]);
  const [audioOutputs, setAudioOutputs] = useState<MediaDeviceInfo[]>([]);
  const [selectedInput, setSelectedInput] = useState<string>('default');
  const [selectedOutput, setSelectedOutput] = useState<string>('default');
  const [inputVolume, setInputVolume] = useState(100);
  const [outputVolume, setOutputVolume] = useState(100);

  const [isTestingMic, setIsTestingMic] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const [showUpdateNotifications, setShowUpdateNotifications] = useState(true);

  useEffect(() => {
    const show = localStorage.getItem('showUpdateNotifications') !== 'false';
    setShowUpdateNotifications(show);
  }, []);

  const handleNotificationToggle = (checked: boolean) => {
    setShowUpdateNotifications(checked);
    localStorage.setItem('showUpdateNotifications', String(checked));
    // Dispatch a storage event to notify other components
    window.dispatchEvent(new Event('storage'));
  };

  useEffect(() => {
    const getDevices = async () => {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        const devices = await navigator.mediaDevices.enumerateDevices();
        const inputs = devices.filter(device => device.kind === 'audioinput');
        const outputs = devices.filter(device => device.kind === 'audiooutput');
        setAudioInputs(inputs);
        setAudioOutputs(outputs);
      } catch (err) {
        console.error("Error enumerating devices:", err);
      }
    };
    if (open) {
      getDevices();
    } else {
        stopMicTest();
    }

    return () => {
        stopMicTest();
    }
  }, [open]);

  const startMicTest = async () => {
    setIsTestingMic(true);
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: { deviceId: selectedInput ? { exact: selectedInput } : undefined }
        });
        streamRef.current = stream;
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        audioContextRef.current = audioContext;
        const analyser = audioContext.createAnalyser();
        analyserRef.current = analyser;
        const source = audioContext.createMediaStreamSource(stream);
        sourceRef.current = source;
        
        source.connect(analyser);
        source.connect(audioContext.destination);

        analyser.fftSize = 256;
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const updateMicLevel = () => {
            if (analyserRef.current) {
                analyserRef.current.getByteFrequencyData(dataArray);
                let sum = 0;
                for(let i = 0; i < bufferLength; i++) {
                    sum += dataArray[i];
                }
                const avg = sum / bufferLength;
                setMicLevel((avg / 128) * 100);
                animationFrameRef.current = requestAnimationFrame(updateMicLevel);
            }
        };
        updateMicLevel();

    } catch (err) {
        console.error("Error accessing mic for testing:", err);
        setIsTestingMic(false);
    }
  };

  const stopMicTest = () => {
    if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
    }
    if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
    }
    if(sourceRef.current) {
        sourceRef.current.disconnect();
        sourceRef.current = null;
    }
    if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
    }
    analyserRef.current = null;
    setIsTestingMic(false);
    setMicLevel(0);
  };
  
  const handleTestMicClick = () => {
    if(isTestingMic) {
        stopMicTest();
    } else {
        startMicTest();
    }
  }


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[525px]">
        <DialogHeader>
          <DialogTitle>{t.settings}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-6 py-4">
            <h3 className="font-semibold">{t.voiceAndVideo}</h3>
            <div className="grid gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="input-device">{t.inputDevice}</Label>
                     <Select value={selectedInput} onValueChange={setSelectedInput} disabled={isTestingMic}>
                        <SelectTrigger id="input-device">
                            <SelectValue placeholder="Select an input device" />
                        </SelectTrigger>
                        <SelectContent>
                           {audioInputs.length > 0 ? audioInputs.map(device => (
                                <SelectItem key={device.deviceId} value={device.deviceId}>{device.label}</SelectItem>
                           )) : <SelectItem value="no-device" disabled>{t.noDevice}</SelectItem>}
                        </SelectContent>
                    </Select>
                    <div className="flex items-center gap-2">
                      <Mic className="h-5 w-5 text-muted-foreground" />
                      <Slider value={[inputVolume]} onValueChange={(v) => setInputVolume(v[0])} max={100} step={1} />
                    </div>
                    {isTestingMic && <Progress value={micLevel} className="h-2" />}
                    <Button variant="outline" onClick={handleTestMicClick} className="mt-2">
                        {isTestingMic ? t.stopTest : t.testMic}
                    </Button>
                </div>
                 <div className="grid gap-2">
                    <Label htmlFor="output-device">{t.outputDevice}</Label>
                     <Select value={selectedOutput} onValueChange={setSelectedOutput}>
                        <SelectTrigger id="output-device">
                            <SelectValue placeholder="Select an output device" />
                        </SelectTrigger>
                        <SelectContent>
                            {audioOutputs.length > 0 ? audioOutputs.map(device => (
                                <SelectItem key={device.deviceId} value={device.deviceId}>{device.label}</SelectItem>
                           )) : <SelectItem value="no-device" disabled>{t.noDevice}</SelectItem>}
                        </SelectContent>
                    </Select>
                     <div className="flex items-center gap-2">
                        <Volume2 className="h-5 w-5 text-muted-foreground" />
                        <Slider value={[outputVolume]} onValueChange={(v) => setOutputVolume(v[0])} max={100} step={1} />
                    </div>
                </div>
            </div>
             <Separator />
             <h3 className="font-semibold">{t.notifications}</h3>
              <div className="flex items-center justify-between space-x-2">
                <div className='space-y-0.5'>
                    <Label htmlFor="update-notifications">{t.updateNotifications}</Label>
                    <p className='text-xs text-muted-foreground'>{t.updateNotificationsDesc}</p>
                </div>
                <Switch
                    id="update-notifications"
                    checked={showUpdateNotifications}
                    onCheckedChange={handleNotificationToggle}
                />
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
