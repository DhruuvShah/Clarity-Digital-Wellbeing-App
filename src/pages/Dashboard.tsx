import { useState, useEffect } from 'react';
import { PageTransition } from '../components/PageTransition';
import { formatDuration } from '../lib/data';
import { useHistoricalData, saveFeelingLog } from '../lib/db';
import { useAppLimits } from '../hooks/useAppLimits';
import { format } from 'date-fns';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Bell,
  ChevronDown,
  Calendar,
  Share,
  Monitor,
  MousePointer2,
  Activity,
  ShieldCheck,
  Smile,
  Check,
  Loader2,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { AppUsage, DailyUsage } from '../lib/types';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';
import { AppIcon } from '../components/AppIcon';
import { AppDetailModal } from '../components/AppDetailModal';
import { DailyShareModal } from '../components/DailyShareModal';
import { useDailyGoal } from '../hooks/useDailyGoal';
import { AtAGlance } from '../components/AtAGlance';
import { staggerContainer, fadeUpItem } from '../lib/motionVariants';

const containerVariants = staggerContainer(0.06);
const itemVariants = fadeUpItem(16, 0.25);

const AppRow: React.FC<{ app: AppUsage; onClick: (app: AppUsage) => void }> = ({
  app,
  onClick,
}) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="space-y-1">
      <div
        className={cn(
          "flex items-center justify-between p-3 rounded-3xl transition-all duration-300 cursor-pointer hover:bg-surface-hover",
        )}
        onClick={() => onClick(app)}
      >
        <div className="flex items-center gap-3 min-w-0">
          <AppIcon src={app.iconUrl} name={app.name} />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-text-main truncate">
              {app.name}
            </div>
            <div className="text-xs text-text-muted truncate">
              {app.category}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="text-sm text-text-main font-medium w-20 text-right whitespace-nowrap opacity-80">
            {formatDuration(app.timeSpentMs)}
          </div>
          {app.tabs ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(!expanded);
              }}
              className="p-1 rounded-3xl hover:bg-surface-hover transition-all duration-300 "
            >
              <ChevronDown
                className={cn(
                  "w-4 h-4 text-text-muted transition-transform",
                  expanded && "rotate-180",
                )}
              />
            </button>
          ) : (
            <div className="w-6" />
          )}
        </div>
      </div>
      {expanded && app.tabs && (
        <div className="pl-13 pr-4 py-2 space-y-3 bg-surface border border-border shadow-xs rounded-3xl">
          {[...app.tabs]
            .sort((a, b) => b.timeSpentMs - a.timeSpentMs)
            .map((tab, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <AppIcon src={tab.iconUrl} name={tab.name} size="sm" />
                  <div className="text-sm text-text-main font-medium truncate">
                    {tab.name}
                  </div>
                </div>
                <div className="text-xs text-text-muted font-semibold shrink-0">
                  {formatDuration(tab.timeSpentMs)}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};

export function Dashboard() {
  const { data: history, loading } = useHistoricalData();
  const { appLimits, webLimits } = useAppLimits();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState<AppUsage | null>(null);
  const [dailyGoalMs] = useDailyGoal();

  const todayDate = new Date();
  const defaultEmptyUsage: DailyUsage = {
    date: format(todayDate, 'MMM dd'),
    fullDate: todayDate,
    totalTimeMs: 0,
    apps: []
  };

  const selectedDataMaybe = history.length > 0 ? history[selectedIndex] : defaultEmptyUsage;

  const [feeling, setFeeling] = useState("");
  const [isSavingFeeling, setIsSavingFeeling] = useState(false);
  const [savedFeeling, setSavedFeeling] = useState(false);

  useEffect(() => {
    if (history.length > 0) {
      setSelectedIndex(history.length - 1);
    } else {
      setSelectedIndex(0);
    }
  }, [history]);

  useEffect(() => {
    if (selectedDataMaybe) {
      setFeeling(selectedDataMaybe.feelingLog || "");
      setSavedFeeling(false);
    }
  }, [selectedDataMaybe?.date]);

  if (loading) {
    return (
      <PageTransition className="p-8 flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-google-blue border-t-transparent rounded-full animate-spin" />
      </PageTransition>
    );
  }

  const selectedData = selectedDataMaybe;
  const prevData = selectedIndex > 0 ? history[selectedIndex - 1] : null;

  const todayTotal = selectedData.totalTimeMs;

  const handleSaveFeeling = async () => {
    if (!feeling.trim()) return;
    setIsSavingFeeling(true);
    // The history response only carries `date` (a display label like "Aug
    // 13") and `fullDate` — the server keys documents by a "yyyy-MM-dd"
    // dateKey derived from fullDate, so that's what has to be sent here.
    await saveFeelingLog(format(selectedData.fullDate, 'yyyy-MM-dd'), feeling);
    setIsSavingFeeling(false);
    setSavedFeeling(true);
    setTimeout(() => setSavedFeeling(false), 2000);
  };

  let isUp = false;
  let diffPercent = "0.0";

  if (prevData && prevData.totalTimeMs > 0) {
    const yesterdayTotal = prevData.totalTimeMs;
    const diff = todayTotal - yesterdayTotal;
    diffPercent = Math.abs((diff / yesterdayTotal) * 100).toFixed(1);
    isUp = diff > 0;
  }

  const isToday = history.length === 0 || selectedIndex === history.length - 1;

  if (history.length === 0) {
    return (
      <PageTransition className="p-6 md:p-8 max-w-7xl mx-auto flex items-center justify-center min-h-[80vh]">
        <EmptyState 
          title="Welcome to Clarity"
          description="Data collection has started. Your activity insights will appear here soon."
        />
      </PageTransition>
    );
  }

  return (
    <PageTransition className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-text-main tracking-tight font-display">
              Overview
            </h2>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <button 
              onClick={() => setSelectedIndex(Math.max(0, selectedIndex - 1))}
              disabled={history.length === 0 || selectedIndex === 0}
              className="p-1 hover:bg-surface-hover rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-text-muted" />
            </button>
            <p className="text-text-muted font-semibold text-xs flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-google-blue" />
              {selectedData.fullDate.toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric"
              })}
            </p>
            <button 
              onClick={() => setSelectedIndex(Math.min(history.length - 1, selectedIndex + 1))}
              disabled={history.length === 0 || selectedIndex === history.length - 1}
              className="p-1 hover:bg-surface-hover rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 text-text-muted" />
            </button>
            {history.length > 0 && selectedIndex !== history.length - 1 && (
              <button 
                onClick={() => setSelectedIndex(history.length - 1)}
                className="text-xs font-bold bg-surface hover:bg-surface-hover text-google-blue px-2.5 py-0.5 rounded-lg shadow-xs border border-border cursor-pointer ml-1"
              >
                Today
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {todayTotal > dailyGoalMs ? (
            <div className="flex items-center gap-2 bg-google-red/10 text-google-red border border-google-red/20 px-3 py-1.5 rounded-xl text-xs font-bold shadow-xs">
              <AlertCircle className="w-4 h-4" />
              <span>Goal Exceeded ({Math.round((todayTotal / dailyGoalMs) * 100)}%)</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-google-green/10 text-google-green border border-google-green/20 px-3 py-1.5 rounded-xl text-xs font-bold shadow-xs">
              <AlertCircle className="w-4 h-4" />
              <span>Goal On Track ({todayTotal > 0 ? Math.round((todayTotal / dailyGoalMs) * 100) : 0}%)</span>
            </div>
          )}
          <button 
            onClick={() => setShowShareModal(true)}
            className="flex items-center gap-2 bg-surface hover:bg-surface-hover text-text-main px-4 py-2 rounded-xl text-xs font-bold transition-all border border-border shadow-xs cursor-pointer"
          >
            <Share className="w-4 h-4 text-google-blue" />
            Share Day
          </button>
        </div>
      </header>

      {/* Fresh Installation Empty Telemetry Banner */}
      {selectedData.apps.length === 0 && (
        <div className="bg-surface border border-border rounded-3xl p-6 shadow-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-google-blue/10 border border-google-blue/20 flex items-center justify-center text-google-blue shrink-0">
              <Activity className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-google-blue">Fresh Installation State</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-google-green/10 text-google-green text-[10px] font-bold">
                  <ShieldCheck className="w-3 h-3" /> Tracker Active
                </span>
              </div>
              <h3 className="text-base font-bold text-text-main font-display mt-0.5">No application telemetry recorded for this day</h3>
              <p className="text-xs text-text-muted mt-1 max-w-2xl leading-relaxed">
                Clarity is actively running in background on your PC. As you open desktop applications, live screen time telemetry will automatically stream into your dashboard.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* At A Glance AI Summary Widget */}
      <AtAGlance apps={selectedData.apps} totalTimeMs={selectedData.totalTimeMs} />

      {/* Daily Reflection */}
      <div className="bg-surface border border-border rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex items-center gap-2 text-text-muted shrink-0 sm:w-48">
          <Smile className="w-4 h-4 text-google-yellow" />
          <span className="text-xs font-bold uppercase tracking-wider">How was today?</span>
        </div>
        <input
          type="text"
          value={feeling}
          onChange={(e) => setFeeling(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSaveFeeling()}
          placeholder="Jot down a quick note about today..."
          maxLength={2000}
          className="flex-1 bg-bg border border-border rounded-xl px-3 py-2 text-sm text-text-main placeholder:text-text-muted focus:outline-none focus:border-google-blue transition-colors"
        />
        <button
          onClick={handleSaveFeeling}
          disabled={isSavingFeeling || !feeling.trim()}
          className="flex items-center justify-center gap-2 bg-google-blue hover:bg-google-blue/90 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          {isSavingFeeling ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : savedFeeling ? (
            <Check className="w-4 h-4" />
          ) : null}
          {isSavingFeeling ? 'Saving...' : savedFeeling ? 'Saved' : 'Save'}
        </button>
      </div>

      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div variants={itemVariants} className="bg-linear-to-br from-google-blue to-[#174ea6] text-white rounded-2xl p-5 shadow-xs relative overflow-hidden transition-all duration-200">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl transform translate-x-1/2 -translate-y-1/2" />
          <div className="flex items-center gap-2 mb-2 relative z-10">
            <Monitor className="w-4 h-4 text-white/80" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-white/90">
              Total Screen Time
            </h3>
          </div>
          <div className="text-3xl font-black font-display tracking-tight relative z-10">
            {formatDuration(todayTotal)}
          </div>
          
          <div className="mt-4 relative z-10">
            <div className="flex justify-between items-center text-[11px] font-bold mb-1 opacity-90">
              <span>Goal Progress</span>
              <span>{Math.round((todayTotal / dailyGoalMs) * 100)}%</span>
            </div>
            <div className="h-1.5 w-full bg-white/20 rounded-full overflow-hidden">
              <div 
                className={cn("h-full rounded-full transition-all duration-300", todayTotal > dailyGoalMs ? "bg-google-yellow" : "bg-white")} 
                style={{ width: `${Math.min(100, (todayTotal / dailyGoalMs) * 100)}%` }}
              />
            </div>
          </div>

          {prevData ? (
            <div className="mt-3 text-xs flex items-center gap-1 font-bold relative z-10">
              <span className={isUp ? "text-[#fde293]" : "text-white"}>
                {isUp ? "↑" : "↓"} {diffPercent}%
              </span>
              <span className="opacity-80 font-normal text-[11px]">vs previous day</span>
            </div>
          ) : (
            <div className="mt-3 text-xs opacity-80 font-normal relative z-10">
              No previous day data
            </div>
          )}
        </motion.div>

        <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-5 shadow-xs transition-all duration-200">
          <div className="flex items-center gap-2 text-text-muted mb-2">
            <MousePointer2 className="w-4 h-4 text-google-yellow" />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              App Launches
            </h3>
          </div>
          <div className="text-3xl font-bold font-display text-text-main">
            {selectedData.apps.reduce((acc, app) => acc + app.openCount, 0)}
          </div>
          <div className="mt-3 text-xs text-text-muted font-medium">
            Total sessions {isToday ? "today" : "on this day"}
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-5 shadow-xs transition-all duration-200">
          <div className="flex items-center gap-2 text-text-muted mb-2">
            <AlertCircle className="w-4 h-4 text-google-red" />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              Limits Active
            </h3>
          </div>
          <div className="text-3xl font-bold font-display text-text-main">
            {selectedData.apps.filter(app => (app.limitMs || appLimits[app.id])).length + Object.keys(webLimits).length}
          </div>
          <div className="mt-3 text-xs text-text-muted font-medium">
            Active app & domain limits
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-5 shadow-xs transition-all duration-200">
          <div className="flex items-center gap-2 text-text-muted mb-2">
            <Bell className="w-4 h-4 text-google-blue" />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              Notifications
            </h3>
          </div>
          <div className="text-3xl font-bold font-display text-text-main">
            {selectedData.apps.reduce((acc, app) => acc + (app.notifications || 0), 0)}
          </div>
          <div className="mt-3 text-xs text-text-muted font-medium">
            Total alerts received {isToday ? "today" : `on ${selectedData.date}`}
          </div>
        </motion.div>
      </motion.div>

      <motion.div
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-5 shadow-xs lg:col-span-2 transition-all duration-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-main font-display">
              Screen Time Trends (Last 7 Days)
            </h3>
            <span className="text-xs text-text-muted font-medium">
              Click a bar to view day
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={history}
                margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
              >
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
                  tickFormatter={(val) => `${Math.round(val / 3600000)}h`}
                />
                <Tooltip
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{
                    backgroundColor: "var(--color-surface)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "12px",
                    color: "var(--color-text-main)",
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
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
                  formatter={(value) => [formatDuration(Number(value ?? 0)), "Time"]}
                />
                <Bar
                  dataKey="totalTimeMs"
                  radius={[6, 6, 0, 0]}
                  onClick={(data, index) => setSelectedIndex(index)}
                  style={{ cursor: "pointer" }}
                >
                  {history.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        index === selectedIndex
                          ? "#4285f4"
                          : "var(--color-border-strong)"
                      }
                      className="transition-colors duration-200 hover:opacity-80"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-5 shadow-xs flex flex-col transition-all duration-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-main mb-4 font-display shrink-0">
            Most Used {isToday ? "Today" : `on ${selectedData.date}`}
          </h3>
          <div className="space-y-1 overflow-y-auto flex-1 pr-1 scrollbar-thin max-h-75">
            {[...selectedData.apps]
              .sort((a, b) => b.timeSpentMs - a.timeSpentMs)
              .map((app) => (
                <AppRow key={app.id} app={app} onClick={setSelectedApp} />
              ))}
          </div>
        </motion.div>
      </motion.div>

      {selectedApp && (
        <AppDetailModal
          app={selectedApp}
          history={history}
          onClose={() => setSelectedApp(null)}
        />
      )}
      {showShareModal && (
        <DailyShareModal 
          apps={selectedData.apps} 
          totalTimeMs={selectedData.totalTimeMs} 
          date={selectedData.fullDate} 
          onClose={() => setShowShareModal(false)} 
        />
      )}
    </PageTransition>
  );
}
