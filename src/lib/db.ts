import { useState, useEffect } from 'react';
import { DailyUsage } from './types';
import { apiRequest } from './api';

export const getHistoricalData = async (): Promise<DailyUsage[]> => {
  try {
    const data = await apiRequest('/usage/history');
    return (data.history || []).map((d: any) => ({
      ...d,
      fullDate: new Date(d.fullDate),
    }));
  } catch (err) {
    console.error('Failed to fetch usage history', err);
    throw err;
  }
};

export const useHistoricalData = () => {
  const [data, setData] = useState<DailyUsage[]>([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  const reloadData = async () => {
    try {
      const history = await getHistoricalData();
      const now = new Date()
      if (history.at(-1)?.fullDate.toDateString() !== now.toDateString()) {
        history.push({date:now.toLocaleDateString('en-US',{month:'short',day:'2-digit'}),fullDate:now,apps:[],totalTimeMs:0})
      }
      setData(history)
      setError(false)
    } catch { setError(true) } finally { setLoading(false) }
  };

  useEffect(() => {
    reloadData();
    const timer = setInterval(reloadData, 10000);
    const handleDataChanged = () => {
      reloadData();
    };
    window.addEventListener('clarity_data_changed', handleDataChanged);
    return () => {
      clearInterval(timer);
      window.removeEventListener('clarity_data_changed', handleDataChanged);
    };
  }, []);

  return { data, error, loading, reloadData };
};

export const saveFeelingLog = async (dateKey: string, log: string) => {
  try {
    await apiRequest('/usage/feeling-log', { method: 'POST', body: JSON.stringify({ dateKey, log }) });
    window.dispatchEvent(new CustomEvent('clarity_data_changed'));
  } catch (err) {
    throw err;
  }
};

export const resetAllData = async (id:string) => {
  await apiRequest('/usage/reset', { method: 'DELETE' });
  localStorage.removeItem(id+'-apps');
  localStorage.removeItem(id+'-web');
  localStorage.removeItem(id+'-goal');
  window.dispatchEvent(new CustomEvent('clarity_data_changed'));
};

export const resetWebActivityData = async () => {
  await apiRequest('/usage/reset-web-activity', { method: 'DELETE' });
  window.dispatchEvent(new CustomEvent('clarity_data_changed'));
};
