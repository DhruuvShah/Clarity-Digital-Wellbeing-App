import { Button } from './Button'
import { useState, useEffect, useMemo } from "react";
import { AppUsage, DailyUsage } from "../lib/types";
import { formatDuration } from "../lib/data";
import { X, Clock, MousePointer2, Wifi, BarChart2 } from "lucide-react";
import { AppIcon } from "./AppIcon";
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
  initialDate?: string;
  history: DailyUsage[];
  onClose: () => void;
}

export function AppDetailModal({ app, history, initialDate, onClose }: AppDetailModalProps) {
  // Real per-day totals for this app, pulled from actual tracked history —
  // there's no hourly-granularity tracking anywhere in the pipeline, so this
  // is the finest real breakdown available.
  const chartData = useMemo(
    () =>
      history.map((d) => {
        const entry = d.apps.find((a) => a.id === app.id);
        return {
          time: d.date,
          value: entry?.timeSpentMs ?? 0,
          opens: entry?.openCount ?? 0,
          network: entry?.networkActiveMs ?? 0, tabs: entry?.tabs || [],
        };
      }),
    [history, app.id],
  );

  const [selectedBarIndex, setSelectedBarIndex] = useState<number | null>(null);

  useEffect(() => {
    setSelectedBarIndex(initialDate ? chartData.findIndex(t=>t.time===initialDate) : chartData.length-1);
  }, [chartData.length,initialDate]);

  useEffect(() => {
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', dismiss)
    return () => window.removeEventListener('keydown', dismiss)
  },[onClose])

  const selectedSlot = selectedBarIndex !== null ? chartData[selectedBarIndex] : null;

  const displayScreenTime = selectedSlot ? selectedSlot.value : app.timeSpentMs;
  const displayOpens = selectedSlot ? selectedSlot.opens : app.openCount;
  const tabs = selectedSlot?.tabs || app.tabs || [];

  return (
    <div role="dialog" aria-modal="true" aria-label={app.name} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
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
          <Button
            aria-label="Close details" onClick={onClose}
            className="p-2 text-text-muted hover:text-text-main transition-all duration-300 rounded-3xl hover:bg-surface-hover cursor-pointer"
          >
            <X className="w-5 h-5" />
          </Button>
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
                {selectedSlot ? selectedSlot.time : "today"}
              </div>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs">
              <div className="flex items-center gap-2 text-text-muted mb-2">
                <MousePointer2 className="w-4 h-4 text-google-yellow" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Focus changes
                </span>
              </div>
              <div className="text-2xl font-display text-text-main">
                {displayOpens}
              </div>
              <div className="text-[11px] font-semibold text-text-muted mt-1">
                {selectedSlot ? selectedSlot.time : "today"}
              </div>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs">
              <div className="flex items-center gap-2 text-text-muted mb-2">
                <Wifi className="w-4 h-4 text-google-red" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Connected
                </span>
              </div>
              <div className="text-2xl font-display text-text-main">
                {formatDuration(selectedSlot?.network ?? app.networkActiveMs ?? 0)}
              </div>
              <div className="text-[11px] font-semibold text-text-muted mt-1">
                {selectedSlot ? selectedSlot.time : "today"}
              </div>
            </div>
          </div>

          {/* Chart Section */}
          <div className="p-6 pt-0">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-text-main flex items-center gap-2 uppercase tracking-wide">
                <BarChart2 className="w-5 h-5 text-google-blue" />
                Last {chartData.length} Days
              </h3>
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
                        fill={index === selectedBarIndex ? "#ff632e" : "var(--color-border-strong)"}
                        className="transition-colors duration-200 hover:opacity-80"
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Tab Breakdown (If applicable) */}
          {tabs.length > 0 && (
            <div className="px-6 pb-6 border-t border-border pt-6 bg-surface">
              <h3 className="text-sm font-bold text-text-main mb-4 uppercase tracking-wide">
                Top Domains
              </h3>
              <div className="space-y-2">
                {[...tabs]
                  .sort((a, b) => b.timeSpentMs - a.timeSpentMs)
                  .map((tab, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-4 bg-surface border border-border rounded-3xl shadow-sm hover:border-border-strong transition-all duration-300 "
                    >
                      <div className="flex items-center gap-3">
                        <AppIcon src="" name={tab.name} size="sm" />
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
