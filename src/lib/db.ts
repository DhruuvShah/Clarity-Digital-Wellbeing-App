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
    return [];
  }
};

export const useHistoricalData = () => {
  const [data, setData] = useState<DailyUsage[]>([]);
  const [loading, setLoading] = useState(true);

  const reloadData = async () => {
    setLoading(true);
    const history = await getHistoricalData();
    setData(history);
    setLoading(false);
  };

  useEffect(() => {
    reloadData();
    const handleDataChanged = () => {
      reloadData();
    };
    window.addEventListener('clarity_data_changed', handleDataChanged);
    return () => {
      window.removeEventListener('clarity_data_changed', handleDataChanged);
    };
  }, []);

  return { data, loading, reloadData };
};

export const saveFeelingLog = async (dateKey: string, log: string) => {
  try {
    await apiRequest('/usage/feeling-log', { method: 'POST', body: JSON.stringify({ dateKey, log }) });
    window.dispatchEvent(new CustomEvent('clarity_data_changed'));
  } catch (err) {
    console.error('Failed to save feeling log', err);
  }
};

export const resetAllData = async () => {
  await apiRequest('/usage/reset', { method: 'DELETE' });
  localStorage.removeItem('clarity_app_limits');
  localStorage.removeItem('clarity_web_limits');
  localStorage.removeItem('daily_goal_ms');
  window.dispatchEvent(new CustomEvent('clarity_data_changed'));
};

export const resetWebActivityData = async () => {
  await apiRequest('/usage/reset-web-activity', { method: 'DELETE' });
  window.dispatchEvent(new CustomEvent('clarity_data_changed'));
};
