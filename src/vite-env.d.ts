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

interface TitleBarOverlayColors {
  color: string;
  symbolColor: string;
}

interface ClarityWindowAPI {
  openExtensionFolder: () => Promise<string>;
  setTitleBarOverlay: (colors: TitleBarOverlayColors) => Promise<void>;
}

interface Window {
  clarityUpdater?: ClarityUpdaterAPI;
  clarityWindow?: ClarityWindowAPI;
}
