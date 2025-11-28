
"use client";

import type { Chat, Message, User } from '@/lib/types';
import { ChatHeader } from './chat-header';
import { MessageList } from './message-list';
import { MessageInput } from './message-input';
import { TypingIndicator } from './typing-indicator';
import { MessageSquareText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { translations } from '@/lib/translations';

type ChatViewProps = {
  chat: Chat | null;
  messages: Message[];
  onSendMessage: (content: string, imageFile?: File) => void;
  onTyping: () => void;
  typingUsers: User[];
  onBlockUser?: () => void;
  isBlocked?: boolean;
  onJoinVoice?: () => void;
  inVoiceChat?: boolean;
  t: typeof translations['en'];
  onReaction: (messageId: string, emoji: string) => void;
  onDeleteMessage: (messageId: string) => void;
  allUsers: User[];
  currentUserId: string;
};

export function ChatView({ chat, messages, onSendMessage, onTyping, typingUsers, onBlockUser, isBlocked, onJoinVoice, inVoiceChat, t, onReaction, onDeleteMessage, allUsers, currentUserId }: ChatViewProps) {
  if (!chat) {
    return (
      <div className="flex h-full flex-1 flex-col items-center justify-center bg-background text-muted-foreground">
        <MessageSquareText className="h-16 w-16 mb-4" />
        <h2 className="text-2xl font-semibold">Welcome to COMS</h2>
        <p>Select a conversation to start chatting.</p>
      </div>
    );
  }

  return (
    <div className={cn("flex h-full flex-col bg-background flex-1")}>
      <ChatHeader 
        chat={chat} 
        onBlockUser={onBlockUser}
        isBlocked={isBlocked}
        onJoinVoice={onJoinVoice}
        inVoiceChat={inVoiceChat}
        t={t}
       />
      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        <MessageList 
          messages={messages} 
          onReaction={onReaction} 
          onDeleteMessage={onDeleteMessage}
          allUsers={allUsers} 
          currentUserId={currentUserId}
          t={t}
        />
      </div>
      <div className="border-t p-4 pt-2">
        <TypingIndicator users={typingUsers} />
        <MessageInput onSendMessage={onSendMessage} onTyping={onTyping} disabled={isBlocked || !chat} t={t} />
      </div>
    </div>
  );
}
