
"use client";

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, Paperclip, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { translations } from '@/lib/translations';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';

type MessageInputProps = {
  onSendMessage: (content: string, imageFile?: File) => void;
  onTyping: () => void;
  disabled?: boolean;
  t: typeof translations['en'];
};

export function MessageInput({ onSendMessage, onTyping, disabled, t }: MessageInputProps) {
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    if (!disabled && e.target.value) {
        onTyping();
    }
  }

  const handleAttachClick = () => {
    toast({
      title: "Feature Under Construction",
      description: "Image sending is being improved and will be available soon.",
    });
  }

  const processFile = (file: File) => {
    // This functionality is disabled for now.
    handleAttachClick();
    return;
      if (file && file.type.startsWith('image/')) {
          setImageFile(file);
          const reader = new FileReader();
          reader.onloadend = () => {
            setImagePreview(reader.result as string);
          };
          reader.readAsDataURL(file);
      }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const file = e.clipboardData.files[0];
    if (file && file.type.startsWith('image/')) {
        e.preventDefault();
        processFile(file);
    }
  }

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if(fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim() && !disabled) {
      onSendMessage(content.trim());
      setContent('');
      handleRemoveImage();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit(e as any);
    }
  }

  return (
    <div className={cn("relative", disabled && "opacity-50")}>
      {imagePreview && (
        <div className="p-2 relative w-32 h-32 rounded-md mb-2 border">
            <Image src={imagePreview} alt="Image preview" fill className="object-cover rounded-md" />
            <Button
                variant="ghost"
                size="icon"
                className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/50 text-white hover:bg-black/75"
                onClick={handleRemoveImage}
            >
                <X className="h-4 w-4" />
            </Button>
        </div>
      )}
      <form onSubmit={handleSubmit} className="relative">
        <Textarea
          value={content}
          onChange={handleContentChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={disabled ? t.blockedMessagePlaceholder : t.messagePlaceholder}
          className="pr-20 min-h-[48px] resize-none"
          rows={1}
          disabled={disabled}
        />
        <div className="absolute top-1/2 right-3 -translate-y-1/2 flex items-center gap-1">
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="rounded-full w-9 h-9"
                onClick={handleAttachClick}
                disabled={disabled}
            >
                <Paperclip className="h-5 w-5" />
                <span className="sr-only">Attach file</span>
            </Button>
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange}
                className="hidden"
                accept="image/*"
                disabled={true}
            />
            <Button
            type="submit"
            size="icon"
            className="rounded-full w-9 h-9 bg-accent hover:bg-accent/90"
            disabled={(!content.trim() && !imageFile) || disabled}
            >
            <Send className="h-4 w-4" />
            <span className="sr-only">Send</span>
            </Button>
        </div>
      </form>
    </div>
  );
}
