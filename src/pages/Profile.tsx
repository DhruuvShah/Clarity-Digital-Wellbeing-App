import { useState } from 'react';
import { PageTransition } from '../components/PageTransition';
import { motion, AnimatePresence } from 'motion/react';
import {
  Zap,
  Flame,
  Award,
  Share2,
  Sparkles,
  Target,
  Clock,
  Code,
  AlertTriangle,
  Lock,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { useDailyGoal } from '../hooks/useDailyGoal';
import { useAppLimits } from '../hooks/useAppLimits';
import { useHistoricalData, resetAllData } from '../lib/db';
import { formatDuration } from '../lib/data';
import { cn } from '../lib/utils';
import { AppIcon } from '../components/AppIcon';
import { staggerContainer, fadeUpItem } from '../lib/motionVariants';

const containerVariants = staggerContainer(0.08);
const itemVariants = fadeUpItem(16, 0.3);

const baseAchievements = [
  {
    id: 'streak_14',
    title: '14-Day Streak',
    desc: 'Recorded desktop telemetry for 14 consecutive days',
    icon: Flame,
    color: 'text-google-yellow',
    bgColor: 'bg-google-yellow/10',
  },
  {
    id: 'deep_work_master',
    title: 'Deep Work Titan',
    desc: 'Logged 8+ hours of screen time in a single day',
    icon: Zap,
    color: 'text-google-blue',
    bgColor: 'bg-google-blue/10',
  },
  {
    id: 'quota_master',
    title: 'Quota Sovereign',
    desc: 'Finished a full week under your daily screen time goal',
    icon: Award,
    color: 'text-google-red',
    bgColor: 'bg-google-red/10',
  },
  {
    id: 'app_explorer',
    title: 'App Explorer',
    desc: 'Tracked activity across 10+ distinct desktop and web apps',
    icon: Sparkles,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
  },
];

import { ShareProfileModal } from '../components/ShareProfileModal';
import { useAuth } from '../contexts/AuthContext';

export function Profile() {
  const { data } = useHistoricalData();
  const history = data.filter(d=>d.totalTimeMs > 0);
  const [dailyGoalMs] = useDailyGoal();
  const { appLimits } = useAppLimits();
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'stats' | 'badges' | 'alerts'>('stats');
  const [isResetting, setIsResetting] = useState(false);

  const { user, logout } = useAuth();

  const handleResetData = async () => {
    if (
      !window.confirm(
        'This permanently deletes ALL of your tracked usage data (screen time, app history, web activity) and clears your saved limits and daily goal. This cannot be undone. Continue?'
      )
    ) {
      return;
    }
    setIsResetting(true);
    try {
      await resetAllData(user!.id);
      window.location.reload();
    } catch (err) {
      console.error('Failed to reset data', err);
      window.alert('Failed to reset data. Please check your connection and try again.');
      setIsResetting(false);
    }
  };

  const isFreshInstall = history.length === 0 || history.every((h) => h.apps.length === 0);
  const displayName = user?.name || 'Dayarc User';
  const displayProfession = user?.profession || 'Not specified';
  const avatarInitials = displayName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'CU';
  const todayData = data.at(-1);
  const todayTotalMs = todayData ? todayData.totalTimeMs : 0;
  const isGoalPassed = todayTotalMs > dailyGoalMs;
  const goalPercent = todayTotalMs > 0 ? Math.round((todayTotalMs / dailyGoalMs) * 100) : 0;
  let currentStreak = 0;
  const expected = new Date()
  if (!todayTotalMs) expected.setDate(expected.getDate()-1)
  for (const d of [...history].reverse()) {
    if (d.fullDate.toDateString() !== expected.toDateString()) break
    currentStreak++
    expected.setDate(expected.getDate()-1)
  }

  const totalScreenTimeMs = history.reduce((sum, d) => sum + d.totalTimeMs, 0);
  const avgDailyMs = history.length > 0 ? totalScreenTimeMs / history.length : 0;
  const uniqueAppCount = new Set(history.flatMap((d) => d.apps.filter(a=>a.timeSpentMs>0).map((a) => a.id))).size;
  const daysUnderGoal = history.filter((d) => d.totalTimeMs <= dailyGoalMs).length;
  const winRatePercent = history.length > 0 ? Math.round((daysUnderGoal / history.length) * 100) : 0;

  const appTotals = new Map<string, { name: string; ms: number }>();
  history.forEach((d) => {
    d.apps.forEach((a) => {
      const existing = appTotals.get(a.id);
      appTotals.set(a.id, { name: a.name, ms: (existing?.ms || 0) + a.timeSpentMs });
    });
  });
  const topApp = [...appTotals.values()].sort((a, b) => b.ms - a.ms)[0] || null;
  const topAppPercent = topApp && totalScreenTimeMs > 0 ? Math.round((topApp.ms / totalScreenTimeMs) * 100) : 0;

  const activeAchievements = baseAchievements.map((ach) => {
    let unlocked = false;
    let progress = '';

    if (isFreshInstall) {
      return { ...ach, unlocked: false, progress: 'Locked (No Telemetry)' };
    }

    switch (ach.id) {
      case 'streak_14':
        unlocked = currentStreak >= 14;
        progress = `${Math.min(currentStreak, 14)}/14 days`;
        break;
      case 'deep_work_master':
        unlocked = history.some(d => d.totalTimeMs >= 8 * 3600 * 1000);
        progress = unlocked ? 'Unlocked' : '0/1 days';
        break;
      case 'quota_master': {
        const last7 = history.slice(-7);
        unlocked = last7.length === 7 && last7.every((d) => d.totalTimeMs <= dailyGoalMs);
        const underGoalInLast7 = last7.filter((d) => d.totalTimeMs <= dailyGoalMs).length;
        progress = `${underGoalInLast7}/7 days`;
        break;
      }
      case 'app_explorer':
        unlocked = uniqueAppCount >= 10;
        progress = `${Math.min(uniqueAppCount, 10)}/10 apps`;
        break;
      default:
        unlocked = false;
        progress = 'Locked';
    }

    return { ...ach, unlocked, progress };
  });

  // Active limit alerts — limits the user sets in Timers & Limits live in
  // localStorage (appLimits), not on the DB app record, so alerts must be
  // computed against that same source rather than the (always-empty)
  // app.limitMs field on tracked usage documents.
  const appLimitAlerts = (todayData?.apps || [])
    .filter((app) => appLimits[app.id] && app.timeSpentMs > appLimits[app.id] * 0.8)
    .map((app) => ({
      app: app.name,
      spent: app.timeSpentMs,
      limit: appLimits[app.id],
      isExceeded: app.timeSpentMs >= appLimits[app.id],
    }));

  return (
    <PageTransition className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      {showShareModal && (
        <ShareProfileModal
          onClose={() => setShowShareModal(false)}
          goalPercent={goalPercent}
          todayTotalMs={todayTotalMs}
          displayName={displayName}
          displayProfession={displayProfession}
          isFreshInstall={isFreshInstall}
          currentStreak={currentStreak}
          totalScreenTimeMs={totalScreenTimeMs}
          winRatePercent={winRatePercent}
          uniqueAppCount={uniqueAppCount}
          topApp={topApp}
          topAppPercent={topAppPercent}
          activeAchievements={activeAchievements}
        />
      )}
      {(isGoalPassed || appLimitAlerts.length > 0) && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            'p-4 rounded-2xl border shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3',
            isGoalPassed
              ? 'bg-google-red/10 border-google-red/30 text-google-red'
              : 'bg-google-yellow/10 border-google-yellow/30 text-google-yellow'
          )}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-surface/50 border border-current shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold font-display">
                {isGoalPassed
                  ? `Daily Screen Goal Passed (${goalPercent}%)`
                  : `${appLimitAlerts.length} App Limits Nearing Quota`}
              </h4>
              <p className="text-xs opacity-90 font-medium mt-0.5">
                {isGoalPassed
                  ? `You have used ${formatDuration(todayTotalMs)} out of your ${formatDuration(dailyGoalMs)} daily target.`
                  : `${appLimitAlerts.map((a) => `${a.app} (${Math.round((a.spent / a.limit) * 100)}%)`).join(', ')}`}
              </p>
            </div>
          </div>
          <button
            onClick={() => setSelectedTab('alerts')}
            className="text-xs font-bold px-3 py-1.5 rounded-xl bg-surface border border-current hover:opacity-80 transition-opacity cursor-pointer whitespace-nowrap"
          >
            View Alert Details
          </button>
        </motion.div>
      )}

      {/* Profile Hero Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] as const }}
        className="bg-surface border border-border rounded-3xl p-6 md:p-8 shadow-xs relative overflow-hidden"
      >
        {/* Background glow accents */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-google-blue/10 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-google-green/10 rounded-full blur-3xl transform -translate-x-1/3 translate-y-1/3 pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          {/* Avatar & Identity */}
          <div className="flex items-center gap-5">
            <div className="relative">
              <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-linear-to-br from-[#1a73e8] via-[#a8c7fa] to-[#c58af9] p-0.5 shadow-lg flex items-center justify-center">
                <div className="w-full h-full bg-surface rounded-[14px] flex items-center justify-center overflow-hidden backdrop-blur-md">
                  <span className="text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-linear-to-br from-[#1a73e8] to-[#c58af9] font-display">{avatarInitials}</span>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-black text-text-main font-display tracking-tight">
                  {displayName}
                </h1>
                {!isFreshInstall && (
                  <span className="bg-google-yellow/10 text-google-yellow border border-google-yellow/20 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <Flame className="w-3 h-3 fill-google-yellow" /> {currentStreak}-Day Streak
                  </span>
                )}
              </div>
              <p className="text-xs text-text-muted font-mono mt-0.5">{displayProfession}</p>
            </div>
          </div>

          {/* Quick Action Controls */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setShowShareModal(true)}
              className="flex items-center gap-2 bg-google-blue text-white hover:bg-google-blue/90 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-white" />
              Share Profile
            </button>
            <button
              onClick={handleResetData}
              disabled={isResetting}
              className="flex items-center gap-2 bg-surface-hover text-text-main hover:bg-border-strong border border-border px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              title="Permanently delete all tracked usage data"
            >
              <RotateCcw className={cn('w-4 h-4', isResetting && 'animate-spin')} />
              {isResetting ? 'Resetting...' : 'Reset Data'}
            </button>
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to log out?')) {
                  logout();
                }
              }}
              className="flex items-center gap-2 bg-google-red/10 text-google-red hover:bg-google-red/20 border border-google-red/20 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-xs cursor-pointer"
              title="Log out of your Dayarc account"
            >
              <Trash2 className="w-4 h-4 text-google-red" />
              Log Out
            </button>
          </div>
        </div>

        {/* Real Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-border">
          <div className="bg-bg/60 border border-border rounded-2xl p-4 text-center">
            <div className="text-2xl md:text-3xl font-black font-display text-google-yellow flex items-center justify-center gap-1">
              <Flame className="w-6 h-6 fill-google-yellow" /> {currentStreak}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mt-1">Day Streak</div>
          </div>
          <div className="bg-bg/60 border border-border rounded-2xl p-4 text-center">
            <div className="text-2xl md:text-3xl font-black font-display text-google-blue">{formatDuration(totalScreenTimeMs)}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mt-1">Total Screen Time</div>
          </div>
          <div className="bg-bg/60 border border-border rounded-2xl p-4 text-center">
            <div className="text-2xl md:text-3xl font-black font-display text-google-green">{winRatePercent}%</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mt-1">Days Under Goal</div>
          </div>
          <div className="bg-bg/60 border border-border rounded-2xl p-4 text-center">
            <div className="text-2xl md:text-3xl font-black font-display text-purple-400">{uniqueAppCount}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mt-1">Apps Tracked</div>
          </div>
        </div>
      </motion.div>

      {/* Profile Navigation Tabs */}
      <div className="flex border-b border-border gap-6">
        <button
          onClick={() => setSelectedTab('stats')}
          className={cn(
            'pb-3 text-xs font-bold uppercase tracking-wider transition-all relative cursor-pointer',
            selectedTab === 'stats' ? 'text-google-blue' : 'text-text-muted hover:text-text-main'
          )}
        >
          Productivity Wrapped
          {selectedTab === 'stats' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-google-blue rounded-full" />}
        </button>

        <button
          onClick={() => setSelectedTab('badges')}
          className={cn(
            'pb-3 text-xs font-bold uppercase tracking-wider transition-all relative cursor-pointer',
            selectedTab === 'badges' ? 'text-google-blue' : 'text-text-muted hover:text-text-main'
          )}
        >
          Badges & Trophies ({activeAchievements.filter((a) => a.unlocked).length}/{baseAchievements.length})
          {selectedTab === 'badges' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-google-blue rounded-full" />}
        </button>

        <button
          onClick={() => setSelectedTab('alerts')}
          className={cn(
            'pb-3 text-xs font-bold uppercase tracking-wider transition-all relative cursor-pointer flex items-center gap-1.5',
            selectedTab === 'alerts' ? 'text-google-blue' : 'text-text-muted hover:text-text-main'
          )}
        >
          Alerts & Quotas
          {appLimitAlerts.length > 0 && (
            <span className="w-2 h-2 rounded-full bg-google-red" />
          )}
          {selectedTab === 'alerts' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-google-blue rounded-full" />}
        </button>
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {selectedTab === 'stats' && (
          <motion.div
            key="stats"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-5"
          >
            {isFreshInstall ? (
              <div className="md:col-span-3 bg-surface border border-border rounded-3xl p-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-google-blue/10 border border-google-blue/20 flex items-center justify-center text-google-blue mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-text-main font-display">No application telemetry recorded yet</h3>
                <p className="text-xs text-text-muted max-w-md mx-auto leading-relaxed">
                  Start using applications on your desktop PC to automatically record telemetry and unlock achievements here.
                </p>
              </div>
            ) : (
              <>
                {/* Top Workspace Tool */}
                <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-google-blue">MOST USED</span>
                      <Code className="w-5 h-5 text-google-blue" />
                    </div>
                    <h3 className="text-2xl font-bold font-display text-text-main">{topApp ? topApp.name : '—'}</h3>
                    <p className="text-xs text-text-muted mt-1 font-medium">
                      {topApp ? `${formatDuration(topApp.ms)} total time (${topAppPercent}% share)` : 'No usage recorded yet'}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs font-bold text-text-muted">
                    <span>Rank</span>
                    <span className="text-google-blue">#1 by screen time</span>
                  </div>
                </motion.div>

                {/* Average Daily Screen Time */}
                <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-google-green">DAILY AVERAGE</span>
                      <Clock className="w-5 h-5 text-google-green" />
                    </div>
                    <h3 className="text-2xl font-bold font-display text-text-main">{formatDuration(avgDailyMs)}</h3>
                    <p className="text-xs text-text-muted mt-1 font-medium">Average screen time per tracked day</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs font-bold text-text-muted">
                    <span>Days Tracked</span>
                    <span className="text-google-green">{currentStreak}</span>
                  </div>
                </motion.div>

                {/* Apps Explored */}
                <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-google-yellow">VARIETY</span>
                      <Sparkles className="w-5 h-5 text-google-yellow" />
                    </div>
                    <h3 className="text-2xl font-bold font-display text-text-main">{uniqueAppCount} Apps</h3>
                    <p className="text-xs text-text-muted mt-1 font-medium">Distinct desktop &amp; web apps tracked</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs font-bold text-text-muted">
                    <span>Days Under Goal</span>
                    <span className="text-google-yellow font-bold">{winRatePercent}%</span>
                  </div>
                </motion.div>
              </>
            )}
          </motion.div>
        )}

        {selectedTab === 'badges' && (
          <motion.div
            key="badges"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5"
          >
            {activeAchievements.map((badge) => (
              <motion.div
                key={badge.id}
                variants={itemVariants}
                className={cn(
                  'border rounded-2xl p-5 transition-all shadow-xs flex flex-col justify-between relative overflow-hidden',
                  badge.unlocked
                    ? 'bg-surface border-border'
                    : 'bg-bg/40 border-border/50 opacity-60 grayscale'
                )}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className={cn('p-3 rounded-2xl shrink-0', badge.bgColor)}>
                      <badge.icon className={cn('w-6 h-6', badge.color)} />
                    </div>
                    <span
                      className={cn(
                        'text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border',
                        badge.unlocked
                          ? 'bg-google-green/10 border-google-green/20 text-google-green'
                          : 'bg-surface border-border text-text-muted'
                      )}
                    >
                      {badge.unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-text-main font-display">{badge.title}</h4>
                  <p className="text-xs text-text-muted mt-1 leading-relaxed font-medium">{badge.desc}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs font-bold">
                  <span className="text-text-muted font-mono">Progress</span>
                  <span className={badge.unlocked ? 'text-google-blue' : 'text-text-muted'}>{badge.progress}</span>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}

        {selectedTab === 'alerts' && (
          <motion.div
            key="alerts"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Daily Screen Time Alert Card */}
            <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={cn('p-2.5 rounded-xl', isGoalPassed ? 'bg-google-red/10 text-google-red' : 'bg-google-green/10 text-google-green')}>
                    <Target className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-text-main font-display">Daily Screen Goal Status</h3>
                    <p className="text-xs text-text-muted font-medium">Target: {formatDuration(dailyGoalMs)} per day</p>
                  </div>
                </div>
                <span
                  className={cn(
                    'text-xs font-bold px-3 py-1 rounded-full border uppercase tracking-wider',
                    isGoalPassed
                      ? 'bg-google-red/10 border-google-red/20 text-google-red'
                      : 'bg-google-green/10 border-google-green/20 text-google-green'
                  )}
                >
                  {isGoalPassed ? 'Goal Exceeded' : 'On Track'}
                </span>
              </div>

              <div className="w-full bg-bg h-3 rounded-full overflow-hidden border border-border">
                <div
                  className={cn('h-full rounded-full transition-all duration-300', isGoalPassed ? 'bg-google-red' : 'bg-google-blue')}
                  style={{ width: `${Math.min(100, goalPercent)}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-xs font-bold mt-2 text-text-muted">
                <span>{formatDuration(todayTotalMs)} used today</span>
                <span>{goalPercent}% of daily limit</span>
              </div>
            </motion.div>

            {/* App Limit Status List */}
            <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-text-main font-display">App Limit Alert Matrix</h3>

              {(todayData?.apps || []).filter((a) => appLimits[a.id]).map((app) => {
                const limit = appLimits[app.id];
                const pct = Math.round((app.timeSpentMs / limit) * 100);
                const isOver = app.timeSpentMs >= limit;

                return (
                  <div key={app.id} className="p-4 bg-bg rounded-xl border border-border flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <AppIcon src={app.iconUrl} name={app.name} size="sm" />
                      <div>
                        <div className="text-sm font-bold text-text-main">{app.name}</div>
                        <div className="text-xs text-text-muted">{formatDuration(app.timeSpentMs)} / {formatDuration(limit)} limit</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-32 h-2 bg-surface rounded-full overflow-hidden border border-border hidden sm:block">
                        <div
                          className={cn('h-full rounded-full', isOver ? 'bg-google-red' : pct > 80 ? 'bg-google-yellow' : 'bg-google-green')}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                      <span
                        className={cn(
                          'text-xs font-bold px-2.5 py-1 rounded-lg border',
                          isOver
                            ? 'bg-google-red/10 border-google-red/20 text-google-red'
                            : pct > 80
                            ? 'bg-google-yellow/10 border-google-yellow/20 text-google-yellow'
                            : 'bg-google-green/10 border-google-green/20 text-google-green'
                        )}
                      >
                        {pct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
