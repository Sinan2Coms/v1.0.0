
"use client";

import { useState, useEffect } from 'react';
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

  useEffect(() => {
    const getDevices = async () => {
      try {
        // Request permission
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
    }
  }, [open]);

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
                     <Select value={selectedInput} onValueChange={setSelectedInput}>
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
        </div>
      </DialogContent>
    </Dialog>
  );
}
