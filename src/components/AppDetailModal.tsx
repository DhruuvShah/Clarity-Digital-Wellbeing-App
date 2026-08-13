import { useState, useEffect, useMemo } from "react";
import { AppUsage } from "../types";
import { formatDuration } from "../data";
import { X, Clock, MousePointer2, Bell, BarChart2 } from "lucide-react";
import { AppIcon } from "./Dashboard";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";


interface AppDetailModalProps {
  app: AppUsage;
  onClose: () => void;
}

export function AppDetailModal({ app, onClose }: AppDetailModalProps) {
  const [viewMode, setViewMode] = useState<"hourly" | "daily">("daily");
  const [selectedBarIndex, setSelectedBarIndex] = useState<number | null>(6); // Defaults to today in daily view

  useEffect(() => {
    setSelectedBarIndex(viewMode === "hourly" ? 23 : 6);
  }, [viewMode]);

  // Calculate stats based on view mode
  const currentScreenTime =
    viewMode === "hourly" ? Math.floor(app.timeSpentMs / 12) : app.timeSpentMs; // Simulation for hourly avg
  const currentOpens =
    viewMode === "hourly"
      ? Math.max(1, Math.floor(app.openCount / 12))
      : app.openCount;
  const currentNotifications =
    viewMode === "hourly"
      ? Math.floor((app.notifications || 0) / 12)
      : app.notifications || 0;

  // Generate fake hourly data for the chart
  const hourlyData = useMemo(() => Array.from({ length: 24 }).map((_, i) => ({
    time: `${i}:00`,
    value: Math.floor(Math.random() * (app.timeSpentMs / 10)), // random spread
  })), [app.timeSpentMs]);

  // Generate fake daily data
  const dailyData = useMemo(() => Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return {
      time: d.toLocaleDateString(undefined, { weekday: "short" }),
      value: Math.floor(
        Math.random() * app.timeSpentMs + app.timeSpentMs * 0.5,
      ),
    };
  }), [app.timeSpentMs]);

  const chartData = viewMode === "hourly" ? hourlyData : dailyData;
  const selectedSlot = selectedBarIndex !== null ? chartData[selectedBarIndex] : null;

  const displayScreenTime = selectedSlot ? selectedSlot.value : currentScreenTime;
  const displayOpens = selectedSlot ? Math.max(1, Math.floor(selectedSlot.value / 400000)) : currentOpens;
  const displayNotifications = selectedSlot ? Math.floor(selectedSlot.value / 800000) : currentNotifications;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface border border-border rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-border flex justify-between items-start bg-surface shrink-0">
          <div className="flex items-center gap-4">
            <AppIcon src={app.iconUrl} name={app.name} size="md" />
            <div>
              <h2 className="text-xl font-bold text-text-main">{app.name}</h2>
              <p className="text-sm font-medium text-text-muted">
                {app.category}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-text-muted hover:text-text-main transition-all duration-300 rounded-3xl hover:bg-surface-hover cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto scrollbar-thin flex-1 bg-bg/50">
          {/* Stats Grid */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs">
              <div className="flex items-center gap-2 text-text-muted mb-2">
                <Clock className="w-4 h-4 text-google-blue" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Screen Time
                </span>
              </div>
              <div className="text-2xl font-display text-text-main">
                {formatDuration(displayScreenTime)}
              </div>
              <div className="text-[11px] font-semibold text-text-muted mt-1">
                {selectedSlot ? `Slot: ${selectedSlot.time}` : (viewMode === "hourly" ? "hourly avg" : "total today")}
              </div>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs">
              <div className="flex items-center gap-2 text-text-muted mb-2">
                <MousePointer2 className="w-4 h-4 text-google-yellow" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Launches
                </span>
              </div>
              <div className="text-2xl font-display text-text-main">
                {displayOpens}
              </div>
              <div className="text-[11px] font-semibold text-text-muted mt-1">
                {selectedSlot ? `Slot: ${selectedSlot.time}` : (viewMode === "hourly" ? "hourly avg" : "total today")}
              </div>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs">
              <div className="flex items-center gap-2 text-text-muted mb-2">
                <Bell className="w-4 h-4 text-google-red" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Notifications
                </span>
              </div>
              <div className="text-2xl font-display text-text-main">
                {displayNotifications}
              </div>
              <div className="text-[11px] font-semibold text-text-muted mt-1">
                {selectedSlot ? `Slot: ${selectedSlot.time}` : (viewMode === "hourly" ? "hourly avg" : "total today")}
              </div>
            </div>
          </div>

          {/* Chart Section */}
          <div className="p-6 pt-0">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-text-main flex items-center gap-2 uppercase tracking-wide">
                <BarChart2 className="w-5 h-5 text-google-blue" />
                Usage Trends
              </h3>

              <div className="flex bg-surface rounded-3xl p-1 border border-border shadow-xs">
                <button
                  onClick={() => { setViewMode("hourly"); setSelectedBarIndex(null); }}
                  className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wide rounded-xl transition-all duration-300 cursor-pointer ${viewMode === "hourly" ? "bg-google-blue text-white shadow-xs" : "text-text-muted hover:text-text-main"}`}
                >
                  Hourly
                </button>
                <button
                  onClick={() => { setViewMode("daily"); setSelectedBarIndex(null); }}
                  className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wide rounded-xl transition-all duration-300 cursor-pointer ${viewMode === "daily" ? "bg-google-blue text-white shadow-xs" : "text-text-muted hover:text-text-main"}`}
                >
                  Daily
                </button>
              </div>
            </div>

            <div className="h-60 w-full bg-surface border border-border rounded-3xl p-4 shadow-xs">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
                >
                  <XAxis
                    dataKey="time"
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fill: "var(--color-text-muted)",
                      fontSize: 11,
                      fontWeight: "bold",
                    }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fill: "var(--color-text-muted)",
                      fontSize: 11,
                      fontWeight: "bold",
                    }}
                    tickFormatter={(val) => formatDuration(val)}
                  />
                  <Tooltip
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{
                      backgroundColor: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "12px",
                      color: "var(--color-text-main)",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                    }}
                    itemStyle={{
                      color: "var(--color-text-main)",
                      fontWeight: "bold",
                    }}
                    labelStyle={{
                      color: "var(--color-text-muted)",
                      marginBottom: "4px",
                      fontSize: "11px",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      fontWeight: "bold",
                    }}
                    formatter={(value) => [
                      formatDuration(Number(value ?? 0)),
                      "Time Spent",
                    ]}
                  />
                  <Bar
                    dataKey="value"
                    radius={[4, 4, 0, 0]}
                    onClick={(data, index) => setSelectedBarIndex(index)}
                    style={{ cursor: "pointer" }}
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={index === selectedBarIndex ? "#4285f4" : "var(--color-border-strong)"}
                        className="transition-colors duration-200 hover:opacity-80"
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Tab Breakdown (If applicable) */}
          {app.tabs && app.tabs.length > 0 && (
            <div className="px-6 pb-6 border-t border-border pt-6 bg-surface">
              <h3 className="text-sm font-bold text-text-main mb-4 uppercase tracking-wide">
                Top Domains
              </h3>
              <div className="space-y-2">
                {[...app.tabs]
                  .sort((a, b) => b.timeSpentMs - a.timeSpentMs)
                  .map((tab, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-4 bg-surface border border-border rounded-3xl shadow-sm hover:border-border-strong transition-all duration-300 "
                    >
                      <div className="flex items-center gap-3">
                        <AppIcon src={tab.iconUrl} name={tab.name} size="sm" />
                        <div>
                          <div className="text-sm text-text-main font-bold">
                            {tab.name}
                          </div>
                          <div className="text-xs text-text-muted font-mono">
                            {tab.url}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-sm text-text-main font-bold">
                          {formatDuration(tab.timeSpentMs)}
                        </span>
                        {tab.notifications ? (
                          <span className="text-[10px] font-bold tracking-wider uppercase text-accent-orange bg-accent-orange/10 px-2 py-0.5 rounded-full">
                            {tab.notifications} alerts
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
