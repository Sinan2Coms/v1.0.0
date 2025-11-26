"use client";

import { useRef, useEffect } from 'react';
import type { Message } from '@/lib/types';
import { currentUser, users } from '@/lib/data';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

type MessageListProps = {
  messages: Message[];
};

export function MessageList({ messages }: MessageListProps) {
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);


  const findSender = (senderId: string) => {
    return users.find(u => u.id === senderId);
  };

  return (
    <div ref={scrollRef} className="space-y-6 h-full overflow-y-auto">
      {messages.map((message, index) => {
        const isCurrentUser = message.senderId === currentUser.id;
        const sender = findSender(message.senderId);
        const showAvatar = !isCurrentUser && (index === 0 || messages[index-1].senderId !== message.senderId);

        return (
          <div
            key={message.id}
            className={cn('flex items-end gap-3', isCurrentUser && 'flex-row-reverse')}
          >
            <div className={cn('w-8', !showAvatar && 'invisible')}>
                {showAvatar && (
                    <Avatar className="h-8 w-8">
                        <AvatarImage src={sender?.avatarUrl} alt={sender?.name} />
                        <AvatarFallback>{sender?.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                )}
            </div>

            <div
              className={cn(
                'max-w-xs md:max-w-md lg:max-w-lg rounded-lg px-4 py-2.5',
                isCurrentUser
                  ? 'bg-primary text-primary-foreground rounded-br-none'
                  : 'bg-secondary text-secondary-foreground rounded-bl-none'
              )}
            >
              <p className="text-sm">{message.content}</p>
              <p className={cn(
                  "text-xs mt-1",
                  isCurrentUser ? "text-primary-foreground/70" : "text-muted-foreground"
                )}>{message.timestamp}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
