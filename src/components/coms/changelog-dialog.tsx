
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

export function ChangelogDialog({ open, onOpenChange, t }: ChangelogDialogProps) {
  const getBadgeText = (type: string) => {
    switch (type) {
      case 'feature':
        return t.badgeNew;
      case 'fix':
        return t.badgeFix;
      case 'update':
        return t.badgeUpdate;
      default:
        return type;
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md md:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t.whatsNewTitle}</DialogTitle>
          <DialogDescription>
            {t.whatsNewDescription}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-[60vh] pr-6">
          <div className="space-y-8">
            {t.changelog.map((entry) => (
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
                        {getBadgeText(change.type)}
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
