import { useAuth } from '../contexts/AuthContext'
import { useState, useEffect } from 'react';

export interface DomainLimit {
  domain: string;
  limitMs: number;
}

export function useAppLimits() {
  const id = useAuth().user!.id
  const [appLimits, setAppLimits] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem(id+'-apps');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return {};
  });

  const [webLimits, setWebLimits] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem(id+'-web');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return {};
  });

  useEffect(() => {
    localStorage.setItem(id+'-apps', JSON.stringify(appLimits));
    window.dispatchEvent(new CustomEvent('clarity_data_changed'));
  }, [appLimits,id]);

  useEffect(() => {
    localStorage.setItem(id+'-web', JSON.stringify(webLimits));
    window.dispatchEvent(new CustomEvent('clarity_data_changed'));
  }, [webLimits,id]);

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
