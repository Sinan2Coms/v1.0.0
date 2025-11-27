"use client";

import type { User } from '@/lib/types';
import { cn } from '@/lib/utils';

type TypingIndicatorProps = {
  users: User[];
};

export function TypingIndicator({ users }: TypingIndicatorProps) {
  if (users.length === 0) {
    return <div className="h-6" />;
  }

  const names = users.map(u => u.displayName).join(', ');
  const text = users.length > 2
    ? 'Several people are typing'
    : `${names} ${users.length === 1 ? 'is' : 'are'} typing`;

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground h-6 px-1">
        <div className="flex gap-1 items-center">
            <span className="typing-dot animate-bounce" />
            <span className="typing-dot animate-bounce delay-150" />
            <span className="typing-dot animate-bounce delay-300" />
        </div>
        <p className="truncate">{text}...</p>
        <style jsx>{`
            .typing-dot {
                width: 4px;
                height: 4px;
                border-radius: 50%;
                background-color: currentColor;
            }
            .delay-150 { animation-delay: 150ms; }
            .delay-300 { animation-delay: 300ms; }
        `}</style>
    </div>
  );
}
