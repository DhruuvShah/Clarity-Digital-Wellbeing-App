import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Wifi } from 'lucide-react';
import { formatDuration } from '../lib/data';
import { AppUsage } from '../lib/types';

const COLORS = ['#4285f4', '#34a853', '#fbbc05', '#ea4335', '#a142f4', '#00acc1', '#ff7043', '#9e9e9e'];

export function NetworkUsagePieChart({ apps }: { apps: AppUsage[] }) {
  const data = apps
    .filter((a) => (a.networkActiveMs || 0) > 0)
    .map((a) => ({ name: a.name, value: a.networkActiveMs || 0 }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs transition-all duration-200">
      <div className="flex items-center gap-2 mb-1">
        <Wifi className="w-4 h-4 text-google-blue" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-main font-display">
          Network Activity by App
        </h3>
      </div>
      <p className="text-[11px] text-text-muted font-medium mb-4 leading-relaxed">
        Time each desktop app had an active network connection today. This measures active-networking time, not a data volume (MB/GB) — Windows only exposes real per-process byte counts to processes running with administrator rights.
      </p>

      {data.length === 0 ? (
        <div className="py-10 text-center text-xs text-text-muted font-medium">
          No network activity recorded yet today.
        </div>
      ) : (
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="w-full md:w-56 h-56 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                  {data.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="var(--color-surface)" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '12px',
                    color: 'var(--color-text-main)',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  }}
                  itemStyle={{ color: 'var(--color-text-main)', fontWeight: 'bold' }}
                  formatter={(value, name) => [formatDuration(Number(value ?? 0)), String(name)]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex-1 w-full space-y-2.5">
            {data.map((d, i) => (
              <div key={d.name} className="flex items-center justify-between text-xs gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="font-bold text-text-main truncate">{d.name}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-text-muted font-medium">
                  <span>{formatDuration(d.value)}</span>
                  <span className="text-text-muted/70">({total > 0 ? Math.round((d.value / total) * 100) : 0}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
