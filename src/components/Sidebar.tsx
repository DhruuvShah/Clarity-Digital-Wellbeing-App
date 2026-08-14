import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  Moon,
  CalendarDays,
  BookOpen,
  Globe,
  ShieldCheck,
  Target,
  Download,
  ArrowUpCircle,
  RefreshCw,
  PanelLeft,
  User,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from '../lib/utils';
import { ThemeToggle } from './ThemeToggle';
import { useFocusMode } from '../contexts/FocusModeContext';
import { motion, AnimatePresence } from 'motion/react';
import { GeminiSparkIcon } from './GeminiSparkIcon';

type UpdateUiState = 'idle' | 'checking' | 'downloading' | 'ready' | 'up-to-date' | 'error';

export function Sidebar({ isOpen, toggleSidebar }: { isOpen: boolean; toggleSidebar: () => void }) {
  const [updateState, setUpdateState] = useState<UpdateUiState>('idle');
  const [updatePercent, setUpdatePercent] = useState(0);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [hoveredTopToggle, setHoveredTopToggle] = useState(false);
  const [hoveredBottomButton, setHoveredBottomButton] = useState<string | null>(null);
  const { isFocusModeEnabled, toggleFocusMode } = useFocusMode();

  const handleDownloadApp = () => {
    const link = document.createElement('a');
    link.href = '/Clarity-Setup.exe';
    link.download = 'Clarity-Setup.exe';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    if (!window.clarityUpdater) return;
    return window.clarityUpdater.onStatus((status) => {
      if (status.state === 'checking') {
        setUpdateState('checking');
      } else if (status.state === 'available') {
        setUpdateState('downloading');
        setUpdatePercent(0);
      } else if (status.state === 'downloading') {
        setUpdateState('downloading');
        setUpdatePercent(status.percent || 0);
      } else if (status.state === 'downloaded') {
        setUpdateState('ready');
      } else if (status.state === 'not-available') {
        setUpdateState('up-to-date');
        setTimeout(() => setUpdateState('idle'), 2500);
      } else if (status.state === 'error') {
        setUpdateState('error');
        setUpdateError(status.message || 'Unknown error');
        setTimeout(() => setUpdateState('idle'), 3000);
      }
    });
  }, []);

  const handleUpdateClick = () => {
    if (!window.clarityUpdater) return;
    if (updateState === 'ready') {
      window.clarityUpdater.installUpdate();
      return;
    }
    if (updateState === 'checking' || updateState === 'downloading') return;
    setUpdateState('checking');
    window.clarityUpdater.checkForUpdates();
  };

  const updateLabel: Record<UpdateUiState, string> = {
    idle: 'Update',
    checking: 'Checking...',
    downloading: `Downloading... ${updatePercent}%`,
    ready: 'Restart to Update',
    'up-to-date': 'Up to Date',
    error: 'Update Failed',
  };

  const items = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/web-activity', label: 'Web Activity', icon: Globe },
    { path: '/timers', label: 'Timers & Limits', icon: Clock },
    { path: '/bedtime-focus', label: 'Bedtime & Focus', icon: Moon },
    { path: '/recap', label: 'Monthly Recap', icon: CalendarDays },
    { path: '/architecture', label: 'Architecture', icon: BookOpen },
    { path: '/profile', label: 'Profile', icon: User },
  ] as const;

  return (
    <>
      <motion.div
        animate={{ width: isOpen ? 240 : 72 }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        className="bg-surface border-r border-border text-text-muted flex flex-col h-screen shrink-0 shadow-sm overflow-hidden z-30 relative select-none"
      >
        {/* Sidebar Header — also the window's drag handle now that the
            native title bar strip has been hidden (see electron/main.cjs) */}
        <div
          className="p-3.5 flex items-center justify-between overflow-hidden border-b border-border/50 min-h-14.5"
          style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
        >
          <AnimatePresence initial={false}>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.18 }}
                className="flex items-center gap-2.5 min-w-0 overflow-hidden"
              >
                <img src="/Favicon.svg" alt="Clarity Logo" className="w-7 h-7 shrink-0" />
                <div className="flex flex-col min-w-0 overflow-hidden">
                  <h1 className="text-lg font-bold tracking-tight text-text-main font-display leading-none truncate">
                    Clarity
                  </h1>
                  <p className="text-[10px] text-text-muted mt-0.5 font-semibold tracking-wider uppercase truncate">
                    Wellbeing Tracker
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div
            className={cn('relative', !isOpen && 'w-full flex justify-center')}
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            <button
              onClick={toggleSidebar}
              onMouseEnter={() => setHoveredTopToggle(true)}
              onMouseLeave={() => setHoveredTopToggle(false)}
              className="p-2 hover:bg-surface-hover rounded-xl transition-colors text-text-muted hover:text-text-main shrink-0 cursor-pointer flex items-center justify-center"
              title={isOpen ? 'Collapse sidebar' : 'Open sidebar'}
            >
              <PanelLeft className="w-5 h-5" />
            </button>

            {!isOpen && hoveredTopToggle && (
              <motion.div
                initial={{ opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 6 }}
                className="absolute left-14 top-1/2 -translate-y-1/2 bg-[#e3e3e3] text-black font-semibold text-xs px-3 py-1.5 rounded-full shadow-lg whitespace-nowrap z-50 pointer-events-none"
              >
                Open sidebar
              </motion.div>
            )}
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-2.5 py-3 space-y-1.5 overflow-y-auto overflow-x-hidden scrollbar-none">
          {items.map((item, index) => (
            <div
              key={item.path}
              className="relative"
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    'flex items-center transition-all duration-200 font-medium text-sm',
                    isOpen
                      ? 'w-full gap-3 py-2.5 px-3 rounded-xl'
                      : 'justify-center w-11 h-11 mx-auto rounded-xl',
                    isActive
                      ? 'bg-google-blue/10 text-google-blue font-bold shadow-xs'
                      : 'text-text-muted hover:bg-surface-hover hover:text-text-main'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon
                      className={cn(
                        'w-5 h-5 shrink-0 transition-transform duration-200',
                        isActive ? 'text-google-blue scale-105' : 'text-text-muted'
                      )}
                    />
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.span
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -8 }}
                          transition={{ duration: 0.15 }}
                          className="whitespace-nowrap truncate"
                        >
                          {item.label}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </>
                )}
              </NavLink>

              {/* Floating Gemini-Style Tooltip when Collapsed */}
              {!isOpen && hoveredIndex === index && (
                <motion.div
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  className="absolute left-16 top-1/2 -translate-y-1/2 bg-[#e3e3e3] text-black font-semibold text-xs px-3 py-1.5 rounded-full shadow-lg whitespace-nowrap z-50 pointer-events-none"
                >
                  {item.label}
                </motion.div>
              )}
            </div>
          ))}
        </nav>

        {/* Bottom Actions (Always 4 Buttons in both Expanded & Collapsed State) */}
        <div className="p-2.5 border-t border-border flex flex-col gap-2 items-center overflow-hidden">
          {/* Button 1: Update */}
          <div
            className="relative w-full flex justify-center"
            onMouseEnter={() => setHoveredBottomButton('update')}
            onMouseLeave={() => setHoveredBottomButton(null)}
          >
            <button
              onClick={handleUpdateClick}
              disabled={updateState === 'checking' || updateState === 'downloading'}
              className={cn(
                'flex items-center justify-center font-bold text-xs transition-all cursor-pointer shadow-xs disabled:cursor-not-allowed',
                updateState === 'error'
                  ? 'bg-google-red/10 text-google-red hover:bg-google-red/20'
                  : 'bg-google-green/10 text-google-green hover:bg-google-green/20',
                isOpen ? 'w-full gap-2 py-2 px-3 whitespace-nowrap rounded-xl' : 'w-11 h-11 rounded-xl'
              )}
              title={
                isOpen
                  ? undefined
                  : updateState === 'error' && updateError
                    ? `Update failed: ${updateError}`
                    : updateLabel[updateState]
              }
            >
              {updateState === 'checking' || updateState === 'downloading' ? (
                <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <ArrowUpCircle className="w-4 h-4 shrink-0" />
              )}
              {isOpen && updateLabel[updateState]}
            </button>
            {!isOpen && hoveredBottomButton === 'update' && (
              <motion.div
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="absolute left-16 top-1/2 -translate-y-1/2 bg-[#e3e3e3] text-black font-semibold text-xs px-3 py-1.5 rounded-full shadow-lg whitespace-nowrap z-50 pointer-events-none"
              >
                Install Update
              </motion.div>
            )}
          </div>

          {/* Button 2: Download App */}
          <div
            className="relative w-full flex justify-center"
            onMouseEnter={() => setHoveredBottomButton('download')}
            onMouseLeave={() => setHoveredBottomButton(null)}
          >
            <button
              onClick={handleDownloadApp}
              className={cn(
                'flex items-center justify-center bg-surface-hover text-text-main hover:bg-border-strong transition-colors font-semibold text-xs cursor-pointer',
                isOpen ? 'w-full gap-2 py-2 px-3 whitespace-nowrap rounded-xl' : 'w-11 h-11 rounded-xl'
              )}
              title={isOpen ? undefined : 'Download Desktop App'}
            >
              <Download className={isOpen ? 'w-3.5 h-3.5 shrink-0 text-google-blue' : 'w-4 h-4 text-google-blue'} />
              {isOpen && 'Download App'}
            </button>
            {!isOpen && hoveredBottomButton === 'download' && (
              <motion.div
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="absolute left-16 top-1/2 -translate-y-1/2 bg-[#e3e3e3] text-black font-semibold text-xs px-3 py-1.5 rounded-full shadow-lg whitespace-nowrap z-50 pointer-events-none"
              >
                Download App
              </motion.div>
            )}
          </div>

          {/* Button 3: Toggle Focus */}
          <div
            className="relative w-full flex justify-center"
            onMouseEnter={() => setHoveredBottomButton('focus')}
            onMouseLeave={() => setHoveredBottomButton(null)}
          >
            <button
              onClick={toggleFocusMode}
              className={cn(
                'flex items-center justify-center transition-colors font-semibold text-xs cursor-pointer',
                isOpen ? 'w-full gap-2 py-2 px-3 whitespace-nowrap rounded-xl' : 'w-11 h-11 rounded-xl',
                isFocusModeEnabled
                  ? 'bg-google-red text-white'
                  : 'bg-surface-hover text-text-main hover:bg-border-strong'
              )}
              title={isOpen ? undefined : 'Toggle Focus Mode'}
            >
              <Target className={isOpen ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4'} />
              {isOpen && (isFocusModeEnabled ? 'Disable Focus' : 'Enable Focus')}
            </button>
            {!isOpen && hoveredBottomButton === 'focus' && (
              <motion.div
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="absolute left-16 top-1/2 -translate-y-1/2 bg-[#e3e3e3] text-black font-semibold text-xs px-3 py-1.5 rounded-full shadow-lg whitespace-nowrap z-50 pointer-events-none"
              >
                {isFocusModeEnabled ? 'Disable Focus' : 'Enable Focus'}
              </motion.div>
            )}
          </div>

          {/* Button 4: Theme Toggle */}
          <div
            className="relative w-full flex justify-center"
            onMouseEnter={() => setHoveredBottomButton('theme')}
            onMouseLeave={() => setHoveredBottomButton(null)}
          >
            <ThemeToggle
              showLabel={isOpen}
              className={cn(
                'flex items-center justify-center transition-colors bg-surface-hover hover:bg-border-strong cursor-pointer',
                isOpen
                  ? 'w-full gap-2 py-2 px-3 text-xs font-semibold whitespace-nowrap rounded-xl'
                  : 'w-11 h-11 rounded-xl'
              )}
            />
            {!isOpen && hoveredBottomButton === 'theme' && (
              <motion.div
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="absolute left-16 top-1/2 -translate-y-1/2 bg-[#e3e3e3] text-black font-semibold text-xs px-3 py-1.5 rounded-full shadow-lg whitespace-nowrap z-50 pointer-events-none"
              >
                Switch Theme
              </motion.div>
            )}
          </div>

          {isOpen && (
            <div className="flex items-center gap-1.5 text-[11px] text-text-muted justify-center font-medium w-full pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-google-green shrink-0" />
              <span className="whitespace-nowrap">Local tracking active</span>
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}
