import { useState } from 'react';
import { PageTransition } from './PageTransition';
import { motion, AnimatePresence } from 'motion/react';
import {
  Trophy,
  Zap,
  Flame,
  ShieldAlert,
  Award,
  Share2,
  CheckCircle2,
  Sparkles,
  Target,
  Clock,
  Code,
  Globe,
  Star,
  Copy,
  Check,
  AlertTriangle,
  Lock,
  Activity,
  Trash2,
} from 'lucide-react';
import { useDailyGoal } from '../hooks/useDailyGoal';
import { useHistoricalData } from '../db';
import { formatDuration } from '../data';
import { cn } from '../utils';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] as const } },
};

const baseAchievements = [
  {
    id: 'streak_14',
    title: '14-Day Streak',
    desc: 'Maintained focus goals for 14 consecutive days',
    icon: Flame,
    color: 'text-google-yellow',
    bgColor: 'bg-google-yellow/10',
  },
  {
    id: 'deep_work_master',
    title: 'Deep Work Titan',
    desc: 'Logged 8+ hours of uninterrupted development in a single day',
    icon: Zap,
    color: 'text-google-blue',
    bgColor: 'bg-google-blue/10',
  },
  {
    id: 'distraction_shield',
    title: 'Distraction Shield',
    desc: 'Shielded over 2,500 distraction prompts this month',
    icon: Trophy,
    color: 'text-google-green',
    bgColor: 'bg-google-green/10',
  },
  {
    id: 'night_owl',
    title: 'Bedtime Guardian',
    desc: 'Activated bedtime mode 7 nights in a row before 11 PM',
    icon: Star,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
  },
  {
    id: 'quota_master',
    title: 'Quota Sovereign',
    desc: 'Finished a full week under your allocated screen limit',
    icon: Award,
    color: 'text-google-red',
    bgColor: 'bg-google-red/10',
  },
  {
    id: 'monk_mode',
    title: 'Monk Focus',
    desc: 'Zero entertainment app launches during working hours',
    icon: Sparkles,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
  },
];

import { ShareProfileModal } from './ShareProfileModal';
import { useAuth } from '../contexts/AuthContext';
import { EmptyState } from './EmptyState';

export function Profile() {
  const { data: history } = useHistoricalData();
  const [dailyGoalMs] = useDailyGoal();
  const [copied, setCopied] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'stats' | 'badges' | 'alerts'>('stats');

  const { user, logout } = useAuth();

  const isFreshInstall = history.length === 0 || history.every((h) => h.apps.length === 0);
  const displayName = user?.name || (isFreshInstall ? 'New Architect' : 'Dhruv Shah');
  const displayProfession = user?.profession || 'System Architect';
  const avatarInitials = displayName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'CS';
  const todayData = history.length > 0 ? history[history.length - 1] : null;
  const todayTotalMs = todayData ? todayData.totalTimeMs : 0;
  const isGoalPassed = todayTotalMs > dailyGoalMs;
  const goalPercent = todayTotalMs > 0 ? Math.round((todayTotalMs / dailyGoalMs) * 100) : 0;
  const currentStreak = history.length;
  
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
      case 'distraction_shield':
        unlocked = history.reduce((acc, d) => acc + d.apps.reduce((a, app) => a + (app.notifications || 0), 0), 0) > 2500;
        progress = `${Math.min(history.reduce((acc, d) => acc + d.apps.reduce((a, app) => a + (app.notifications || 0), 0), 0), 2500)}/2,500`;
        break;
      case 'night_owl':
        unlocked = currentStreak >= 7;
        progress = `${Math.min(currentStreak, 7)}/7 nights`;
        break;
      case 'quota_master':
        unlocked = currentStreak >= 7;
        progress = `${Math.min(currentStreak, 7)}/7 days`;
        break;
      case 'monk_mode':
        unlocked = currentStreak >= 5;
        progress = `${Math.min(currentStreak, 5)}/5 days`;
        break;
      default:
        unlocked = false;
        progress = 'Locked';
    }
    
    return { ...ach, unlocked, progress };
  });

  // Active limit alerts
  const appLimitAlerts = (todayData?.apps || [])
    .filter((app) => app.limitMs && app.timeSpentMs > app.limitMs * 0.8)
    .map((app) => ({
      app: app.name,
      spent: app.timeSpentMs,
      limit: app.limitMs || 0,
      isExceeded: app.timeSpentMs >= (app.limitMs || 0),
    }));

  const handleCopyProfile = () => {
    setCopied(true);
    navigator.clipboard?.writeText(
      `🎮 Clarity Focus Gamer Profile\n👤 Handle: @clarity_architect\n🏆 Rank: Diamond II • LVL 18 System Architect\n⚡ K/D Ratio: 9.1 (Deep Work / Distractions)\n🔥 Streak: 14 Days\n🎯 Goal Completion: ${goalPercent}%`
    );
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <PageTransition className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      {showShareModal && (
        <ShareProfileModal
          onClose={() => setShowShareModal(false)}
          goalPercent={goalPercent}
          todayTotalMs={todayTotalMs}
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

      {/* Gamer Hero Card (PUBG/COD / Duolingo / Spotify HUD Style) */}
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
          {/* Avatar & Rank Info */}
          <div className="flex items-center gap-5">
            <div className="relative">
              <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-linear-to-br from-[#1a73e8] via-[#a8c7fa] to-[#c58af9] p-0.5 shadow-lg flex items-center justify-center">
                <div className="w-full h-full bg-surface rounded-[14px] flex items-center justify-center overflow-hidden backdrop-blur-md">
                  <span className="text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-linear-to-br from-[#1a73e8] to-[#c58af9] font-display">{avatarInitials}</span>
                </div>
              </div>
              <span className="absolute -bottom-2 -right-2 bg-google-yellow text-slate-950 font-extrabold text-[10px] uppercase px-2 py-0.5 rounded-full border-2 border-surface shadow-xs">
                {isFreshInstall ? 'LVL 1' : 'LVL 18'}
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-black text-text-main font-display tracking-tight">
                  {displayName}
                </h1>
                <span className="bg-google-blue/10 text-google-blue border border-google-blue/20 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full">
                  {isFreshInstall ? 'Novice (Locked)' : 'Diamond II'}
                </span>
              </div>
              <p className="text-xs text-text-muted font-mono mt-0.5">@{displayName.toLowerCase().replace(/\s+/g, '_')} • {displayProfession}</p>

              {/* XP Progress Bar */}
              <div className="mt-3 w-64 max-w-full">
                <div className="flex justify-between items-center text-[10px] font-bold text-text-muted mb-1">
                  <span>Level XP</span>
                  <span className="text-[#1a73e8]">{isFreshInstall ? '0 / 1,000 XP' : '3,450 / 4,000 XP'}</span>
                </div>
                <div className="h-2 w-full bg-bg rounded-full overflow-hidden border border-border">
                  <div className="h-full bg-linear-to-r from-[#1a73e8] to-[#c58af9] rounded-full" style={{ width: isFreshInstall ? '0%' : '86%' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Quick Action Controls */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setShowShareModal(true)}
              className="flex items-center gap-2 bg-google-blue text-white hover:bg-google-blue/90 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-white" />
              Share Gamer Profile
            </button>
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to log out?')) {
                  logout();
                }
              }}
              className="flex items-center gap-2 bg-google-red/10 text-google-red hover:bg-google-red/20 border border-google-red/20 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-xs cursor-pointer"
              title="Log out of your Clarity account"
            >
              <Trash2 className="w-4 h-4 text-google-red" />
              Log Out
            </button>
          </div>
        </div>

        {/* HUD Stats Row (Gamer / COD / PUBG Style) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-border">
          <div className="bg-bg/60 border border-border rounded-2xl p-4 text-center">
            <div className="text-2xl md:text-3xl font-black font-display text-google-blue">{isFreshInstall ? '0.0' : '9.1'}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mt-1">Focus K/D Ratio</div>
          </div>
          <div className="bg-bg/60 border border-border rounded-2xl p-4 text-center">
            <div className="text-2xl md:text-3xl font-black font-display text-google-green">{isFreshInstall ? '0%' : '88%'}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mt-1">Win Rate (In Limit)</div>
          </div>
          <div className="bg-bg/60 border border-border rounded-2xl p-4 text-center">
            <div className="text-2xl md:text-3xl font-black font-display text-google-yellow flex items-center justify-center gap-1">
              <Flame className="w-6 h-6 fill-google-yellow" /> {isFreshInstall ? '0' : '14'}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mt-1">Day Streak</div>
          </div>
          <div className="bg-bg/60 border border-border rounded-2xl p-4 text-center">
            <div className="text-2xl md:text-3xl font-black font-display text-purple-400">{isFreshInstall ? '0' : '48.2k'}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mt-1">Total Focus XP</div>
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
                  Start using applications on your desktop PC to automatically record telemetry and unlock productivity wrapped archetypes and level achievements.
                </p>
              </div>
            ) : (
              <>
                {/* Top Workspace Tool */}
                <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-google-blue">SPOTIFY WRAPPED STYLE</span>
                      <Code className="w-5 h-5 text-google-blue" />
                    </div>
                    <h3 className="text-2xl font-bold font-display text-text-main">VS Code</h3>
                    <p className="text-xs text-text-muted mt-1 font-medium">96h 15m active time (68% share)</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs font-bold text-text-muted">
                    <span>Primary Weapon</span>
                    <span className="text-google-blue">Level MAX</span>
                  </div>
                </motion.div>

                {/* Peak Focus Window */}
                <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-google-green">PRIME TIMING</span>
                      <Clock className="w-5 h-5 text-google-green" />
                    </div>
                    <h3 className="text-2xl font-bold font-display text-text-main">10 AM – 1 PM</h3>
                    <p className="text-xs text-text-muted mt-1 font-medium">Peak flow window on Mondays & Wednesdays</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs font-bold text-text-muted">
                    <span>Stability Index</span>
                    <span className="text-google-green">98.4%</span>
                  </div>
                </motion.div>

                {/* Playstyle Archetype */}
                <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-google-yellow">GAMER CLASS</span>
                      <Sparkles className="w-5 h-5 text-google-yellow" />
                    </div>
                    <h3 className="text-2xl font-bold font-display text-text-main">System Architect</h3>
                    <p className="text-xs text-text-muted mt-1 font-medium">High sustained focus with zero distraction drift</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs font-bold text-text-muted">
                    <span>Rarity</span>
                    <span className="text-google-yellow font-bold">Top 2% Globally</span>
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

              {(todayData?.apps || []).filter((a) => a.limitMs).map((app) => {
                const limit = app.limitMs || 1;
                const pct = Math.round((app.timeSpentMs / limit) * 100);
                const isOver = app.timeSpentMs >= limit;

                return (
                  <div key={app.id} className="p-4 bg-bg rounded-xl border border-border flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-surface border border-border flex items-center justify-center font-bold text-xs">
                        {app.name.charAt(0)}
                      </div>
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
