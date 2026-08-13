import { useState, useEffect } from 'react';

export interface DomainLimit {
  domain: string;
  limitMs: number;
}

export function useAppLimits() {
  const [appLimits, setAppLimits] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('clarity_app_limits');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    // Initial defaults for VS Code and Google Chrome
    return { '2': 2 * 3600 * 1000, '5': 30 * 60 * 1000 };
  });

  const [webLimits, setWebLimits] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('clarity_web_limits');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    // Initial default for youtube.com
    return { 'youtube.com': 60 * 60 * 1000 };
  });

  useEffect(() => {
    localStorage.setItem('clarity_app_limits', JSON.stringify(appLimits));
    window.dispatchEvent(new CustomEvent('clarity_data_changed'));
  }, [appLimits]);

  useEffect(() => {
    localStorage.setItem('clarity_web_limits', JSON.stringify(webLimits));
    window.dispatchEvent(new CustomEvent('clarity_data_changed'));
  }, [webLimits]);

  const setAppLimit = (appId: string, limitMs: number | undefined) => {
    setAppLimits((prev) => {
      const next = { ...prev };
      if (limitMs === undefined) {
        delete next[appId];
      } else {
        next[appId] = limitMs;
      }
      return next;
    });
  };

  const setWebLimit = (domain: string, limitMs: number | undefined) => {
    setWebLimits((prev) => {
      const next = { ...prev };
      if (limitMs === undefined) {
        delete next[domain];
      } else {
        next[domain] = limitMs;
      }
      return next;
    });
  };

  return { appLimits, webLimits, setAppLimit, setWebLimit };
}
