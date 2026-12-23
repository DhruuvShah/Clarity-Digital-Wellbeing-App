import { Button } from '../components/Button'
import { lastMonth } from '../lib/period'
import { ActivityChart } from '../components/ActivityChart'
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
  return <Button className="tool" aria-label="Share review" onClick={onClick}><Upload/></Button>
}

const CARDS = [
  { id: 'highlights', label: 'Last 30 days' },
  { id: 'score', label: 'Daily Average' },
  { id: 'activity', label: 'Focus Activity' },
  { id: 'streak', label: 'Days tracked' },
  { id: 'where', label: 'Where you Focus' },
  { id: 'breakdown', label: 'Device Breakdown' },
  { id: 'alerts', label: 'Areas to Improve' },
];

export function MonthlyRecap() {
  const { data } = useHistoricalData();
  const history = data.filter(d=>d.totalTimeMs > 0);
  const [dailyGoalMs] = useDailyGoal();
  const isFreshInstall = history.length === 0 || history.every((h) => h.apps.length === 0);

  // Real aggregates derived from tracked history, replacing what used to
  // be hardcoded placeholder numbers throughout this page.
  const totalScreenTimeMs = history.reduce((sum, d) => sum + d.totalTimeMs, 0);
  const uniqueAppCount = new Set(history.flatMap((d) => d.apps.filter(a=>a.timeSpentMs>0).map((a) => a.id))).size;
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

  // Use one clock for both sides of this comparison.
  const browserTimeMs = history.reduce((total,day)=>total+day.apps
    .filter(a=>['chrome','msedge','firefox','brave','opera','vivaldi'].includes(a.id))
    .reduce((sum,a)=>sum+a.timeSpentMs,0),0)
  const browserSharePercent = totalScreenTimeMs > 0 ? Math.min(100, Math.round((browserTimeMs / totalScreenTimeMs) * 100)) : 0;
  const desktopSharePercent = totalScreenTimeMs > 0 ? 100 - browserSharePercent : 0;

  const [activeTab, setActiveTab] = useState<'usage' | 'profile' | 'trends'>('usage');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isSharing, setIsSharing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [showPdfModal, setShowPdfModal] = useState(false);
  const [pdfPreviewDataUrl, setPdfPreviewDataUrl] = useState<string | null>(null);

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
    const blue = '#ff632e';
    const green = '#7c9c85';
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
    pdf.text('Takt — 30-day Focus Report', 12, 14);
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.text(reportMonth, w - 12, 14, { align: 'right' });

    // Subtitle line
    pdf.setFontSize(8);
    pdf.setTextColor(textMuted);
    pdf.text(`Generated ${reportDate} • Takt`, 12, 30);

    // Section 1: Highlights row
    const highlightY = 38;
    const highlights = [
      { label: 'TOP APP', value: topApp ? topApp.name : '—', sub: topApp ? `${topAppPercent}% of tracked time` : 'No data yet', color: blue },
      { label: 'TRACKED DAYS', value: `${dailyStreak} ${dailyStreak === 1 ? 'Day' : 'Days'}`, sub: 'Days tracked', color: green },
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

    // Section 4: Top applications (bottom)
    const trendsY = 152;
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(textMain);
    pdf.text('Top applications', 12, trendsY);

    const trendColors = [blue, '#fbbc04', '#dc493e'];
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
    pdf.text('Takt — Desktop Digital Wellbeing • Last 30 days', w / 2, h - 8, { align: 'center' });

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
      pdf.save(`takt-focus-report-${new Date().toISOString().slice(0, 10)}.pdf`);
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
      link.download = `takt-recap-slide-${currentSlide + 1}.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      showToast('Download failed');
    }
  }, [currentSlide]);

  const nextSlide = () => setCurrentSlide((value) => (value + 1) % CARDS.length);
  const prevSlide = () => setCurrentSlide((value) => (value - 1 + CARDS.length) % CARDS.length);

  const [selectedDay,selectDay]=useState(0)
  const days=lastMonth(data)

  const renderShareSlide = () => {
    const slideContent = [
      <div key="0" className="bg-[#18181b] border border-zinc-800 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden text-white flex flex-col items-center">
        <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
          <div className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-google-blue" /><span>MONTHLY HIGHLIGHTS</span></div>
          <span>Takt</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-bold font-display text-white mb-8 text-center">Last 30 days</h2>
        <div className="grid grid-cols-2 gap-4 w-full max-w-md">
          <div className="bg-[#27272a] rounded-3xl p-6 text-center border border-zinc-700/50"><div className="text-4xl md:text-5xl font-display font-bold text-white mb-2">{formatDuration(totalScreenTimeMs)}</div><div className="text-xs font-bold tracking-widest text-zinc-400 uppercase">Total Screen Time</div></div>
          <div className="bg-[#27272a] rounded-3xl p-6 text-center border border-zinc-700/50"><div className="text-4xl md:text-5xl font-display font-bold text-white mb-2">{uniqueAppCount}</div><div className="text-xs font-bold tracking-widest text-zinc-400 uppercase">Apps Used</div></div>
        </div>
      </div>,
      <div key="1" className="bg-[#18181b] border border-zinc-800 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden text-white flex flex-col justify-between items-center text-center">
        <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
          <div className="flex items-center gap-2"><Award className="w-4 h-4 text-google-blue" /><span>DAILY AVERAGE</span></div>
          <span>Takt</span>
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
          <span>Takt</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-bold font-display text-white mb-8 text-center">Your Focus Activity</h2>
        <div className="share-days">{days.slice().reverse().map(d=>
          <div key={d.date} style={{opacity:d.totalTimeMs ? .3+.7*Math.min(1,d.totalTimeMs/dailyGoalMs) : .12}}>
            {d.fullDate.getDate()}
          </div>)}</div>
        <p className="mt-4">Last 30 days · {dailyStreak} tracked</p>
      </div>,
      <div key="3" className="bg-[#18181b] border border-zinc-800 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden text-white flex flex-col justify-between items-center text-center">
        <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
          <div className="flex items-center gap-2"><Flame className="w-4 h-4 text-google-yellow" /><span>FOCUS STREAK</span></div>
          <span>Takt</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-bold font-display text-white mb-8">Days tracked</h2>
        <div className="bg-[#27272a] rounded-3xl p-10 relative z-10 w-full max-w-md border border-zinc-700/50">
          <div className="text-7xl font-display font-bold text-google-yellow mb-2">{dailyStreak}</div>
          <div className="text-sm font-bold tracking-widest text-zinc-400 uppercase">Days Tracked</div>
        </div>
      </div>,
      <div key="4" className="bg-[#18181b] border border-zinc-800 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden text-white flex flex-col items-center">
        <div className="w-full flex items-center justify-between opacity-70 text-xs font-bold tracking-wider mb-6">
          <div className="flex items-center gap-2"><Code className="w-4 h-4 text-google-blue" /><span>CATEGORY BREAKDOWN</span></div>
          <span>Takt</span>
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
          <span>Takt</span>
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
          <span>Takt</span>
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
          title="Your 30-day review"
          description="Use another app for a few seconds. Your first comparison will appear here as activity arrives."
          icon={<CalendarDays className="w-8 h-8 text-google-blue" />}
        />
      </PageTransition>
    );
  }

  return (
    <div className="overview review relative w-full">
      <div className="max-w-7xl mx-auto w-full" ref={recapRef}>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-text-main tracking-tight font-display">Review</h1>
            <div className="flex items-center gap-6 mt-4 border-b border-border">
              <Button
                className={cn(
                  'pb-2 text-sm font-bold tracking-wide uppercase transition-all duration-300 relative cursor-pointer',
                  activeTab === 'usage' ? 'text-primary' : 'text-text-muted hover:text-text-main',
                )}
                onClick={() => setActiveTab('usage')}
              >
                Activity
                {activeTab === 'usage' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />}
              </Button>
              <Button
                className={cn(
                  'pb-2 text-sm font-bold tracking-wide uppercase transition-all duration-300 relative cursor-pointer',
                  activeTab === 'profile' ? 'text-primary' : 'text-text-muted hover:text-text-main',
                )}
                onClick={() => setActiveTab('profile')}
              >
                Patterns
                {activeTab === 'profile' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />}
              </Button>
              <Button
                className={cn(
                  'pb-2 text-sm font-bold tracking-wide uppercase transition-all duration-300 relative cursor-pointer',
                  activeTab === 'trends' ? 'text-primary' : 'text-text-muted hover:text-text-main',
                )}
                onClick={() => setActiveTab('trends')}
              >
                Trends
                {activeTab === 'trends' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />}
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handleOpenPdfPreview}
              disabled={isExporting}
              className="px-5 py-3 bg-primary hover:bg-primary/90 text-primary-text rounded-full shadow-xs transition-all duration-300 flex items-center justify-center gap-2 font-bold text-sm cursor-pointer"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <DownloadIcon className="w-4 h-4" />}
              <span className="whitespace-nowrap">{isExporting ? 'Preparing Preview...' : 'Export PDF'}</span>
            </Button>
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
                Last 30 days
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10">
                <div className="flex flex-col">
                  <div className="text-4xl font-display text-text-main mb-1 font-bold">{dailyStreak} {dailyStreak === 1 ? 'Day' : 'Days'}</div>
                  <div className="text-xs font-bold tracking-widest text-text-muted uppercase">Days tracked</div>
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

            <div className="panel review-goal">
              <h2>Days within goal <Award/></h2>
              <strong>{winRatePercent}%</strong>
              <div className="meter"><i style={{width:winRatePercent+'%'}}/></div>
              <p>{daysUnderGoal} of {dailyStreak} tracked days</p>
            </div>
            <div className="panel col-span-1 md:col-span-2">
              <ActivityChart days={days} index={selectedDay} select={selectDay} initialPeriod="30D"/>
            </div>
            {/* Top applications */}
            <div className="bg-surface border border-border rounded-3xl p-8 shadow-xs">
              <div className="flex items-center gap-2 mb-6">
                <TrendingUp className="w-5 h-5 text-google-blue" />
                <h2 className="text-xl font-bold text-text-main font-display">Top applications</h2>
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
                    : 'Once Takt has tracked some activity, a summary of your usage will show up here.'}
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
                      : 'Once Takt has tracked some activity, your most-used app will show up here.'}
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
            <Button
              onClick={prevSlide}
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all duration-300 text-white shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </Button>

            <div className="flex-1 relative aspect-4/3 max-h-[70vh] flex items-center justify-center">
              <div ref={cardRef} className="w-full max-w-2xl mx-auto">
                {renderShareSlide()}
              </div>
            </div>

            <Button
              onClick={nextSlide}
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all duration-300 text-white shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </Button>

            <div className="absolute -bottom-20 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-[#1e1e20] rounded-full p-2 shadow-2xl border border-zinc-700">
              <Button onClick={handleCopyImage} className="flex items-center gap-2 px-6 py-3 hover:bg-zinc-800 rounded-full transition-all duration-300 text-white font-bold text-sm cursor-pointer">
                {copied ? <Check className="w-4 h-4 text-google-green" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied image!' : 'Copy image'}
              </Button>
              <div className="w-px h-8 bg-zinc-700 mx-1" />
              <Button onClick={handleDownloadImage} className="p-3 hover:bg-zinc-800 rounded-full transition-all duration-300 text-white cursor-pointer" title="Download Slide PNG">
                <Download className="w-5 h-5" />
              </Button>
              <Button onClick={() => setIsSharing(false)} className="p-3 hover:bg-zinc-800 rounded-full transition-all duration-300 text-white ml-2 bg-zinc-900 cursor-pointer" title="Close">
                <X className="w-5 h-5" />
              </Button>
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
              <Button
                onClick={() => setShowPdfModal(false)}
                className="p-2 rounded-xl hover:bg-surface-hover text-text-muted hover:text-text-main transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </Button>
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
              <Button
                onClick={() => setShowPdfModal(false)}
                className="px-5 py-2.5 rounded-xl border border-border text-xs font-bold text-text-main hover:bg-surface-hover transition-colors cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                onClick={handleDownloadPdf}
                className="px-6 py-2.5 rounded-xl bg-google-blue hover:bg-[#fb5d27] text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download PDF (.pdf)
              </Button>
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
