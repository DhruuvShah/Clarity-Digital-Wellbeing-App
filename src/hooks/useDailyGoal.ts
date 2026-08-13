import { useState, useEffect } from "react";

export function useDailyGoal() {
  const [goalMs, setGoalMs] = useState<number>(() => {
    const saved = localStorage.getItem("daily_goal_ms");
    // Default to 8 hours (8 * 3600 * 1000)
    return saved ? parseInt(saved, 10) : 8 * 3600 * 1000;
  });

  useEffect(() => {
    localStorage.setItem("daily_goal_ms", goalMs.toString());
  }, [goalMs]);

  return [goalMs, setGoalMs] as const;
}
