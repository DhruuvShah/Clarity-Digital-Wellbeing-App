import { useState, useRef, useEffect } from 'react';
import { PageTransition } from './PageTransition';
import { formatDuration } from '../data';
import { Clock, Plus, Trash2, X, ChevronDown, Globe, Laptop } from 'lucide-react';
import { AppIcon } from './Dashboard';
import { cn } from '../utils';
import { EmptyState } from './EmptyState';

import { useDailyGoal } from "../hooks/useDailyGoal";
import { useAppLimits } from "../hooks/useAppLimits";
import { useHistoricalData } from "../db";
import { motion } from "motion/react";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.25, ease: [0.25, 0.1, 0.25, 1] as const } },
};

function CustomAppDropdown({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { id: string; name: string }[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handler);
      return () => document.removeEventListener("mousedown", handler);
    }
  }, [isOpen]);

  const selectedApp = options.find((o) => o.id === value);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-2 bg-surface border border-border hover:border-border-strong rounded-2xl p-3 text-xs text-text-main font-bold focus:outline-none transition-all duration-300 shadow-sm"
      >
        <span className={cn(!selectedApp && "text-text-muted font-medium")}>
          {selectedApp ? selectedApp.name : "Choose an app..."}
        </span>
        <ChevronDown className="w-4 h-4 text-text-muted" />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-full bg-surface border border-border rounded-2xl shadow-xl py-1 z-50 animate-in fade-in zoom-in-95 duration-200 max-h-48 overflow-y-auto scrollbar-thin">
          {options.map((opt) => (
            <button
              key={opt.id}
              onClick={() => {
                onChange(opt.id);
                setIsOpen(false);
              }}
              className={cn(
                "w-full text-left px-3 py-2 text-xs font-bold transition-all duration-300",
                value === opt.id
                  ? "bg-google-blue/10 text-google-blue"
                  : "text-text-muted hover:text-text-main hover:bg-surface-hover",
              )}
            >
              {opt.name}
            </button>
          ))}
          {options.length === 0 && (
            <div className="px-3 py-2 text-xs text-text-muted font-bold">
              All apps currently have active limits
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function TimersLimits() {
  const { appLimits, webLimits, setAppLimit, setWebLimit } = useAppLimits();
  const { data: history, loading } = useHistoricalData();
  const [activeTab, setActiveTab] = useState<'app' | 'web'>('app');
  const [showAddAppModal, setShowAddAppModal] = useState(false);
  const [showAddWebModal, setShowAddWebModal] = useState(false);
  
  const [dailyGoalMs, setDailyGoalMs] = useDailyGoal();
  
  const [newLimitApp, setNewLimitApp] = useState("");
  const [newLimitHours, setNewLimitHours] = useState("1");
  
  // Web Limit Modal
  const [newWebDomain, setNewWebDomain] = useState("youtube.com");
  const [newWebHours, setNewWebHours] = useState("1");
  const [behavior, setBehavior] = useState<"soft" | "strict">("soft");

  if (loading) {
    return (
      <PageTransition className="p-8 flex items-center justify-center min-h-[80vh]">
        <div className="w-8 h-8 border-4 border-google-blue border-t-transparent rounded-full animate-spin" />
      </PageTransition>
    );
  }

  if (history.length === 0) {
    return (
      <PageTransition className="p-6 md:p-8 max-w-5xl mx-auto flex items-center justify-center min-h-[80vh]">
        <EmptyState 
          title="Welcome to Clarity"
          description="Data collection has started. Your configured limits and timers will appear here soon."
          icon={<Clock className="w-8 h-8 text-google-blue" />}
        />
      </PageTransition>
    );
  }

  const handleAddAppLimit = () => {
    if (!newLimitApp) return;
    setAppLimit(newLimitApp, parseFloat(newLimitHours) * 3600000);
    setShowAddAppModal(false);
    setNewLimitApp("");
    setNewLimitHours("1");
  };

  const handleAddWebLimit = () => {
    if (!newWebDomain.trim()) return;
    setWebLimit(newWebDomain.trim().toLowerCase(), parseFloat(newWebHours) * 3600000);
    setShowAddWebModal(false);
    setNewWebDomain("youtube.com");
    setNewWebHours("1");
  };

  // Real apps the tracker has actually seen, deduped by id — the most
  // recent sighting wins so name/icon stay current (an app could be
  // reinstalled/renamed between tracked days).
  const trackedApps = new Map<string, { id: string; name: string; iconUrl: string }>();
  history.forEach((day) => {
    day.apps.forEach((a) => {
      trackedApps.set(a.id, { id: a.id, name: a.name, iconUrl: a.iconUrl });
    });
  });
  const allTrackedApps = [...trackedApps.values()];

  const availableApps = allTrackedApps.filter((a) => !appLimits[a.id]);
  const todayApps = history[history.length - 1].apps;
  const todayTabs = todayApps.flatMap((a) => a.tabs || []);

  return (
    <PageTransition className="p-6 md:p-8 space-y-6 max-w-4xl mx-auto">
      <header>
        <h2 className="text-2xl font-bold text-text-main tracking-tight font-display">
          Timers & Limits
        </h2>
        <p className="text-text-muted mt-1 text-xs font-medium">
          Set daily screen time allowances for desktop applications and web domains.
        </p>
      </header>

      <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs transition-all duration-200">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-main font-display mb-3">
          Daily Overall Screen Time Goal
        </h3>
        <div className="flex items-center gap-3">
          <input 
            type="number" 
            min="1" 
            step="0.5" 
            value={dailyGoalMs / (3600 * 1000)}
            onChange={(e) => setDailyGoalMs(parseFloat(e.target.value || "0") * 3600 * 1000)}
            className="bg-bg border border-border rounded-xl p-2 text-xs font-bold text-text-main focus:outline-none focus:border-google-blue w-24"
          />
          <span className="text-xs font-semibold text-text-muted">hours per day</span>
        </div>
      </div>

      {/* Tabs Switcher: App Limits vs Web Domain Limits */}
      <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs transition-all duration-200 space-y-5">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveTab('app')}
              className={cn(
                "flex items-center gap-2 pb-2 text-xs font-bold uppercase tracking-wider transition-all relative cursor-pointer",
                activeTab === 'app' ? "text-google-blue" : "text-text-muted hover:text-text-main"
              )}
            >
              <Laptop className="w-4 h-4" />
              Desktop App Limits ({Object.keys(appLimits).length})
              {activeTab === 'app' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-google-blue rounded-full" />}
            </button>
            <button
              onClick={() => setActiveTab('web')}
              className={cn(
                "flex items-center gap-2 pb-2 text-xs font-bold uppercase tracking-wider transition-all relative cursor-pointer",
                activeTab === 'web' ? "text-google-blue" : "text-text-muted hover:text-text-main"
              )}
            >
              <Globe className="w-4 h-4" />
              Web Domain Limits ({Object.keys(webLimits).length})
              {activeTab === 'web' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-google-blue rounded-full" />}
            </button>
          </div>

          {activeTab === 'app' ? (
            <button
              onClick={() => setShowAddAppModal(true)}
              className="flex items-center gap-1.5 text-xs font-bold bg-google-blue hover:bg-[#1a73e8] text-white px-3.5 py-1.5 rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add App Limit
            </button>
          ) : (
            <button
              onClick={() => setShowAddWebModal(true)}
              className="flex items-center gap-1.5 text-xs font-bold bg-google-blue hover:bg-[#1a73e8] text-white px-3.5 py-1.5 rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Web Domain Limit
            </button>
          )}
        </div>

        {activeTab === 'app' ? (
          <div className="space-y-4">
            {Object.keys(appLimits).length === 0 ? (
              <div className="p-8 text-center bg-bg rounded-2xl border border-border text-text-muted text-xs font-medium">
                No desktop app limits set. Click "Add App Limit" to configure daily limits.
              </div>
            ) : (
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="space-y-3"
              >
                {allTrackedApps
                  .filter((a) => appLimits[a.id])
                  .map((app) => {
                    const limit = appLimits[app.id];
                    const spent = todayApps.find((a) => a.id === app.id)?.timeSpentMs ?? 0;
                    const percent = Math.min(100, (spent / limit) * 100);
                    const isNearing = percent > 80;

                    return (
                      <motion.div
                        key={app.id}
                        variants={itemVariants}
                        className="p-4 rounded-2xl bg-bg border border-border overflow-hidden"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <AppIcon src={app.iconUrl} name={app.name} />
                            <div>
                              <div className="text-sm font-bold text-text-main">
                                {app.name}
                              </div>
                              <div className="text-xs text-text-muted">
                                {formatDuration(limit)} daily limit
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <div className="text-sm font-bold text-text-main opacity-80">
                                {formatDuration(spent)} used
                              </div>
                              <div className="text-xs text-text-muted">
                                {formatDuration(Math.max(0, limit - spent))}{" "}
                                remaining
                              </div>
                            </div>
                            <button
                              onClick={() => setAppLimit(app.id, undefined)}
                              className="p-2 text-text-muted hover:text-google-red hover:bg-surface rounded-xl transition-all duration-300 cursor-pointer"
                              title="Delete limit"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="w-full bg-surface h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${isNearing ? "bg-google-red" : "bg-google-blue"}`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </motion.div>
                    );
                  })}
              </motion.div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {Object.keys(webLimits).length === 0 ? (
              <div className="p-8 text-center bg-bg rounded-2xl border border-border text-text-muted text-xs font-medium">
                No web domain limits set. Click "Add Web Domain Limit" to constrain specific websites.
              </div>
            ) : (
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="space-y-3"
              >
                {Object.entries(webLimits).map(([domain, limitMs]) => {
                  const spentMs = todayTabs.find((t) => t.url === domain)?.timeSpentMs ?? 0;
                  const percent = Math.min(100, (spentMs / limitMs) * 100);
                  const isNearing = percent > 80;

                  return (
                    <motion.div
                      key={domain}
                      variants={itemVariants}
                      className="p-4 rounded-2xl bg-bg border border-border overflow-hidden"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center overflow-hidden shrink-0">
                            <img
                              src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`}
                              alt={domain}
                              className="w-6 h-6 object-contain"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-text-main">
                              {domain}
                            </div>
                            <div className="text-xs text-text-muted">
                              {formatDuration(limitMs)} daily web limit
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <div className="text-sm font-bold text-text-main opacity-80">
                              {formatDuration(spentMs)} used
                            </div>
                            <div className="text-xs text-text-muted">
                              {formatDuration(Math.max(0, limitMs - spentMs))} remaining
                            </div>
                          </div>
                          <button
                            onClick={() => setWebLimit(domain, undefined)}
                            className="p-2 text-text-muted hover:text-google-red hover:bg-surface rounded-xl transition-all duration-300 cursor-pointer"
                            title="Delete domain limit"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="w-full bg-surface h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${isNearing ? "bg-google-red" : "bg-google-blue"}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </div>
        )}
      </div>

      <div className="bg-surface border border-border rounded-2xl p-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-main font-display mb-1">
          Notification Behavior
        </h3>
        <p className="text-xs text-text-muted mb-4">
          Configure notification behavior when limits are reached.
        </p>

        <div className="space-y-3">
          <label className="flex items-center gap-3 p-3.5 rounded-xl border border-border hover:bg-surface-hover cursor-pointer transition-all">
            <input
              type="radio"
              name="behavior"
              className="text-google-blue bg-surface border-border"
              checked={behavior === "soft"}
              onChange={() => setBehavior("soft")}
            />
            <div>
              <div className="text-xs font-bold text-text-main">Soft Prompt</div>
              <div className="text-[11px] text-text-muted">Show a native notification asking to continue or close.</div>
            </div>
          </label>
          <label className="flex items-center gap-3 p-3.5 rounded-xl border border-border hover:bg-surface-hover cursor-pointer transition-all">
            <input
              type="radio"
              name="behavior"
              className="text-google-blue bg-surface border-border"
              checked={behavior === "strict"}
              onChange={() => setBehavior("strict")}
            />
            <div>
              <div className="text-xs font-bold text-text-main">Strict Block</div>
              <div className="text-[11px] text-text-muted">Minimize the window aggressively until tomorrow.</div>
            </div>
          </label>
        </div>
      </div>

      {/* Modal: Add Desktop App Limit */}
      {showAddAppModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-surface border border-border rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-text-main font-display">Add Desktop App Limit</h3>
              <button onClick={() => setShowAddAppModal(false)} className="p-1 hover:bg-surface-hover rounded-xl text-text-muted">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-text-muted uppercase mb-1">Select App</label>
                <CustomAppDropdown value={newLimitApp} onChange={setNewLimitApp} options={availableApps.map((a) => ({ id: a.id, name: a.name }))} />
              </div>
              <div>
                <label className="block text-xs font-bold text-text-muted uppercase mb-1">Daily Limit (Hours)</label>
                <input
                  type="number"
                  min="0.5"
                  max="12"
                  step="0.5"
                  value={newLimitHours}
                  onChange={(e) => setNewLimitHours(e.target.value)}
                  className="w-full bg-bg border border-border rounded-xl p-2.5 text-xs font-bold text-text-main focus:outline-none focus:border-google-blue"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={() => setShowAddAppModal(false)} className="px-4 py-2 rounded-xl text-xs font-bold border border-border text-text-muted hover:bg-surface-hover">
                Cancel
              </button>
              <button onClick={handleAddAppLimit} disabled={!newLimitApp} className="px-4 py-2 rounded-xl text-xs font-bold bg-google-blue hover:bg-[#1a73e8] text-white disabled:opacity-40">
                Save Limit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Web Domain Limit */}
      {showAddWebModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-surface border border-border rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-text-main font-display">Add Web Domain Limit</h3>
              <button onClick={() => setShowAddWebModal(false)} className="p-1 hover:bg-surface-hover rounded-xl text-text-muted">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-text-muted uppercase mb-1">Website Domain URL</label>
                <input
                  type="text"
                  placeholder="e.g. youtube.com or netflix.com"
                  value={newWebDomain}
                  onChange={(e) => setNewWebDomain(e.target.value)}
                  className="w-full bg-bg border border-border rounded-xl p-2.5 text-xs font-bold text-text-main focus:outline-none focus:border-google-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-text-muted uppercase mb-1">Daily Limit (Hours)</label>
                <input
                  type="number"
                  min="0.5"
                  max="12"
                  step="0.5"
                  value={newWebHours}
                  onChange={(e) => setNewWebHours(e.target.value)}
                  className="w-full bg-bg border border-border rounded-xl p-2.5 text-xs font-bold text-text-main focus:outline-none focus:border-google-blue"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={() => setShowAddWebModal(false)} className="px-4 py-2 rounded-xl text-xs font-bold border border-border text-text-muted hover:bg-surface-hover">
                Cancel
              </button>
              <button onClick={handleAddWebLimit} disabled={!newWebDomain.trim()} className="px-4 py-2 rounded-xl text-xs font-bold bg-google-blue hover:bg-[#1a73e8] text-white disabled:opacity-40">
                Save Web Limit
              </button>
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
