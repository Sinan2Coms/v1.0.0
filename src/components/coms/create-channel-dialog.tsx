
"use client";

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { translations } from '@/lib/translations';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Headphones, MessageSquare } from 'lucide-react';

interface CreateChannelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (name: string, type: 'text' | 'voice') => void;
  t: typeof translations['en'];
}

export function CreateChannelDialog({ open, onOpenChange, onCreate, t }: CreateChannelDialogProps) {
  const [channelName, setChannelName] = useState('');
  const [channelType, setChannelType] = useState<'text' | 'voice'>('text');

  const handleCreate = () => {
    onCreate(channelName, channelType);
    setChannelName('');
    setChannelType('text');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create Channel</DialogTitle>
          <DialogDescription>
            Give your new channel a name and choose its type.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
            <div className="grid gap-2">
                <Label>Channel Type</Label>
                <RadioGroup defaultValue="text" value={channelType} onValueChange={(value: 'text' | 'voice') => setChannelType(value)}>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="text" id="r1" />
                        <Label htmlFor="r1" className='flex items-center gap-2'><MessageSquare className="h-4 w-4" /> Text Channel</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="voice" id="r2" />
                        <Label htmlFor="r2" className='flex items-center gap-2'><Headphones className="h-4 w-4" /> Voice Channel</Label>
                    </div>
                </RadioGroup>
            </div>
            <div className="grid gap-2">
                <Label htmlFor="name">
                Channel Name
                </Label>
                <Input
                id="name"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                placeholder="new-channel"
                />
            </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleCreate}>
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
