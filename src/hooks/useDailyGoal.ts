import { useAuth } from '../contexts/AuthContext'
import { useState, useEffect } from "react";

export function useDailyGoal() {
  const id = useAuth().user!.id
  const [goalMs, setGoalMs] = useState<number>(() => {
    const saved = localStorage.getItem(id+'-goal');
    // Default to 8 hours (8 * 3600 * 1000)
    return saved && Number(saved)>0 ? parseInt(saved, 10) : 8 * 3600 * 1000;
  });

  useEffect(() => {
    localStorage.setItem(id+'-goal', goalMs.toString());
  }, [goalMs]);

  return [goalMs, setGoalMs] as const;
}
