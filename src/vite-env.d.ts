/// <reference types="vite/client" />

interface UpdateStatus {
  state: 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'error';
  version?: string;
  percent?: number;
  message?: string;
}

interface ClarityUpdaterAPI {
  checkForUpdates: () => Promise<void>;
  installUpdate: () => Promise<void>;
  onStatus: (callback: (status: UpdateStatus) => void) => () => void;
}

interface Window {
  clarityUpdater?: ClarityUpdaterAPI;
}
