
"use client";

import { useRef, useEffect } from 'react';
import type { Message, User } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { SmilePlus, Trash2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { ScrollArea } from '../ui/scroll-area';
import { format } from 'date-fns';
import Image from 'next/image';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { translations } from '@/lib/translations';


type MessageListProps = {
  messages: Message[];
  onReaction: (messageId: string, emoji: string) => void;
  onDeleteMessage: (messageId: string) => void;
  allUsers: User[];
  currentUserId: string;
  t: typeof translations['en'];
};

const availableReactions = [
  '👍', '❤️', '😂', '😮', '😢', '🙏', '🤔', '🎉', '🔥', '👏', '🙌', '🤩', '🤯', '🤣',
  '😊', '😍', '🥳', '😎', '😭', '😡', '😱', '🤢', '😇', '😈', '👋', '🤝', '💪', '👀', '🌟',
  '💡', '💯', '💤', '✅', '❌', '🍕', '🚗', '🚀', '🧠', '👀', '🤷',
];


export function MessageList({ messages, onReaction, onDeleteMessage, allUsers, currentUserId, t }: MessageListProps) {
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);


  const findSender = (senderId: string) => {
    return allUsers.find(u => u.uid === senderId);
  };

  const getReactionUsers = (userIds: string[]) => {
    return userIds.map(id => {
      if (id === currentUserId) return 'You';
      return findSender(id)?.displayName || 'Unknown';
    }).join(', ');
  }
  
  const formatTimestamp = (timestamp: any) => {
    if (!timestamp) return 'just now';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return format(date, 'p');
  }

  const MessageWrapper = ({ message, children }: { message: Message, children: React.ReactNode }) => {
    const isCurrentUser = message.senderId === currentUserId;

    if (isCurrentUser) {
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div onContextMenu={(e) => e.preventDefault()}>{children}</div>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem
              className="text-destructive"
              onSelect={() => onDeleteMessage(message.id)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              <span>{t.deleteMessage}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }
    return <>{children}</>;
  };

  return (
    <div ref={scrollRef} className="space-y-6 h-full overflow-y-auto">
      {messages.map((message, index) => {
        const isCurrentUser = message.senderId === currentUserId;
        const sender = findSender(message.senderId);
        const showAvatar = !isCurrentUser && (index === 0 || messages[index-1].senderId !== message.senderId);

        return (
          <div key={message.id}>
            <div
              className={cn('group/message flex items-start gap-3 relative', isCurrentUser && 'flex-row-reverse')}
            >
              <div className={cn('w-8', !showAvatar && 'invisible')}>
                  {showAvatar && sender && (
                      <Avatar className="h-8 w-8">
                          <AvatarImage src={sender.photoURL} alt={sender.displayName} />
                          <AvatarFallback>{sender.displayName.charAt(0)}</AvatarFallback>
                      </Avatar>
                  )}
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <div className={cn("flex items-center gap-2", isCurrentUser ? 'flex-row-reverse' : 'flex-row')}>
                        <div
                        className={cn(
                            'max-w-xs md:max-w-md lg:max-w-lg rounded-lg px-4 py-2.5 relative',
                            isCurrentUser
                            ? 'bg-primary text-primary-foreground rounded-br-none'
                            : 'bg-secondary text-secondary-foreground rounded-bl-none'
                        )}
                        >
                        {!isCurrentUser && sender && <p className="text-xs font-semibold mb-1">{sender.displayName}</p>}
                        
                        {message.imageUrl && (
                            <div className="relative w-full aspect-video rounded-md mb-2 overflow-hidden">
                                <Image src={message.imageUrl} alt="Sent image" fill className="object-cover cursor-pointer" onClick={() => window.open(message.imageUrl, '_blank')} />
                            </div>
                        )}
                        {message.content && <p className="text-sm">{message.content}</p>}

                        <p className={cn(
                            "text-xs mt-1",
                            isCurrentUser ? "text-primary-foreground/70" : "text-muted-foreground"
                            )}>{formatTimestamp(message.timestamp)}</p>
                        
                        {message.reactions && Object.keys(message.reactions).length > 0 && (
                            <div className={cn("absolute -bottom-3 flex gap-1", isCurrentUser ? "right-2" : "left-2")}>
                                <TooltipProvider>
                                {Object.entries(message.reactions).map(([emoji, userIds]) => (
                                    <Tooltip key={emoji}>
                                        <TooltipTrigger asChild>
                                            <div 
                                                className={cn(
                                                    "flex items-center gap-1 text-xs rounded-full border px-2 py-0.5 cursor-pointer hover:bg-muted bg-background",
                                                    userIds.includes(currentUserId) ? "border-accent" : "border-border"
                                                )}
                                                onClick={() => onReaction(message.id, emoji)}
                                            >
                                                <span>{emoji}</span>
                                                <span>{userIds.length}</span>
                                            </div>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{getReactionUsers(userIds)}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                ))}
                                </TooltipProvider>
                            </div>
                        )}
                        </div>

                        <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon" className={cn('h-7 w-7 rounded-full opacity-0 group-hover/message:opacity-100 transition-opacity self-start' )}>
                                <SmilePlus className="h-4 w-4" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <ScrollArea className="h-48 w-60">
                                <div className="p-2 grid grid-cols-6 gap-1">
                                    {Array.from(new Set(availableReactions)).map(emoji => (
                                        <Button key={emoji} variant="ghost" size="icon" className="h-8 w-8 rounded-full text-lg" onClick={() => onReaction(message.id, emoji)}>
                                            {emoji}
                                        </Button>
                                    ))}
                                </div>
                            </ScrollArea>
                        </PopoverContent>
                        </Popover>
                    </div>
                </DropdownMenuTrigger>
                {isCurrentUser && (
                    <DropdownMenuContent>
                        <DropdownMenuItem
                        className="text-destructive"
                        onSelect={() => onDeleteMessage(message.id)}
                        >
                        <Trash2 className="mr-2 h-4 w-4" />
                        <span>{t.deleteMessage}</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                )}
                </DropdownMenu>
            </div>
          </div>
        );
      })}
    </div>
  );
}
