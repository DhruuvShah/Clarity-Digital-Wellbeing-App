import { Lens } from '../components/Lens'
import { Button } from '../components/Button'
import { ActivityChart } from '../components/ActivityChart'
import { lastMonth } from '../lib/period'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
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
  const { data: history, loading, error } = useHistoricalData();
  const { webLimits } = useAppLimits();
  const [selectedApp, setSelectedApp] = useState<AppUsage | null>(null);
  const [index,select] = useState(0)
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

  if (error) return <div className="p-8" role="alert">Cannot load website activity. Retrying…</div>

  const days=lastMonth(history,true)
  const todayData=days[index]
  const browsers = todayData.apps.filter((a) => a.tabs && a.tabs.length > 0);
  const allTabs = browsers.flatMap((b) => (b.tabs || []).map(tab => ({...tab,browser:b})));
  const sortedTabs = [...allTabs].sort((a, b) => b.timeSpentMs - a.timeSpentMs);
  const totalWebTime = allTabs.reduce((acc, tab) => acc + tab.timeSpentMs, 0);

  return (
    <PageTransition className="overview web-page">
      <header className="page-head">
        <h1>Web activity</h1>
        <Link to="/architecture" className="chip"><Lens strength={6}/>Connect browser</Link>
        <Button className="tool" disabled={isClearing} title="Clear all website history" onClick={handleClearWebActivity}><RotateCcw/></Button>
      </header>
      <div className="panel web-chart">
        <div><span className="kicker">{index?format(todayData.fullDate,'EEEE, MMM d'):'Today'}</span>
          <strong>{formatDuration(totalWebTime)}</strong>
          <p>{new Set(allTabs.map(t=>t.url)).size} websites · {formatDataSize(allTabs.reduce((n,t)=>n+(t.dataUsageBytes||0),0))} estimated</p>
          <p>{Object.keys(webLimits).length} website limits</p>
        </div>
        <ActivityChart days={days} index={index} select={select} web/>
      </div>
      {allTabs.length === 0 && (
        <div className="py-8">
          <EmptyState 
            title="No website activity for this day"
            description="Open the Takt extension in Chrome or Edge, then spend a minute on a website."
            icon={<Globe className="w-8 h-8 text-google-blue" />}
          />
        </div>
      )}

      {allTabs.length > 0 && (
      <>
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
              Time by website
            </h3>
          </div>
          <span className="text-xs text-text-muted font-medium">
            Click domain for details
          </span>
        </div>

        <div className="space-y-2">
          {sortedTabs.map((tab, i) => {
            const domainLimit = webLimits[tab.url];
            const percent = domainLimit ? Math.min(100, (tab.timeSpentMs / domainLimit) * 100) : (tab.timeSpentMs / Math.max(1,totalWebTime)) * 100;
            const isExceeded = domainLimit && tab.timeSpentMs > domainLimit;

            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, delay: Math.min(i,6) * 0.035 }}
                onClick={() => {
                  const app = tab.browser;
                  if (app) {
                    setSelectedApp({ ...app, tabs: [tab] });
                  }
                }}
                className="p-3.5 rounded-2xl border border-border hover:bg-surface-hover cursor-pointer transition-colors space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <AppIcon src="" name={tab.name} size="md" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-text-main">{tab.name}</span>
                        {domainLimit && (
                          <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider border", isExceeded ? "bg-google-red/10 text-google-red border-google-red/20" : "bg-google-blue/10 text-google-blue border-google-blue/20")}>
                            {isExceeded ? 'Quota Exceeded' : `${formatDuration(domainLimit)} Limit`}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-text-muted font-mono">{tab.browser.name}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-text-main">{formatDuration(tab.timeSpentMs)}</div>
                    {tab.dataUsageBytes ? (
                      <div className="text-xs text-google-blue font-bold">{formatDataSize(tab.dataUsageBytes)} estimated</div>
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
      <NetworkUsagePieChart apps={todayData.apps} />
      {selectedApp && (
        <AppDetailModal
          app={selectedApp}
          initialDate={todayData.date}
          history={history}
          onClose={() => setSelectedApp(null)}
        />
      )}
    </PageTransition>
  );
}
