import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AppUsage } from '../lib/types';

function GeminiSparkleIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="gemini-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="35%" stopColor="#9B51E0" />
          <stop offset="65%" stopColor="#EA4335" />
          <stop offset="85%" stopColor="#FBBC05" />
          <stop offset="100%" stopColor="#34A853" />
        </linearGradient>
      </defs>
      <path
        d="M12 2C12 7.52285 7.52285 12 2 12C7.52285 12 12 16.4771 12 22C12 16.4771 16.4771 12 22 12C16.4771 12 12 7.52285 12 2Z"
        fill="url(#gemini-gradient)"
      />
    </svg>
  );
}

export function AtAGlance({ apps, totalTimeMs }: { apps: AppUsage[]; totalTimeMs: number }) {
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const topApps = [...apps]
        .sort((a, b) => b.timeSpentMs - a.timeSpentMs)
        .slice(0, 3)
        .map((a) => `${a.name}: ${Math.round(a.timeSpentMs / 60000)}m`);
      const prompt = `Total screen time today: ${Math.round(totalTimeMs / 60000)} minutes. Top apps: ${topApps.join(', ')}.`;

      const response = await fetch('/api/gemini/summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch summary');
      }

      const data = await response.json();
      setSummary(data.summary);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs relative overflow-hidden transition-all">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-bg border border-border shadow-xs shrink-0 flex items-center justify-center">
            <GeminiSparkleIcon className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-text-main font-display leading-tight flex items-center gap-1.5">
              <span>AI Wellbeing Summary</span>
              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-google-blue/10 text-google-blue border border-google-blue/20">
                Gemini
              </span>
            </h3>
            <p className="text-[11px] text-text-muted font-medium truncate mt-0.5">
              Insights generated from your local telemetry
            </p>
          </div>
        </div>

        <div>
          {!summary && !loading && !error && (
            <button
              onClick={handleGenerate}
              className="group relative inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-surface hover:bg-surface-hover border border-google-blue/40 hover:border-google-blue text-xs font-bold text-text-main shadow-xs transition-all cursor-pointer whitespace-nowrap overflow-hidden"
            >
              <div className="absolute inset-0 bg-linear-to-r from-google-blue/10 via-purple-500/10 to-google-green/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              <GeminiSparkleIcon className="w-3.5 h-3.5 relative z-10 transition-transform group-hover:scale-110" />
              <span className="relative z-10 font-display">Generate Summary</span>
            </button>
          )}

          {loading && (
            <div className="flex items-center gap-2 text-text-muted text-xs font-semibold px-2 py-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-google-blue" />
              <span>Analyzing telemetry...</span>
            </div>
          )}
        </div>
      </div>

      {(summary || error) && (
        <div className="mt-3 pt-3 border-t border-border">
          {error && (
            <div className="text-google-red text-xs font-semibold">
              {error}. Set GEMINI_API_KEY to enable AI insights.
            </div>
          )}

          {summary && (
            <p className="text-text-main text-xs leading-relaxed font-medium">
              {summary}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
