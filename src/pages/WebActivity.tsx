import { useState } from "react";
import { PageTransition } from '../components/PageTransition';
import { formatDuration, formatDataSize } from "../lib/data";
import { useHistoricalData, resetWebActivityData } from "../lib/db";
import { useAppLimits } from "../hooks/useAppLimits";
import { AppUsage } from "../lib/types";
import { Globe, ShieldCheck, Clock, Layers, RotateCcw } from "lucide-react";
import { AppIcon } from "../components/AppIcon";
import { AppDetailModal } from "../components/AppDetailModal";
import { EmptyState } from "../components/EmptyState";
import { NetworkUsagePieChart } from "../components/NetworkUsagePieChart";
import { motion } from "motion/react";
import { cn } from "../lib/utils";
import { staggerContainer, fadeUpItem } from "../lib/motionVariants";

const containerVariants = staggerContainer(0.08);
const itemVariants = fadeUpItem(12, 0.25);

export function WebActivity() {
  const { data: history, loading } = useHistoricalData();
  const { webLimits } = useAppLimits();
  const [selectedApp, setSelectedApp] = useState<AppUsage | null>(null);
  const [isClearing, setIsClearing] = useState(false);

  const handleClearWebActivity = async () => {
    if (!window.confirm('This clears all tracked browser domain/site data (not your desktop app screen time). Continue?')) {
      return;
    }
    setIsClearing(true);
    try {
      await resetWebActivityData();
    } catch (err) {
      console.error('Failed to clear web activity', err);
      window.alert('Failed to clear web activity data. Please check your connection and try again.');
    } finally {
      setIsClearing(false);
    }
  };

  if (loading) {
    return (
      <PageTransition className="p-8 flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-google-blue border-t-transparent rounded-full animate-spin" />
      </PageTransition>
    );
  }

  if (history.length === 0) {
    return (
      <PageTransition className="p-6 md:p-8 max-w-5xl mx-auto flex items-center justify-center min-h-[80vh]">
        <EmptyState 
          title="Welcome to Clarity"
          description="Data collection has started. Your web activity insights will appear here soon."
          icon={<Globe className="w-8 h-8 text-google-blue" />}
        />
      </PageTransition>
    );
  }

  const todayData = history.length > 0 ? history[history.length - 1] : { apps: [] };
  const browsers = todayData.apps.filter((a) => a.tabs && a.tabs.length > 0);
  const allTabs = browsers.flatMap((b) => b.tabs || []);
  const sortedTabs = [...allTabs].sort((a, b) => b.timeSpentMs - a.timeSpentMs);
  const totalWebTime = allTabs.reduce((acc, tab) => acc + tab.timeSpentMs, 0);

  return (
    <PageTransition className="p-6 md:p-8 space-y-6 max-w-5xl mx-auto">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text-main tracking-tight font-display">
            Web Activity
          </h2>
          <p className="text-text-muted mt-1 font-medium text-xs">
            Detailed breakdown of your browser usage and active domains.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-2 px-3.5 py-1.5 bg-google-green/10 text-google-green rounded-full border border-google-green/20 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            100% Local & Private
          </div>
          <button
            onClick={handleClearWebActivity}
            disabled={isClearing}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-surface hover:bg-surface-hover border border-border rounded-full text-xs font-bold text-text-muted hover:text-text-main transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            title="Clear all tracked browser domain data"
          >
            <RotateCcw className={cn('w-3.5 h-3.5', isClearing && 'animate-spin')} />
            {isClearing ? 'Clearing...' : 'Clear Web Activity'}
          </button>
        </div>
      </header>

      <NetworkUsagePieChart apps={todayData.apps} />

      {allTabs.length === 0 && (
        <div className="py-8">
          <EmptyState 
            title="No web domain telemetry"
            description="Use the app for a while and then your data will get generated. Currently no data."
            icon={<Globe className="w-8 h-8 text-google-blue" />}
          />
        </div>
      )}

      {allTabs.length > 0 && (
      <>
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 gap-5"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-5 shadow-xs transition-all duration-200">
          <div className="flex items-center gap-2 text-text-muted mb-2">
            <Clock className="w-4 h-4 text-google-blue" />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              Time in Browser
            </h3>
          </div>
          <div className="text-3xl font-bold font-display text-text-main">
            {formatDuration(totalWebTime)}
          </div>
          <div className="mt-3 text-xs text-text-muted font-medium">
            Total time spent on websites today
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="bg-surface border border-border rounded-2xl p-5 shadow-xs transition-all duration-200">
          <div className="flex items-center gap-2 text-text-muted mb-2">
            <Layers className="w-4 h-4 text-google-red" />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              Active Domain Limits
            </h3>
          </div>
          <div className="text-3xl font-bold font-display text-text-main">
            {Object.keys(webLimits).length}
          </div>
          <div className="mt-3 text-xs text-text-muted font-medium">
            Configured website daily quotas
          </div>
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.15 }}
        className="bg-surface border border-border rounded-2xl p-5 shadow-xs transition-all duration-200"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-google-blue" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-main font-display">
              Most Visited Sites
            </h3>
          </div>
          <span className="text-xs text-text-muted font-medium">
            Click domain for details
          </span>
        </div>

        <div className="space-y-2">
          {sortedTabs.map((tab, i) => {
            const domainLimit = webLimits[tab.url];
            const percent = domainLimit ? Math.min(100, (tab.timeSpentMs / domainLimit) * 100) : (tab.timeSpentMs / totalWebTime) * 100;
            const isExceeded = domainLimit && tab.timeSpentMs > domainLimit;

            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, delay: i * 0.04 }}
                onClick={() => {
                  const app = todayData.apps.find((entry) => entry.tabs?.some((browserTab) => browserTab.url === tab.url));
                  if (app) {
                    setSelectedApp({ ...app, tabs: [tab] });
                  }
                }}
                className="p-3.5 rounded-2xl border border-border hover:bg-surface-hover cursor-pointer transition-colors space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <AppIcon src={tab.iconUrl || `https://www.google.com/s2/favicons?domain=${encodeURIComponent(tab.url)}&sz=64`} name={tab.name} size="md" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-text-main">{tab.name}</span>
                        {domainLimit && (
                          <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider border", isExceeded ? "bg-google-red/10 text-google-red border-google-red/20" : "bg-google-blue/10 text-google-blue border-google-blue/20")}>
                            {isExceeded ? 'Quota Exceeded' : `${formatDuration(domainLimit)} Limit`}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-text-muted font-mono">{tab.url}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-text-main">{formatDuration(tab.timeSpentMs)}</div>
                    {tab.dataUsageBytes ? (
                      <div className="text-xs text-google-blue font-bold">{formatDataSize(tab.dataUsageBytes)} used</div>
                    ) : (
                      <div className="text-xs text-text-muted font-medium">No data usage yet</div>
                    )}
                  </div>
                </div>

                <div className="w-full bg-bg h-1.5 rounded-full overflow-hidden">
                  <div
                    className={cn("h-full rounded-full transition-all duration-300", domainLimit ? (isExceeded ? "bg-google-red" : "bg-google-blue") : "bg-google-blue/40")}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
      </>
      )}
      {selectedApp && (
        <AppDetailModal
          app={selectedApp}
          history={history}
          onClose={() => setSelectedApp(null)}
        />
      )}
    </PageTransition>
  );
}
