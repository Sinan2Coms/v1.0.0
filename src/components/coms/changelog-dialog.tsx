
"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { translations } from '@/lib/translations';

interface ChangelogDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  t: typeof translations['en'];
}

const changelog = [
  {
    version: '1.7.2',
    date: 'July 2024',
    changes: [
      { type: 'feature', description: 'Added a "What\'s New" changelog to keep you updated on all the latest features and fixes.' },
      { type: 'update', description: 'Removed the "dev-team" channel from the default list.' },
    ]
  },
  {
    version: '1.7.1',
    date: 'July 2024',
    changes: [
      { type: 'fix', description: 'Resolved a permissions issue that prevented default channels from being created.' },
      { type: 'update', description: 'Refined the app startup sequence for better reliability.' },
    ],
  },
  {
    version: '1.7',
    date: 'July 2024',
    changes: [
      { type: 'feature', description: 'The welcome screen is now perfectly centered and remains until a chat is selected.' },
      { type: 'fix', description: 'Improved layout consistency on different screen sizes.' },
    ],
  },
  {
    version: '1.6',
    date: 'June 2024',
    changes: [
      { type: 'feature', description: 'Implemented real-time messaging for instant communication.' },
      { type: 'feature', description: 'Added user and channel lists with live status updates.' },
      { type: 'feature', description: 'User authentication is now fully integrated and secure.' },
    ],
  },
];

export function ChangelogDialog({ open, onOpenChange, t }: ChangelogDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md md:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t.whatsNew}</DialogTitle>
          <DialogDescription>
            Here’s a summary of the latest updates and improvements.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-[60vh] pr-6">
          <div className="space-y-8">
            {changelog.map((entry) => (
              <div key={entry.version} className="relative pl-6">
                <div className="absolute left-0 top-1 h-full w-px bg-border"></div>
                <div className="absolute left-[-5px] top-1.5 h-3 w-3 rounded-full bg-primary"></div>
                <p className="text-sm font-semibold text-muted-foreground">{entry.date}</p>
                <h3 className="text-lg font-bold">Version {entry.version}</h3>
                <ul className="mt-2 list-none space-y-2">
                  {entry.changes.map((change, index) => (
                    <li key={index} className="flex items-start gap-2">
                       <Badge
                        variant={change.type === 'feature' ? 'default' : 'secondary'}
                        className={change.type === 'fix' ? 'bg-accent text-accent-foreground' : ''}
                      >
                        {change.type === 'feature' ? 'New' : change.type === 'fix' ? 'Fix' : 'Update'}
                      </Badge>
                      <span className="flex-1 text-sm text-muted-foreground">{change.description}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
