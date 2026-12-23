export interface BrowserTab {
  name: string;
  url: string;
  iconUrl: string;
  timeSpentMs: number;
  dataUsageBytes?: number;
  notifications?: number;
  limitMs?: number;
}

export interface AppUsage {
  id: string;
  name: string;
  category: string;
  iconUrl: string; // clearbit or equivalent url
  timeSpentMs: number;
  networkActiveMs?: number;
  openCount: number;
  notifications: number;
  limitMs?: number;
  tabs?: BrowserTab[];
}

export interface DailyUsage {
  date: string;
  fullDate: Date;
  totalTimeMs: number;
  hours?: number[];
  apps: AppUsage[];
  feelingLog?: string;
}

export type ViewState = 
  | 'dashboard' 
  | 'usage-detail' 
  | 'timers' 
  | 'bedtime-focus' 
  | 'recap' 
  | 'architecture';
