import { Button } from './Button'
import { useState, useRef, useCallback } from 'react';
import { toBlob } from 'html-to-image';
import { X, Copy, Check } from 'lucide-react';
import { AppUsage } from '../lib/types';
import { formatDuration } from '../lib/data';
import { AppIcon } from './AppIcon';

export function DailyShareModal({
  apps,
  totalTimeMs,
  date,
  onClose,
}: {
  apps: AppUsage[];
  totalTimeMs: number;
  date: Date;
  onClose: () => void;
}) {
  const [includeApps, setIncludeApps] = useState(false);
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleCopy = useCallback(async () => {
    if (!cardRef.current) return;

    try {
      const blob = await toBlob(cardRef.current, {
        cacheBust: true,
        backgroundColor: 'transparent',
      });

      if (!blob) return;

      try {
        await navigator.clipboard.write([
          new ClipboardItem({ [blob.type]: blob }),
        ]);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = 'takt-daily-share.png';
        link.href = url;
        link.click();
        URL.revokeObjectURL(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      setCopied(false);
    }
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-bg/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-surface border border-border rounded-3xl p-8 shadow-2xl relative">
        <Button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full hover:bg-surface-hover text-text-muted transition-colors"
          aria-label="Close share modal"
        >
          <X className="w-5 h-5" />
        </Button>

        <h2 className="text-2xl font-bold text-text-main mb-6">Share Daily Progress</h2>

        <div className="flex flex-col gap-4 mb-8 bg-surface-hover/50 p-4 rounded-3xl border border-border">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={!includeApps}
              onChange={() => setIncludeApps(false)}
              className="w-4 h-4 accent-primary rounded-full"
            />
            <span className="text-sm font-medium text-text-main">
              I want to share my data with only the time.
            </span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={includeApps}
              onChange={() => setIncludeApps(true)}
              className="w-4 h-4 accent-primary rounded-full"
            />
            <span className="text-sm font-medium text-text-main">
              I want to share my data with time and apps which I have used.
            </span>
          </label>
        </div>

        <div className="flex justify-center mb-8 bg-bg p-8 rounded-3xl border border-border overflow-hidden">
          <div
            ref={cardRef}
            className="bg-surface p-8 rounded-3xl border border-border shadow-lg w-full max-w-md relative overflow-hidden"
            style={{ background: 'var(--surface)' }}
          >
            <div className="text-center relative z-10">
              <div className="text-sm font-bold text-primary mb-2 uppercase tracking-widest">
                {date.toLocaleDateString(undefined, {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}
              </div>
              <div className="text-4xl font-black text-text-main mb-1 tracking-tight">
                {formatDuration(totalTimeMs)}
              </div>
              <div className="text-sm font-medium text-text-muted mb-6">
                Total Screen Time
              </div>

              {includeApps && (
                <div className="space-y-3 text-left border-t border-border pt-6 mt-2">
                  {apps.slice(0, 5).map((app) => (
                    <div key={app.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <AppIcon src={app.iconUrl} name={app.name} size="sm" />
                        <span className="font-semibold text-text-main text-sm">{app.name}</span>
                      </div>
                      <span className="font-bold text-text-muted text-sm">
                        {formatDuration(app.timeSpentMs)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-8 text-xs font-bold text-text-muted/50 uppercase tracking-widest">
                Takt Wellbeing
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-4">
          <Button
            onClick={handleCopy}
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-text px-6 py-3 rounded-3xl font-bold transition-all shadow-sm"
          >
            {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            {copied ? 'Copied to Clipboard' : 'Copy Image'}
          </Button>
        </div>
      </div>
    </div>
  );
}
