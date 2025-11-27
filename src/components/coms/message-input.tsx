"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { translations } from '@/lib/translations';

type MessageInputProps = {
  onSendMessage: (content: string) => void;
  onTyping: () => void;
  disabled?: boolean;
  t: typeof translations['en'];
};

export function MessageInput({ onSendMessage, onTyping, disabled, t }: MessageInputProps) {
  const [content, setContent] = useState('');

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    if (!disabled) {
        onTyping();
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim() && !disabled) {
      onSendMessage(content.trim());
      setContent('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit(e as any);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn("relative", disabled && "opacity-50")}>
      <Textarea
        value={content}
        onChange={handleContentChange}
        onKeyDown={handleKeyDown}
        placeholder={disabled ? t.blockedMessagePlaceholder : t.messagePlaceholder}
        className="pr-20 min-h-[48px] resize-none"
        rows={1}
        disabled={disabled}
      />
      <Button
        type="submit"
        size="icon"
        className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full w-9 h-9 bg-accent hover:bg-accent/90"
        disabled={!content.trim() || disabled}
      >
        <Send className="h-4 w-4" />
        <span className="sr-only">Send</span>
      </Button>
    </form>
  );
}
