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
    return {};
  });

  const [webLimits, setWebLimits] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('clarity_web_limits');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return {};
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
