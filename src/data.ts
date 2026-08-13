import { AppUsage, DailyUsage } from './types';
import { subDays, format } from 'date-fns';

export const baseApps: AppUsage[] = [
  { id: '1', name: 'VS Code', category: 'Productivity', iconUrl: 'https://icon.horse/icon/visualstudio.com', timeSpentMs: 4 * 3600 * 1000 + 15 * 60 * 1000, openCount: 12, notifications: 2 },
  { 
    id: '2', name: 'Google Chrome', category: 'Web Browser', iconUrl: 'https://icon.horse/icon/google.com', timeSpentMs: 4 * 3600 * 1000 + 45 * 60 * 1000, openCount: 34, notifications: 15, limitMs: 2 * 3600 * 1000,
    tabs: [
      { name: 'Netflix', url: 'netflix.com', iconUrl: 'https://icon.horse/icon/netflix.com', timeSpentMs: 1.5 * 3600 * 1000, notifications: 1 },
      { name: 'YouTube', url: 'youtube.com', iconUrl: 'https://icon.horse/icon/youtube.com', timeSpentMs: 1 * 3600 * 1000, notifications: 4 },
      { name: 'X / Twitter', url: 'x.com', iconUrl: 'https://icon.horse/icon/x.com', timeSpentMs: 50 * 60 * 1000, notifications: 25 },
      { name: 'Figma', url: 'figma.com', iconUrl: 'https://icon.horse/icon/figma.com', timeSpentMs: 45 * 60 * 1000, notifications: 8 },
      { name: 'GitHub', url: 'github.com', iconUrl: 'https://icon.horse/icon/github.com', timeSpentMs: 25 * 60 * 1000, notifications: 2 },
      { name: 'Notion', url: 'notion.so', iconUrl: 'https://icon.horse/icon/notion.so', timeSpentMs: 20 * 60 * 1000, notifications: 5 }
    ]
  },
  { id: '3', name: 'Slack', category: 'Communication', iconUrl: 'https://icon.horse/icon/slack.com', timeSpentMs: 1 * 3600 * 1000 + 20 * 60 * 1000, openCount: 45, notifications: 84 },
  { id: '4', name: 'Spotify', category: 'Entertainment', iconUrl: 'https://icon.horse/icon/spotify.com', timeSpentMs: 2 * 3600 * 1000 + 10 * 60 * 1000, openCount: 5, notifications: 3 },
  { id: '5', name: 'Discord', category: 'Communication', iconUrl: 'https://icon.horse/icon/discord.com', timeSpentMs: 45 * 60 * 1000, openCount: 15, notifications: 120, limitMs: 30 * 60 * 1000 },
];

export const generateHistoricalData = (): DailyUsage[] => {
  const data: DailyUsage[] = [];
  for (let i = 6; i >= 0; i--) {
    const dateObj = subDays(new Date(), i);
    const dayApps = baseApps.map(a => {
      const multiplier = 0.5 + (Math.random() * 0.8); // 0.5 to 1.3
      const newTime = Math.floor(a.timeSpentMs * multiplier);
      let newTabs;
      if (a.tabs) {
        newTabs = a.tabs.map(t => ({
          ...t,
          timeSpentMs: Math.floor(t.timeSpentMs * multiplier)
        }));
      }
      return {
        ...a,
        timeSpentMs: newTime,
        openCount: Math.floor(a.openCount * multiplier),
        tabs: newTabs
      };
    });
    
    const totalTimeMs = dayApps.reduce((acc, app) => acc + app.timeSpentMs, 0);

    data.push({
      date: format(dateObj, 'MMM dd'),
      fullDate: dateObj,
      totalTimeMs,
      apps: dayApps
    });
  }
  return data;
};

export const formatDuration = (ms: number) => {
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

export const formatDataSize = (bytes: number) => {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
};
