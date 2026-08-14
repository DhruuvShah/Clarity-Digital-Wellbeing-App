import { useState, useRef } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Download,
  Flame,
  Zap,
  Award,
  Sparkles,
  Code,
  ShieldCheck,
} from 'lucide-react';
import { toBlob, toPng } from 'html-to-image';
import { formatDuration } from '../lib/data';
import { cn } from '../lib/utils';

interface ShareProfileModalProps {
  onClose: () => void;
  goalPercent: number;
  todayTotalMs: number;
  displayName: string;
  displayProfession: string;
  isFreshInstall: boolean;
  currentStreak: number;
  totalScreenTimeMs: number;
  winRatePercent: number;
  uniqueAppCount: number;
  topApp: { name: string; ms: number } | null;
  topAppPercent: number;
  activeAchievements: { id: string; title: string; unlocked: boolean }[];
}

export function ShareProfileModal({
  onClose,
  goalPercent,
  todayTotalMs,
  displayName,
  displayProfession,
  isFreshInstall,
  currentStreak,
  totalScreenTimeMs,
  winRatePercent,
  uniqueAppCount,
  topApp,
  topAppPercent,
  activeAchievements,
}: ShareProfileModalProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const isDark = document.documentElement.classList.contains('dark');
  const totalSlides = 6;

  const shareText = `🌱 Clarity Wellbeing Profile\n👤 ${displayName} (${displayProfession})\n🔥 Streak: ${currentStreak} day${currentStreak === 1 ? '' : 's'}\n⏱ Total Screen Time: ${formatDuration(totalScreenTimeMs)}\n🏆 Top App: ${topApp ? topApp.name : 'N/A'}\n🎯 Today: ${goalPercent}% of goal`;

  const handleCopyImage = async () => {
    if (!cardRef.current) return;
    try {
      const blob = await toBlob(cardRef.current, { cacheBust: true, skipFonts: true });
      if (blob && navigator.clipboard) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Text fallback
      navigator.clipboard?.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadImage = async () => {
    if (!cardRef.current) return;
    try {
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, skipFonts: true });
      const link = document.createElement('a');
      link.download = `clarity-profile-slide-${currentSlide + 1}.png`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error('Download error:', e);
    }
  };

  const nextSlide = () => setCurrentSlide((prev) => (prev < totalSlides - 1 ? prev + 1 : 0));
  const prevSlide = () => setCurrentSlide((prev) => (prev > 0 ? prev - 1 : totalSlides - 1));

  // Dynamic Theme Classes
  const cardBgClass = isDark
    ? 'bg-[#18181b] border-zinc-800 text-white'
    : 'bg-white border-slate-200 text-slate-900 shadow-xl';
  const subCardBgClass = isDark
    ? 'bg-[#27272a] border-zinc-700/50 text-white'
    : 'bg-slate-100 border-slate-200 text-slate-800';
  const mutedTextClass = isDark ? 'text-zinc-400' : 'text-slate-500';
  const titleTextClass = isDark ? 'text-white' : 'text-slate-900';

  const unlockedCount = activeAchievements.filter((a) => a.unlocked).length;

  const slides = [
    // Slide 0: Wellbeing Highlights
    <div key="0" className={cn("rounded-[2.5rem] p-8 md:p-12 border shadow-2xl relative overflow-hidden flex flex-col justify-between items-center text-center", cardBgClass)}>
      <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-google-blue" />
          <span>WELLBEING PROFILE</span>
        </div>
        <span>Clarity.app</span>
      </div>

      <h2 className={cn("text-3xl md:text-5xl font-bold font-display tracking-tight mb-8", titleTextClass)}>
        Wellbeing Highlights
      </h2>

      <div className="grid grid-cols-2 gap-4 w-full max-w-md">
        <div className={cn("rounded-3xl p-6 text-center border", subCardBgClass)}>
          <div className={cn("text-4xl md:text-5xl font-display font-bold mb-2", titleTextClass)}>{formatDuration(totalScreenTimeMs)}</div>
          <div className={cn("text-xs font-bold tracking-widest uppercase", mutedTextClass)}>Total Screen Time</div>
        </div>
        <div className={cn("rounded-3xl p-6 text-center border", subCardBgClass)}>
          <div className={cn("text-4xl md:text-5xl font-display font-bold mb-2", titleTextClass)}>{winRatePercent}%</div>
          <div className={cn("text-xs font-bold tracking-widest uppercase", mutedTextClass)}>Days Under Goal</div>
        </div>
      </div>
    </div>,

    // Slide 1: Identity
    <div key="1" className={cn("rounded-[2.5rem] p-8 md:p-12 border shadow-2xl relative overflow-hidden flex flex-col justify-between items-center text-center", cardBgClass)}>
      <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-google-blue" />
          <span>CLARITY PROFILE</span>
        </div>
        <span>Clarity.app</span>
      </div>

      <div className={cn("w-20 h-20 rounded-3xl border flex items-center justify-center text-google-blue mb-4 mx-auto", subCardBgClass)}>
        <Zap className="w-10 h-10" />
      </div>

      <h2 className={cn("text-3xl md:text-5xl font-bold font-display mb-2", titleTextClass)}>
        {displayName}
      </h2>
      <p className={cn("text-xs font-mono mb-8", mutedTextClass)}>{displayProfession}</p>

      <div className={cn("rounded-3xl p-6 w-full max-w-md border", subCardBgClass)}>
        <div className={cn("text-lg font-bold", titleTextClass)}>{currentStreak}-Day Tracking Streak</div>
        <div className={cn("text-[10px] font-bold tracking-widest uppercase mt-1", mutedTextClass)}>Consecutive Days Tracked</div>
      </div>
    </div>,

    // Slide 2: Streak & Consistency
    <div key="2" className={cn("rounded-[2.5rem] p-8 md:p-12 border shadow-2xl relative overflow-hidden flex flex-col justify-between items-center text-center", cardBgClass)}>
      <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-google-yellow" />
          <span>CONSISTENCY STREAK</span>
        </div>
        <span>Clarity.app</span>
      </div>

      <h2 className={cn("text-3xl md:text-5xl font-bold font-display mb-8", titleTextClass)}>
        Tracking Streak
      </h2>

      <div className={cn("rounded-3xl p-10 w-full max-w-md border text-center", subCardBgClass)}>
        <div className="text-7xl font-display font-bold text-google-yellow mb-2">{currentStreak}</div>
        <div className={cn("text-sm font-bold tracking-widest uppercase", mutedTextClass)}>Days Active</div>
        {isFreshInstall && (
          <div className="mt-4 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-google-yellow/10 border border-google-yellow/20 text-google-yellow text-xs font-bold uppercase tracking-wider">
            Fresh Installation
          </div>
        )}
      </div>
    </div>,

    // Slide 3: Primary Workspace Tool
    <div key="3" className={cn("rounded-[2.5rem] p-8 md:p-12 border shadow-2xl relative overflow-hidden flex flex-col justify-between items-center text-center", cardBgClass)}>
      <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
        <div className="flex items-center gap-2">
          <Code className="w-4 h-4 text-google-blue" />
          <span>PRIMARY WORKSPACE</span>
        </div>
        <span>Clarity.app</span>
      </div>

      <h2 className={cn("text-3xl md:text-5xl font-bold font-display mb-8", titleTextClass)}>
        {topApp ? topApp.name : 'No Data Yet'}
      </h2>

      <div className={cn("rounded-3xl p-8 w-full max-w-md border space-y-4", subCardBgClass)}>
        <div className="flex items-center justify-between border-b border-border/50 pb-4">
          <span className={cn("text-xs font-bold uppercase", mutedTextClass)}>Time Spent</span>
          <span className="text-lg font-bold text-google-blue">{topApp ? formatDuration(topApp.ms) : '—'}</span>
        </div>
        <div className="flex items-center justify-between border-b border-border/50 pb-4">
          <span className={cn("text-xs font-bold uppercase", mutedTextClass)}>Share of Screen Time</span>
          <span className="text-lg font-bold text-google-blue">{topApp ? `${topAppPercent}%` : '—'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className={cn("text-xs font-bold uppercase", mutedTextClass)}>Tracking</span>
          <span className="text-lg font-bold text-google-green">100% Local</span>
        </div>
      </div>
    </div>,

    // Slide 4: Achievements Showcase
    <div key="4" className={cn("rounded-[2.5rem] p-8 md:p-12 border shadow-2xl relative overflow-hidden flex flex-col justify-between items-center text-center", cardBgClass)}>
      <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-google-yellow" />
          <span>ACHIEVEMENTS ({unlockedCount}/{activeAchievements.length})</span>
        </div>
        <span>Clarity.app</span>
      </div>

      <h2 className={cn("text-3xl md:text-5xl font-bold font-display mb-6", titleTextClass)}>
        Milestone Badges
      </h2>

      <div className="grid grid-cols-2 gap-3 w-full max-w-md">
        {activeAchievements.map((ach) => (
          <div key={ach.id} className={cn("p-4 rounded-2xl border text-left", subCardBgClass)}>
            <Sparkles className={cn("w-5 h-5 mb-1", ach.unlocked ? "text-google-yellow" : mutedTextClass)} />
            <div className={cn("text-xs font-bold", titleTextClass)}>{ach.title}</div>
            <div className={cn("text-[10px]", mutedTextClass)}>{ach.unlocked ? 'Unlocked' : 'Locked'}</div>
          </div>
        ))}
      </div>
    </div>,

    // Slide 5: App Variety & Daily Goal
    <div key="5" className={cn("rounded-[2.5rem] p-8 md:p-12 border shadow-2xl relative overflow-hidden flex flex-col justify-between items-center text-center", cardBgClass)}>
      <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-google-green" />
          <span>APP VARIETY</span>
        </div>
        <span>Clarity.app</span>
      </div>

      <h2 className={cn("text-3xl md:text-5xl font-bold font-display mb-8", titleTextClass)}>
        Apps Tracked
      </h2>

      <div className={cn("rounded-3xl p-8 w-full max-w-md border text-center", subCardBgClass)}>
        <div className="text-6xl font-display font-bold text-google-green mb-2">{uniqueAppCount}</div>
        <div className={cn("text-xs font-bold tracking-widest uppercase", mutedTextClass)}>Distinct Apps &amp; Sites</div>
        <p className={cn("text-xs mt-4 font-medium", mutedTextClass)}>
          Today's goal progress: <span className="text-google-green font-bold">{goalPercent}%</span> ({formatDuration(todayTotalMs)})
        </p>
      </div>
    </div>,
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-4xl px-4 md:px-8 flex items-center gap-4 md:gap-8 relative">
        {/* Left Arrow */}
        <button
          onClick={prevSlide}
          className="w-12 h-12 rounded-full bg-surface/20 hover:bg-surface/40 flex items-center justify-center transition-all duration-300 text-white shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        {/* Card Container */}
        <div className="flex-1 relative aspect-4/3 max-h-[70vh] flex items-center justify-center">
          <div ref={cardRef} className="w-full max-w-2xl mx-auto">
            {slides[currentSlide]}
          </div>
        </div>

        {/* Right Arrow */}
        <button
          onClick={nextSlide}
          className="w-12 h-12 rounded-full bg-surface/20 hover:bg-surface/40 flex items-center justify-center transition-all duration-300 text-white shrink-0 cursor-pointer"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        {/* Bottom Floating Action Bar */}
        <div className={cn("absolute -bottom-20 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full p-2 shadow-2xl border", isDark ? "bg-[#1e1e20] border-zinc-700 text-white" : "bg-white border-slate-200 text-slate-800")}>
          <button
            onClick={handleCopyImage}
            className="flex items-center gap-2 px-6 py-3 hover:bg-surface-hover rounded-full transition-all duration-300 font-bold text-sm cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-google-green" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied image!' : 'Copy image'}
          </button>
          <div className="w-px h-8 bg-border mx-1" />
          <button
            onClick={handleDownloadImage}
            className="p-3 hover:bg-surface-hover rounded-full transition-all duration-300 cursor-pointer"
            title="Download Slide PNG"
          >
            <Download className="w-5 h-5" />
          </button>
          <button
            onClick={onClose}
            className="p-3 hover:bg-surface-hover rounded-full transition-all duration-300 ml-2 bg-surface cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Slide Indicators */}
        <div className="absolute -bottom-27.5 left-1/2 -translate-x-1/2 flex items-center gap-2">
          {Array.from({ length: totalSlides }).map((_, index) => (
            <div
              key={index}
              className={cn(
                'h-1.5 rounded-full transition-all',
                index === currentSlide ? 'w-8 bg-white' : 'w-2 bg-white/30'
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
