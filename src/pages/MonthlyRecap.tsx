import { useState, useRef, useCallback } from 'react';
import { toPng, toBlob } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { motion, AnimatePresence } from 'motion/react';

import {
  Download as DownloadIcon,
  Loader2,
  Upload,
  Download,
  X,
  Copy,
  Check,
  Code,
  Film,
  Smartphone,
  ChevronLeft,
  ChevronRight,
  Zap,
  Award,
  CalendarDays,
  Layers,
  TrendingUp,
  Globe,
  AlertCircle,
  Sparkles,
  Flame,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { formatDuration } from '../lib/data';
import { useHistoricalData } from '../lib/db';
import { useDailyGoal } from '../hooks/useDailyGoal';
import { PageTransition } from "../components/PageTransition";
import { EmptyState } from "../components/EmptyState";

function ShareButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="relative group p-3 rounded-full hover:bg-surface-hover transition-all duration-300 flex items-center justify-center w-14 h-14 cursor-pointer"
    >
      <div className="absolute inset-0 rounded-full flex items-center justify-center">
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full text-text-muted group-hover:text-text-main"
        >
          <path
            id="curve"
            d="M 50 50 m -35 0 a 35 35 0 1 1 70 0 a 35 35 0 1 1 -70 0"
            fill="transparent"
          />
          <text className="text-[12.5px] font-bold uppercase fill-current tracking-[0.27em]">
            <textPath href="#curve" startOffset="0" textLength="219.9" lengthAdjust="spacing">
              SHARE • SHARE • SHARE •
            </textPath>
          </text>
        </svg>
      </div>
      <Upload className="w-5 h-5 text-text-main relative z-10" />
    </button>
  );
}

const CARDS = [
  { id: 'highlights', label: 'Clarity Highlights' },
  { id: 'score', label: 'Daily Average' },
  { id: 'activity', label: 'Focus Activity' },
  { id: 'streak', label: 'Focus Streak' },
  { id: 'where', label: 'Where you Focus' },
  { id: 'breakdown', label: 'Device Breakdown' },
  { id: 'alerts', label: 'Areas to Improve' },
];

export function MonthlyRecap() {
  const { data: history } = useHistoricalData();
  const [dailyGoalMs] = useDailyGoal();
  const isFreshInstall = history.length === 0 || history.every((h) => h.apps.length === 0);

  // Real aggregates derived from tracked history, replacing what used to
  // be hardcoded placeholder numbers throughout this page.
  const totalScreenTimeMs = history.reduce((sum, d) => sum + d.totalTimeMs, 0);
  const uniqueAppCount = new Set(history.flatMap((d) => d.apps.map((a) => a.id))).size;
  const averageDailyMs = history.length > 0 ? totalScreenTimeMs / history.length : 0;
  const dailyStreak = history.length;
  const daysUnderGoal = history.filter((d) => d.totalTimeMs <= dailyGoalMs).length;
  const winRatePercent = history.length > 0 ? Math.round((daysUnderGoal / history.length) * 100) : 0;

  const appTotals = new Map<string, { name: string; ms: number }>();
  history.forEach((d) => {
    d.apps.forEach((a) => {
      const existing = appTotals.get(a.id);
      appTotals.set(a.id, { name: a.name, ms: (existing?.ms || 0) + a.timeSpentMs });
    });
  });
  const topAppsList = [...appTotals.values()].sort((a, b) => b.ms - a.ms);
  const topApp = topAppsList[0];
  const topAppPercent = topApp && totalScreenTimeMs > 0 ? Math.round((topApp.ms / totalScreenTimeMs) * 100) : 0;

  // Time spent inside browser tabs is a subset of the owning browser app's
  // own timeSpentMs (not a separate bucket), so "desktop" here means
  // screen time outside any tracked browser tab.
  const totalTabTimeMs = history.reduce(
    (sum, d) => sum + d.apps.reduce((s, a) => s + (a.tabs?.reduce((ts, t) => ts + t.timeSpentMs, 0) || 0), 0),
    0,
  );
  const browserSharePercent = totalScreenTimeMs > 0 ? Math.round((totalTabTimeMs / totalScreenTimeMs) * 100) : 0;
  const desktopSharePercent = totalScreenTimeMs > 0 ? 100 - browserSharePercent : 0;

  const [activeTab, setActiveTab] = useState<'usage' | 'profile' | 'trends'>('usage');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isSharing, setIsSharing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [showPdfModal, setShowPdfModal] = useState(false);
  const [pdfPreviewDataUrl, setPdfPreviewDataUrl] = useState<string | null>(null);
  const [hoveredDot, setHoveredDot] = useState<{ day: string; dateStr: string; hours: string; focus: string; value: number; date: Date; isFuture: boolean; isBeforeYear: boolean; x: number; y: number } | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const recapRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2000);
  };

  const generatePdfReport = () => {
    const pdf = new jsPDF({ orientation: 'l', unit: 'mm', format: 'a4' });
    const w = pdf.internal.pageSize.getWidth();
    const h = pdf.internal.pageSize.getHeight();
    const isDark = document.documentElement.classList.contains('dark');
    const bg = isDark ? '#131314' : '#ffffff';
    const cardBg = isDark ? '#1e1e20' : '#f8f9fa';
    const textMain = isDark ? '#e3e3e3' : '#1a1a1a';
    const textMuted = isDark ? '#9aa0a6' : '#6b7280';
    const blue = '#4285f4';
    const green = '#34a853';
    const now = new Date();
    const reportDate = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const reportMonth = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });

    // Background
    pdf.setFillColor(bg);
    pdf.rect(0, 0, w, h, 'F');

    // Header bar
    pdf.setFillColor(blue);
    pdf.rect(0, 0, w, 22, 'F');
    pdf.setTextColor('#ffffff');
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Clarity — Monthly Focus Report', 12, 14);
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.text(reportMonth, w - 12, 14, { align: 'right' });

    // Subtitle line
    pdf.setFontSize(8);
    pdf.setTextColor(textMuted);
    pdf.text(`Generated ${reportDate} • 100% Local & Private`, 12, 30);

    // Section 1: Highlights row
    const highlightY = 38;
    const highlights = [
      { label: 'TOP APP', value: topApp ? topApp.name : '—', sub: topApp ? `${topAppPercent}% of tracked time` : 'No data yet', color: blue },
      { label: 'DAILY STREAK', value: `${dailyStreak} ${dailyStreak === 1 ? 'Day' : 'Days'}`, sub: 'Days tracked', color: green },
      { label: 'TOTAL SCREEN TIME', value: formatDuration(totalScreenTimeMs), sub: 'All tracked days', color: blue },
      { label: 'AVERAGE DAILY', value: formatDuration(averageDailyMs), sub: 'Per tracked day', color: green },
      { label: 'APPS USED', value: String(uniqueAppCount), sub: 'Unique applications', color: blue },
    ];
    const cardW = (w - 24 - 4 * 5) / 5;
    highlights.forEach((item, i) => {
      const x = 12 + i * (cardW + 5);
      pdf.setFillColor(cardBg);
      pdf.roundedRect(x, highlightY, cardW, 32, 3, 3, 'F');
      pdf.setFontSize(7);
      pdf.setTextColor(textMuted);
      pdf.text(item.label, x + cardW / 2, highlightY + 8, { align: 'center' });
      pdf.setFontSize(18);
      pdf.setTextColor(item.color);
      pdf.setFont('helvetica', 'bold');
      pdf.text(item.value, x + cardW / 2, highlightY + 20, { align: 'center' });
      pdf.setFontSize(7);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(textMuted);
      pdf.text(item.sub, x + cardW / 2, highlightY + 27, { align: 'center' });
    });

    // Section 2: Top Apps table
    const tableY = 78;
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(textMain);
    pdf.text('Top Applications', 12, tableY);

    const topApps = [...appTotals.values()].sort((a, b) => b.ms - a.ms).slice(0, 6);
    const apps = topApps.length > 0
      ? topApps.map((a) => ({
          name: a.name,
          time: formatDuration(a.ms),
          pct: `${totalScreenTimeMs > 0 ? Math.round((a.ms / totalScreenTimeMs) * 100) : 0}%`,
        }))
      : [{ name: 'No data yet', time: '—', pct: '—' }];

    pdf.setFillColor(cardBg);
    pdf.roundedRect(12, tableY + 4, w / 2 - 18, apps.length * 9 + 12, 3, 3, 'F');

    // Table header
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(textMuted);
    pdf.text('Application', 18, tableY + 12);
    pdf.text('Time', 90, tableY + 12);
    pdf.text('Share', 120, tableY + 12);

    apps.forEach((app, i) => {
      const y = tableY + 20 + i * 9;
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(textMain);
      pdf.setFontSize(8);
      pdf.text(app.name, 18, y);
      pdf.setTextColor(textMuted);
      pdf.text(app.time, 90, y);
      pdf.setTextColor(blue);
      pdf.setFont('helvetica', 'bold');
      pdf.text(app.pct, 120, y);
    });

    // Section 3: Usage Summary (right side)
    const profileX = w / 2 + 6;
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(textMain);
    pdf.text('Usage Summary', profileX, tableY);

    pdf.setFillColor(cardBg);
    pdf.roundedRect(profileX, tableY + 4, w / 2 - 18, 64, 3, 3, 'F');

    const profileItems = [
      { label: 'Top App', value: topApp ? topApp.name : 'No data yet' },
      { label: 'Top App Share', value: topApp ? `${topAppPercent}% of tracked time` : '—' },
      { label: 'Days Tracked', value: `${dailyStreak} ${dailyStreak === 1 ? 'day' : 'days'}` },
      { label: 'Days Under Daily Goal', value: `${winRatePercent}% (${daysUnderGoal}/${dailyStreak})` },
      { label: 'Desktop vs Browser', value: `${desktopSharePercent}% / ${browserSharePercent}%` },
      { label: 'Average Daily Time', value: formatDuration(averageDailyMs) },
    ];

    profileItems.forEach((item, i) => {
      const y = tableY + 14 + i * 9;
      pdf.setFontSize(7);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(textMuted);
      pdf.text(item.label.toUpperCase(), profileX + 6, y);
      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(textMain);
      pdf.text(item.value, profileX + 55, y);
    });

    // Section 4: Top Apps by Share (bottom)
    const trendsY = 152;
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(textMain);
    pdf.text('Top Apps by Share', 12, trendsY);

    const trendColors = [blue, '#fbbc04', '#ea4335'];
    const trends = topApps.slice(0, 3).length > 0
      ? topApps.slice(0, 3).map((a, i) => ({
          label: a.name,
          pct: totalScreenTimeMs > 0 ? Math.round((a.ms / totalScreenTimeMs) * 100) : 0,
          color: trendColors[i],
        }))
      : [{ label: 'No data yet', pct: 0, color: blue }];

    trends.forEach((trend, i) => {
      const y = trendsY + 8 + i * 12;
      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(textMain);
      pdf.text(trend.label, 18, y);
      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(trend.color);
      pdf.text(`${trend.pct}%`, 65, y);
      // Progress bar
      pdf.setFillColor(isDark ? '#2d2f31' : '#e5e7eb');
      pdf.roundedRect(75, y - 3, 60, 4, 2, 2, 'F');
      pdf.setFillColor(trend.color);
      pdf.roundedRect(75, y - 3, Math.max(2, 60 * trend.pct / 100), 4, 2, 2, 'F');
    });

    // Footer
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(textMuted);
    pdf.text('Clarity — Desktop Digital Wellbeing • All data stored locally on your device', w / 2, h - 8, { align: 'center' });

    return pdf;
  };

  const handleOpenPdfPreview = () => {
    setIsExporting(true);
    try {
      const pdf = generatePdfReport();
      const dataUrl = pdf.output('datauristring');
      setPdfPreviewDataUrl(dataUrl);
      setShowPdfModal(true);
    } catch (err) {
      console.error('PDF Preview error:', err);
      showToast('Could not generate preview');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadPdf = () => {
    try {
      const pdf = generatePdfReport();
      pdf.save(`clarity-focus-report-${new Date().toISOString().slice(0, 10)}.pdf`);
      showToast('PDF Downloaded!');
      setShowPdfModal(false);
    } catch (err) {
      console.error('Download error:', err);
      showToast('Download failed');
    }
  };

  const [copied, setCopied] = useState(false);

  const handleCopyImage = useCallback(async () => {
    if (!cardRef.current) return;

    try {
      const blob = await toBlob(cardRef.current, {
        cacheBust: true,
      });

      if (blob && navigator.clipboard) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        showToast('Copied to clipboard!');
      }
    } catch {
      showToast('Copy failed');
    }
  }, []);

  const handleDownloadImage = useCallback(async () => {
    if (!cardRef.current) return;

    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `clarity-recap-slide-${currentSlide + 1}.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      showToast('Download failed');
    }
  }, [currentSlide]);

  const nextSlide = () => setCurrentSlide((value) => (value + 1) % CARDS.length);
  const prevSlide = () => setCurrentSlide((value) => (value - 1 + CARDS.length) % CARDS.length);

  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const today = new Date();
  const yearStart = new Date(selectedYear, 0, 1); // Jan 1
  const yearStartDay = yearStart.getDay(); // 0=Sun
  // Start from the Sunday of the week containing Jan 1
  const gridStart = new Date(yearStart);
  gridStart.setDate(gridStart.getDate() - yearStartDay);

  // End date: either today (if current year) or Dec 31
  const isCurrentYear = selectedYear === today.getFullYear();
  const yearEnd = isCurrentYear ? today : new Date(selectedYear, 11, 31);
  
  // Calculate total weeks needed
  const totalDays = Math.ceil((yearEnd.getTime() - gridStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const totalWeeks = Math.ceil(totalDays / 7);

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Real tracked days, keyed the same way the tracker stores them
  // (YYYY-MM-DD), so the heatmap reflects actual recorded activity instead
  // of a placeholder pattern.
  const historyByDateKey = new Map<string, (typeof history)[number]>();
  history.forEach((d) => {
    const fd = new Date(d.fullDate);
    const key = `${fd.getFullYear()}-${String(fd.getMonth() + 1).padStart(2, '0')}-${String(fd.getDate()).padStart(2, '0')}`;
    historyByDateKey.set(key, d);
  });

  const heatmapData = Array.from({ length: totalWeeks * 7 }).map((_, index) => {
    const cellDate = new Date(gridStart);
    cellDate.setDate(gridStart.getDate() + index);

    const dayName = dayNames[cellDate.getDay()];
    const isFuture = cellDate > today;
    const isBeforeYear = cellDate.getFullYear() < selectedYear;

    const dateKey = `${cellDate.getFullYear()}-${String(cellDate.getMonth() + 1).padStart(2, '0')}-${String(cellDate.getDate()).padStart(2, '0')}`;
    const dayData = historyByDateKey.get(dateKey);

    // -1 = not tracked (future, before this year, or no telemetry recorded
    // for that day at all). 0-3 = real activity buckets based on actual
    // totalTimeMs for days that were tracked.
    let value = -1;
    if (!isFuture && !isBeforeYear && dayData) {
      const ms = dayData.totalTimeMs;
      value = ms === 0 ? 0 : ms < 2 * 3600 * 1000 ? 1 : ms < 5 * 3600 * 1000 ? 2 : 3;
    }

    const hours = dayData ? formatDuration(dayData.totalTimeMs) : "No Data";
    const focus = dayData ? `${dayData.apps.length} app${dayData.apps.length === 1 ? '' : 's'} tracked` : "No Telemetry";

    const dateStr = `${monthNames[cellDate.getMonth()]} ${cellDate.getDate()}, ${cellDate.getFullYear()}`;

    return {
      value,
      day: dayName,
      dateStr,
      hours,
      focus,
      date: cellDate,
      isFuture,
      isBeforeYear,
    };
  });

  // Compute month label positions for the header
  const monthLabels: { label: string; weekIndex: number }[] = [];
  let lastMonth = -1;
  for (let w = 0; w < totalWeeks; w++) {
    const firstDayOfWeek = new Date(gridStart);
    firstDayOfWeek.setDate(gridStart.getDate() + w * 7);
    const m = firstDayOfWeek.getMonth();
    if (m !== lastMonth && firstDayOfWeek.getFullYear() === selectedYear) {
      monthLabels.push({ label: monthNames[m], weekIndex: w });
      lastMonth = m;
    }
  }

  // Check if today's cell
  const todayStr = `${monthNames[today.getMonth()]} ${today.getDate()}, ${today.getFullYear()}`;


  const renderShareSlide = () => {
    const slideContent = [
      <div key="0" className="bg-[#18181b] border border-zinc-800 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden text-white flex flex-col items-center">
        <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
          <div className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-google-blue" /><span>MONTHLY HIGHLIGHTS</span></div>
          <span>Clarity.app</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-bold font-display text-white mb-8 text-center">Clarity Highlights</h2>
        <div className="grid grid-cols-2 gap-4 w-full max-w-md">
          <div className="bg-[#27272a] rounded-3xl p-6 text-center border border-zinc-700/50"><div className="text-4xl md:text-5xl font-display font-bold text-white mb-2">{formatDuration(totalScreenTimeMs)}</div><div className="text-xs font-bold tracking-widest text-zinc-400 uppercase">Total Screen Time</div></div>
          <div className="bg-[#27272a] rounded-3xl p-6 text-center border border-zinc-700/50"><div className="text-4xl md:text-5xl font-display font-bold text-white mb-2">{uniqueAppCount}</div><div className="text-xs font-bold tracking-widest text-zinc-400 uppercase">Apps Used</div></div>
        </div>
      </div>,
      <div key="1" className="bg-[#18181b] border border-zinc-800 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden text-white flex flex-col justify-between items-center text-center">
        <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
          <div className="flex items-center gap-2"><Award className="w-4 h-4 text-google-blue" /><span>DAILY AVERAGE</span></div>
          <span>Clarity.app</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-bold font-display text-white mb-8">Your average day</h2>
        <div className="bg-[#27272a] rounded-3xl p-10 relative z-10 w-full max-w-md border border-zinc-700/50">
          <div className="text-7xl font-display font-bold text-white mb-2">{formatDuration(averageDailyMs)}</div>
          <div className="text-sm font-bold tracking-widest text-zinc-400 uppercase">Average Screen Time / Day</div>
          <div className="mt-6 inline-flex items-center px-4 py-1.5 rounded-full bg-google-blue/10 border border-google-blue/20 text-google-blue text-xs font-bold uppercase tracking-wider">{dailyStreak} Days Tracked</div>
        </div>
      </div>,
      <div key="2" className="bg-[#18181b] border border-zinc-800 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden text-white flex flex-col items-center">
        <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
          <div className="flex items-center gap-2"><CalendarDays className="w-4 h-4 text-google-blue" /><span>FOCUS ACTIVITY</span></div>
          <span>Clarity.app</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-bold font-display text-white mb-8 text-center">Your Focus Activity</h2>
        <div className="bg-[#27272a] rounded-3xl p-8 relative z-10 w-full border border-zinc-700/50">
          <div className="flex gap-3 justify-center min-w-max pt-2">
            <div className="flex flex-col gap-1.5 text-xs text-zinc-400 font-medium pr-1 mt-6">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="h-4 flex items-center leading-none">{day}</div>
              ))}
            </div>
            <div className="flex flex-col flex-1">
              <div className="flex justify-between text-xs text-zinc-400 font-medium mb-2 w-full pr-8 pl-2">
                {monthLabels.slice(-5).map((ml) => <span key={ml.label + ml.weekIndex}>{ml.label}</span>)}
              </div>
              <div className="flex gap-1.5">
                {Array.from({ length: totalWeeks }).map((_, weekIndex) => (
                  <div key={weekIndex} className="flex flex-col gap-1.5">
                    {Array.from({ length: 7 }).map((_, dayIndex) => {
                      const item = heatmapData[weekIndex * 7 + dayIndex];
                      if (!item || item.value === -1) return <div key={dayIndex} className="w-4 h-4 rounded-full bg-zinc-700/50" />;
                      const opacities = ['opacity-10', 'opacity-40', 'opacity-70', 'opacity-100'];
                      return <div key={dayIndex} className={cn('w-4 h-4 rounded-full bg-google-blue relative', opacities[item.value])} />;
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>,
      <div key="3" className="bg-[#18181b] border border-zinc-800 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden text-white flex flex-col justify-between items-center text-center">
        <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
          <div className="flex items-center gap-2"><Flame className="w-4 h-4 text-google-yellow" /><span>FOCUS STREAK</span></div>
          <span>Clarity.app</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-bold font-display text-white mb-8">Focus Streak</h2>
        <div className="bg-[#27272a] rounded-3xl p-10 relative z-10 w-full max-w-md border border-zinc-700/50">
          <div className="text-7xl font-display font-bold text-google-yellow mb-2">{dailyStreak}</div>
          <div className="text-sm font-bold tracking-widest text-zinc-400 uppercase">Days Tracked</div>
        </div>
      </div>,
      <div key="4" className="bg-[#18181b] border border-zinc-800 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden text-white flex flex-col items-center">
        <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
          <div className="flex items-center gap-2"><Code className="w-4 h-4 text-google-blue" /><span>CATEGORY BREAKDOWN</span></div>
          <span>Clarity.app</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-bold font-display text-white mb-8 text-center">Where you Focus</h2>
        <div className="bg-[#27272a] rounded-3xl p-8 relative z-10 w-full max-w-md space-y-6 border border-zinc-700/50">
          {topAppsList.length > 0 ? (
            topAppsList.slice(0, 2).map((a, i) => {
              const pct = totalScreenTimeMs > 0 ? Math.round((a.ms / totalScreenTimeMs) * 100) : 0;
              const Icon = i === 0 ? Code : Film;
              const color = i === 0 ? 'text-google-blue' : 'text-google-yellow';
              const barColor = i === 0 ? 'bg-google-blue' : 'bg-google-yellow';
              return (
                <div key={a.name} className="flex items-center gap-4">
                  <div className={cn('w-12 h-12 rounded-3xl bg-[#18181b] flex items-center justify-center', color)}><Icon className="w-6 h-6" /></div>
                  <div className="flex-1 text-left"><div className="text-lg font-bold text-white">{a.name}</div><div className="h-4 mt-2 bg-[#18181b] rounded-full overflow-hidden"><div className={cn('h-full rounded-full', barColor)} style={{ width: `${pct}%` }} /></div></div>
                  <div className="text-lg font-bold text-white">{pct}%</div>
                </div>
              );
            })
          ) : (
            <div className="text-sm text-zinc-400 text-center py-4">No usage data yet</div>
          )}
        </div>
      </div>,
      <div key="5" className="bg-[#18181b] border border-zinc-800 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden text-white flex flex-col items-center">
        <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
          <div className="flex items-center gap-2"><Smartphone className="w-4 h-4 text-google-green" /><span>DEVICE BREAKDOWN</span></div>
          <span>Clarity.app</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-bold font-display text-white mb-8 text-center">Device Breakdown</h2>
        <div className="bg-[#27272a] rounded-3xl p-8 relative z-10 w-full max-w-md space-y-6 border border-zinc-700/50">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-3xl bg-[#18181b] flex items-center justify-center text-google-blue"><Smartphone className="w-6 h-6" /></div>
            <div className="flex-1 text-left"><div className="text-lg font-bold text-white">Desktop Applications</div><div className="h-4 mt-2 bg-[#18181b] rounded-full overflow-hidden"><div className="h-full bg-google-blue rounded-full" style={{ width: `${desktopSharePercent}%` }} /></div></div>
            <div className="text-lg font-bold text-white">{desktopSharePercent}%</div>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-3xl bg-[#18181b] flex items-center justify-center text-google-yellow"><Globe className="w-6 h-6" /></div>
            <div className="flex-1 text-left"><div className="text-lg font-bold text-white">Browser Activity</div><div className="h-4 mt-2 bg-[#18181b] rounded-full overflow-hidden"><div className="h-full bg-google-yellow rounded-full" style={{ width: `${browserSharePercent}%` }} /></div></div>
            <div className="text-lg font-bold text-white">{browserSharePercent}%</div>
          </div>
        </div>
      </div>,
      <div key="6" className="bg-[#18181b] border border-zinc-800 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden text-white flex flex-col items-center text-center">
        <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
          <div className="flex items-center gap-2"><AlertCircle className="w-4 h-4 text-google-red" /><span>GROWTH AREAS</span></div>
          <span>Clarity.app</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-bold font-display text-white mb-8 text-center">Areas to Improve</h2>
        <div className="bg-[#27272a] rounded-3xl p-8 relative z-10 w-full max-w-md space-y-6 border border-zinc-700/50">
          <div className="flex gap-4 text-left items-start">
            <div className="w-10 h-10 rounded-full bg-google-red/20 text-google-red flex items-center justify-center shrink-0"><AlertCircle className="w-5 h-5" /></div>
            <div>
              <div className="text-lg font-bold text-white mb-1">Daily Goal Adherence</div>
              <div className="text-sm text-zinc-400">
                {dailyStreak - daysUnderGoal > 0
                  ? `You went over your ${formatDuration(dailyGoalMs)} daily goal on ${dailyStreak - daysUnderGoal} of ${dailyStreak} tracked days.`
                  : `You stayed under your ${formatDuration(dailyGoalMs)} daily goal on every tracked day. Nice work!`}
              </div>
            </div>
          </div>
          <div className="flex gap-4 text-left items-start">
            <div className="w-10 h-10 rounded-full bg-google-yellow/20 text-google-yellow flex items-center justify-center shrink-0"><AlertCircle className="w-5 h-5" /></div>
            <div>
              <div className="text-lg font-bold text-white mb-1">Most Used App</div>
              <div className="text-sm text-zinc-400">
                {topApp
                  ? `${topApp.name} made up ${topAppPercent}% of your total tracked screen time.`
                  : 'No usage data yet to analyze.'}
              </div>
            </div>
          </div>
        </div>
      </div>,
    ];

    return slideContent[currentSlide];
  };

  if (isFreshInstall) {
    return (
      <PageTransition className="p-6 md:p-8 max-w-5xl mx-auto flex items-center justify-center min-h-[80vh]">
        <EmptyState 
          title="Welcome to Clarity"
          description="Data collection has started. Your monthly recap and trends will appear here soon."
          icon={<CalendarDays className="w-8 h-8 text-google-blue" />}
        />
      </PageTransition>
    );
  }

  return (
    <div className="h-full flex flex-col p-6 md:p-8 overflow-y-auto scrollbar-thin relative w-full">
      {hoveredDot && hoveredDot.value >= 0 && (
        <div
          className="fixed z-50 text-xs bg-bg border border-border rounded-xl px-3 py-1.5 shadow-lg text-text-main font-semibold flex items-center gap-2 pointer-events-none whitespace-nowrap"
          style={{ left: hoveredDot.x, top: hoveredDot.y - 10, transform: 'translate(-50%, -100%)' }}
        >
          <span className="font-bold text-google-blue">{hoveredDot.dateStr} ({hoveredDot.day}):</span>
          <span>{hoveredDot.hours}</span>
          <span className="text-text-muted font-mono">• Score: {hoveredDot.focus}</span>
        </div>
      )}
      <div className="max-w-7xl mx-auto w-full" ref={recapRef}>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-primary tracking-tight font-display">Insights</h1>
            {isFreshInstall && (
              <div className="mt-3 bg-surface border border-border rounded-2xl p-4 shadow-xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-google-blue/10 border border-google-blue/20 flex items-center justify-center text-google-blue shrink-0">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-text-main font-display">Fresh Installation State</h4>
                  <p className="text-[11px] text-text-muted mt-0.5">No monthly telemetry recorded yet. Live insights, streaks, and device breakdowns will aggregate as you use desktop apps.</p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-6 mt-4 border-b border-border">
              <button
                className={cn(
                  'pb-2 text-sm font-bold tracking-wide uppercase transition-all duration-300 relative cursor-pointer',
                  activeTab === 'usage' ? 'text-primary' : 'text-text-muted hover:text-text-main',
                )}
                onClick={() => setActiveTab('usage')}
              >
                Your usage
                {activeTab === 'usage' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />}
              </button>
              <button
                className={cn(
                  'pb-2 text-sm font-bold tracking-wide uppercase transition-all duration-300 relative cursor-pointer',
                  activeTab === 'profile' ? 'text-primary' : 'text-text-muted hover:text-text-main',
                )}
                onClick={() => setActiveTab('profile')}
              >
                Your persona
                {activeTab === 'profile' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />}
              </button>
              <button
                className={cn(
                  'pb-2 text-sm font-bold tracking-wide uppercase transition-all duration-300 relative cursor-pointer',
                  activeTab === 'trends' ? 'text-primary' : 'text-text-muted hover:text-text-main',
                )}
                onClick={() => setActiveTab('trends')}
              >
                Your trends
                {activeTab === 'trends' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenPdfPreview}
              disabled={isExporting}
              className="px-5 py-3 bg-primary hover:bg-primary/90 text-primary-text rounded-full shadow-xs transition-all duration-300 flex items-center justify-center gap-2 font-bold text-sm cursor-pointer"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <DownloadIcon className="w-4 h-4" />}
              <span className="whitespace-nowrap">{isExporting ? 'Preparing Preview...' : 'Export PDF'}</span>
            </button>
            <ShareButton onClick={() => setIsSharing(true)} />
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] as const }}
          >
            {activeTab === 'usage' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Highlights Card */}
            <div className="col-span-1 md:col-span-2 bg-surface border border-border rounded-3xl p-8 shadow-xs flex flex-col justify-between group">
              <h2 className="text-xl font-bold text-text-main mb-8 flex items-center gap-2 font-display">
                <Zap className="w-5 h-5 text-google-yellow" />
                Clarity Highlights
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10">
                <div className="flex flex-col">
                  <div className="text-4xl font-display text-text-main mb-1 font-bold">{dailyStreak} {dailyStreak === 1 ? 'Day' : 'Days'}</div>
                  <div className="text-xs font-bold tracking-widest text-text-muted uppercase">Daily Streak</div>
                </div>
                <div className="flex flex-col border-l border-border pl-6">
                  <div className="text-4xl font-display text-text-main mb-1 font-bold">{formatDuration(totalScreenTimeMs)}</div>
                  <div className="text-xs font-bold tracking-widest text-text-muted uppercase">Total Screen Time</div>
                </div>
                <div className="flex flex-col pt-6 border-t border-border">
                  <div className="text-4xl font-display text-text-main mb-1 font-bold">{formatDuration(averageDailyMs)}</div>
                  <div className="text-xs font-bold tracking-widest text-text-muted uppercase">Average Daily</div>
                </div>
                <div className="flex flex-col pt-6 border-t border-l border-border pl-6">
                  <div className="text-4xl font-display text-text-main mb-1 font-bold">{uniqueAppCount}</div>
                  <div className="text-xs font-bold tracking-widest text-text-muted uppercase">Apps Used</div>
                </div>
              </div>
            </div>

            {/* Days Under Goal Card */}
            <div className="bg-google-blue rounded-3xl p-8 relative overflow-hidden shadow-xs flex flex-col justify-between group text-white">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2" />
              <h2 className="text-xl font-bold text-white mb-6 relative z-10 flex items-center gap-2 font-display">
                <Award className="w-5 h-5" />
                Days Under Goal
              </h2>
              <div className="bg-surface rounded-3xl p-6 flex flex-col items-center justify-center relative z-10 shadow-xs border border-border">
                <div className="text-5xl font-display text-text-main font-bold mt-2 mb-2">{winRatePercent}%</div>
                <div className="text-[10px] font-bold tracking-widest text-text-muted uppercase">Of Tracked Days</div>
                <span className="mt-3 text-xs font-bold text-google-green bg-google-green/10 px-3 py-1 rounded-full border border-google-green/20">{daysUnderGoal}/{dailyStreak} Days</span>
              </div>
            </div>

            {/* Interactive Focus Activity Heatmap with Rich Tooltip & GitHub Legend Bar */}
            <div className="col-span-1 md:col-span-2 lg:col-span-2 bg-surface border border-border rounded-3xl p-8 shadow-xs group relative flex flex-col justify-between">
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-text-main relative z-10 flex items-center gap-2 font-display">
                      <CalendarDays className="w-5 h-5 text-google-blue" />
                      Your Focus Activity
                    </h2>
                    <p className="text-xs text-text-muted font-medium mt-0.5">
                      {heatmapData.filter(d => d.value >= 0).length} focus days tracked in {selectedYear}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {[today.getFullYear(), today.getFullYear() - 1, today.getFullYear() - 2].map((yr) => (
                      <button
                        key={yr}
                        onClick={() => setSelectedYear(yr)}
                        className={cn(
                          'text-xs font-bold px-3 py-1 rounded-lg shadow-xs transition-colors cursor-pointer',
                          selectedYear === yr
                            ? 'bg-google-blue text-white'
                            : 'bg-bg border border-border text-text-muted hover:text-text-main'
                        )}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative z-10 overflow-x-auto pb-4 px-2 -mx-2 scrollbar-thin">
                  <div className="flex gap-0.75 min-w-max pt-2">
                    <div className="flex flex-col justify-between text-[9px] text-text-muted font-medium pr-1.5 mt-5 py-px" style={{ height: `${7 * 14 + 6 * 3}px` }}>
                      <span>Mon</span>
                      <span>Tue</span>
                      <span>Wed</span>
                      <span>Thu</span>
                      <span>Fri</span>
                      <span>Sat</span>
                      <span>Sun</span>
                    </div>
                    <div className="flex flex-col flex-1">
                      {/* Dynamic month labels */}
                      <div className="flex text-[10px] text-text-muted font-medium mb-1.5 font-mono relative" style={{ height: '16px' }}>
                        {monthLabels.map((ml) => (
                          <span
                            key={ml.label}
                            className="absolute"
                            style={{ left: `${ml.weekIndex * 17}px` }}
                          >
                            {ml.label}
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-0.75">
                        {Array.from({ length: totalWeeks }).map((_, weekIndex) => (
                          <div key={weekIndex} className="flex flex-col gap-0.75">
                            {Array.from({ length: 7 }).map((_, dayIndex) => {
                              const item = heatmapData[weekIndex * 7 + dayIndex];
                              if (!item) return <div key={dayIndex} className="w-3.5 h-3.5" />;
                              
                              const isToday = item.dateStr === todayStr;
                              const isEmpty = item.value === -1;
                              const opacityMap: Record<number, string> = { 0: 'opacity-10', 1: 'opacity-30', 2: 'opacity-60', 3: 'opacity-100' };
                              
                              return (
                                <div
                                  key={dayIndex}
                                  onMouseEnter={(e) => {
                                    if (isEmpty) return;
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    setHoveredDot({ ...item, x: rect.left + rect.width / 2, y: rect.top });
                                  }}
                                  onMouseLeave={() => setHoveredDot(null)}
                                  className={cn(
                                    'w-3.5 h-3.5 rounded-sm transition-transform',
                                    isEmpty
                                      ? 'bg-border/30'
                                      : `bg-google-blue ${opacityMap[item.value]} cursor-pointer hover:scale-125 hover:z-20`,
                                    isToday && !isEmpty && 'ring-2 ring-google-blue ring-offset-1 ring-offset-surface'
                                  )}
                                />
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Heatmap Legend Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-text-muted mt-4 pt-4 border-t border-border font-medium gap-3">
                <div className="flex items-center gap-2">
                  <span>Less</span>
                  <div className="flex gap-1.5 items-center">
                    <div className="w-3 h-3 rounded-sm bg-google-blue opacity-10" />
                    <div className="w-3 h-3 rounded-sm bg-google-blue opacity-30" />
                    <div className="w-3 h-3 rounded-sm bg-google-blue opacity-60" />
                    <div className="w-3 h-3 rounded-sm bg-google-blue opacity-100" />
                  </div>
                  <span>More</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-sm bg-google-blue ring-2 ring-google-blue ring-offset-1 ring-offset-surface" />
                  <span>Today</span>
                </div>
              </div>
            </div>

            {/* Top Apps by Share */}
            <div className="bg-surface border border-border rounded-3xl p-8 shadow-xs">
              <div className="flex items-center gap-2 mb-6">
                <TrendingUp className="w-5 h-5 text-google-blue" />
                <h2 className="text-xl font-bold text-text-main font-display">Top Apps by Share</h2>
              </div>
              {topAppsList.length > 0 ? (
                <div className="space-y-6">
                  {topAppsList.slice(0, 3).map((a, i) => {
                    const pct = totalScreenTimeMs > 0 ? Math.round((a.ms / totalScreenTimeMs) * 100) : 0;
                    const color = [
                      { text: 'text-google-blue', bg: 'bg-google-blue' },
                      { text: 'text-google-yellow', bg: 'bg-google-yellow' },
                      { text: 'text-google-red', bg: 'bg-google-red' },
                    ][i];
                    return (
                      <div key={a.name}>
                        <div className="flex items-center justify-between text-sm font-bold text-text-main mb-2">
                          <span>{a.name}</span><span className={cn(color.text, 'font-mono')}>{pct}%</span>
                        </div>
                        <div className="h-3 rounded-full bg-bg overflow-hidden border border-border">
                          <div className={cn('h-full rounded-full', color.bg)} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-sm text-text-muted font-medium">No usage data yet</div>
              )}
            </div>
          </div>
        ) : activeTab === 'profile' ? (
          <div className="space-y-6">
            {/* Desktop Focus Persona Hero Card */}
            <div className="bg-surface border border-border rounded-3xl p-8 shadow-xs relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div className="max-w-2xl relative z-10">
                <span className="text-[10px] font-bold tracking-widest uppercase text-google-blue">USAGE SUMMARY</span>
                <h2 className="text-3xl md:text-4xl font-display text-text-main font-bold mt-1 mb-3">{topApp ? topApp.name : 'Getting Started'}</h2>
                <p className="text-sm text-text-muted leading-relaxed">
                  {topApp
                    ? `${topApp.name} is your most-used app, accounting for ${topAppPercent}% of your ${formatDuration(totalScreenTimeMs)} total tracked screen time across ${uniqueAppCount} unique apps over ${dailyStreak} tracked day${dailyStreak === 1 ? '' : 's'}.`
                    : 'Once Clarity has tracked some activity, a summary of your usage will show up here.'}
                </p>
              </div>
              <div className="w-24 h-24 rounded-2xl bg-google-blue/10 border border-google-blue/20 flex items-center justify-center shrink-0">
                <Zap className="w-12 h-12 text-google-blue" />
              </div>
            </div>

            {/* Grid of Persona Productivity Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-surface border border-border rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                <h3 className="text-2xl font-display text-text-main font-bold">{formatDuration(averageDailyMs)}</h3>
                <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase mt-6">AVERAGE DAILY TIME</span>
              </div>

              <div className="bg-surface border border-border rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                <h3 className="text-2xl font-display text-google-blue font-bold">{topApp ? topApp.name : '—'}</h3>
                <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase mt-6">
                  {topApp ? `PRIMARY WORKSPACE TOOL (${topAppPercent}%)` : 'PRIMARY WORKSPACE TOOL'}
                </span>
              </div>

              <div className="bg-surface border border-border rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                <h3 className="text-2xl font-display text-google-green font-bold">{uniqueAppCount}</h3>
                <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase mt-6">UNIQUE APPS TRACKED</span>
              </div>

              {/* Top App Card */}
              <div className="col-span-1 md:col-span-2 lg:col-span-3 bg-surface border border-border rounded-3xl p-8 shadow-xs flex flex-col md:flex-row items-start gap-6">
                <div className="w-12 h-12 rounded-2xl bg-google-blue/15 flex items-center justify-center shrink-0 text-google-blue">
                  <Code className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <span className="text-[10px] font-bold tracking-widest text-text-muted uppercase">WHERE YOU SPEND THE MOST TIME</span>
                  <h3 className="text-2xl font-display text-text-main font-bold mt-1 mb-2">{topApp ? topApp.name : 'No telemetry yet'}</h3>
                  <p className="text-sm text-text-muted leading-relaxed">
                    {topApp
                      ? `${topApp.name} accounts for ${formatDuration(topApp.ms)} (${topAppPercent}%) of your tracked screen time across ${dailyStreak} tracked day${dailyStreak === 1 ? '' : 's'}.`
                      : 'Once Clarity has tracked some activity, your most-used app will show up here.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-surface border border-border rounded-3xl p-6 shadow-xs">
              <div className="flex items-center gap-2 text-text-muted mb-3">
                <Layers className="w-4 h-4 text-google-blue" />
                <h3 className="text-sm font-bold uppercase tracking-wide">Days Under Goal</h3>
              </div>
              <div className="text-4xl font-display text-text-main font-bold">{winRatePercent}%</div>
              <div className="mt-4 text-xs text-text-muted font-bold">{daysUnderGoal} of {dailyStreak} tracked days under your daily goal</div>
            </div>
            <div className="bg-surface border border-border rounded-3xl p-6 shadow-xs">
              <div className="flex items-center gap-2 text-text-muted mb-3">
                <Globe className="w-4 h-4 text-google-green" />
                <h3 className="text-sm font-bold uppercase tracking-wide">Top App Share</h3>
              </div>
              <div className="text-4xl font-display text-text-main font-bold">{topApp ? `${topAppPercent}%` : '—'}</div>
              <div className="mt-4 text-xs text-text-muted font-bold">{topApp ? `${topApp.name} of total tracked time` : 'No usage data yet'}</div>
            </div>
            <div className="bg-surface border border-border rounded-3xl p-6 shadow-xs">
              <div className="flex items-center gap-2 text-text-muted mb-3">
                <AlertCircle className="w-4 h-4 text-google-red" />
                <h3 className="text-sm font-bold uppercase tracking-wide">Average Daily Time</h3>
              </div>
              <div className="text-4xl font-display text-text-main font-bold">{formatDuration(averageDailyMs)}</div>
              <div className="mt-4 text-xs text-text-muted font-bold">Across {dailyStreak} tracked day{dailyStreak === 1 ? '' : 's'}</div>
            </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {isSharing && (
        <div className="fixed inset-0 z-50 bg-bg/90 backdrop-blur-md flex items-center justify-center">
          <div className="w-full max-w-4xl px-8 flex items-center gap-8 relative">
            <button
              onClick={prevSlide}
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all duration-300 text-white shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <div className="flex-1 relative aspect-4/3 max-h-[70vh] flex items-center justify-center">
              <div ref={cardRef} className="w-full max-w-2xl mx-auto">
                {renderShareSlide()}
              </div>
            </div>

            <button
              onClick={nextSlide}
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all duration-300 text-white shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>

            <div className="absolute -bottom-20 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-[#1e1e20] rounded-full p-2 shadow-2xl border border-zinc-700">
              <button onClick={handleCopyImage} className="flex items-center gap-2 px-6 py-3 hover:bg-zinc-800 rounded-full transition-all duration-300 text-white font-bold text-sm cursor-pointer">
                {copied ? <Check className="w-4 h-4 text-google-green" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied image!' : 'Copy image'}
              </button>
              <div className="w-px h-8 bg-zinc-700 mx-1" />
              <button onClick={handleDownloadImage} className="p-3 hover:bg-zinc-800 rounded-full transition-all duration-300 text-white cursor-pointer" title="Download Slide PNG">
                <Download className="w-5 h-5" />
              </button>
              <button onClick={() => setIsSharing(false)} className="p-3 hover:bg-zinc-800 rounded-full transition-all duration-300 text-white ml-2 bg-zinc-900 cursor-pointer" title="Close">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="absolute -bottom-27.5 left-1/2 -translate-x-1/2 flex items-center gap-2">
              {CARDS.map((_, index) => (
                <div key={index} className={cn('h-1.5 rounded-full transition-all', index === currentSlide ? 'w-8 bg-white' : 'w-2 bg-white/30')} />
              ))}
            </div>
          </div>
        </div>
      )}

      {showPdfModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 md:p-8 animate-fadeIn">
          <div className="bg-surface border border-border rounded-3xl shadow-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-border flex justify-between items-center bg-bg">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-google-blue/10 text-google-blue">
                  <DownloadIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-text-main font-display leading-tight">Monthly Insights PDF Report Preview</h3>
                  <p className="text-xs text-text-muted font-medium">A4 Landscape • 1-Page Printable Layout</p>
                </div>
              </div>
              <button 
                onClick={() => setShowPdfModal(false)}
                className="p-2 rounded-xl hover:bg-surface-hover text-text-muted hover:text-text-main transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Preview Container */}
            <div className="p-6 overflow-y-auto flex-1 bg-bg/50 flex justify-center items-center">
              {pdfPreviewDataUrl ? (
                <div className="border border-border rounded-2xl shadow-xl overflow-hidden max-w-4xl w-full bg-surface" style={{ height: '60vh' }}>
                  <iframe src={pdfPreviewDataUrl} title="PDF Report Preview" className="w-full h-full border-0" />
                </div>
              ) : (
                <div className="flex items-center gap-3 py-12 text-text-muted font-semibold">
                  <Loader2 className="w-6 h-6 animate-spin text-google-blue" />
                  Generating PDF preview...
                </div>
              )}
            </div>

            {/* Modal Footer Controls */}
            <div className="p-4 border-t border-border flex justify-end gap-3 bg-surface">
              <button 
                onClick={() => setShowPdfModal(false)}
                className="px-5 py-2.5 rounded-xl border border-border text-xs font-bold text-text-main hover:bg-surface-hover transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={handleDownloadPdf}
                className="px-6 py-2.5 rounded-xl bg-google-blue hover:bg-[#1a73e8] text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download PDF (.pdf)
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-surface border border-border text-text-main px-6 py-3 rounded-full shadow-2xl font-bold text-sm z-100">
          {toast}
        </div>
      )}
    </div>
  );
}
