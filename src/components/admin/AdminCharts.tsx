import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CATEGORY_LABELS } from '../../data/mock';
import type { IncidentRow, IssueCategory } from '../../types/civic';

const SEVERITY_COLORS: Record<number, string> = {
  1: '#10B981',
  2: '#34D399',
  3: '#F97316',
  4: '#EF4444',
  5: '#B91C1C',
};

export function AdminCharts({ incidents }: { incidents: IncidentRow[] }) {
  const byCategory = useMemo(() => {
    const counts = new Map<IssueCategory, number>();
    (['pothole', 'garbage', 'streetlight', 'water_leak', 'drainage', 'other'] as IssueCategory[]).forEach(
      (cat) => counts.set(cat, 0),
    );
    incidents.forEach((inc) => {
      counts.set(inc.category, (counts.get(inc.category) ?? 0) + 1);
    });
    return Array.from(counts.entries()).map(([cat, count]) => ({
      name: CATEGORY_LABELS[cat] ?? cat,
      count,
    }));
  }, [incidents]);

  const bySeverity = useMemo(() => {
    const counts = [1, 2, 3, 4, 5].map((sev) => ({
      severity: `Sev ${sev}`,
      level: sev,
      count: incidents.filter((inc) => inc.severity === sev).length,
    }));
    return counts;
  }, [incidents]);

  const createdPerDay = useMemo(() => {
    const dayMap = new Map<string, number>();
    incidents.forEach((inc) => {
      const dayKey = new Date(inc.created_at).toISOString().slice(0, 10);
      dayMap.set(dayKey, (dayMap.get(dayKey) ?? 0) + 1);
    });
    return Array.from(dayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({
        date: date.slice(5),
        count,
      }));
  }, [incidents]);

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* Category Bar Chart */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
        <h3 className="text-sm font-bold text-civic-navy">Incidents by category</h3>
        <p className="mb-4 text-xs text-slate-500">Reactive to active filters</p>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byCategory} margin={{ top: 5, right: 8, left: -18, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Bar dataKey="count" fill="#0D9488" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Severity Bar Chart */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
        <h3 className="text-sm font-bold text-civic-navy">Incidents by severity</h3>
        <p className="mb-4 text-xs text-slate-500">Color-coded 1 (low) to 5 (critical)</p>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bySeverity} margin={{ top: 5, right: 8, left: -18, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="severity" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {bySeverity.map((entry) => (
                  <Cell
                    key={entry.severity}
                    fill={SEVERITY_COLORS[entry.level] ?? '#0D9488'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Created Per Day Line Chart */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
        <h3 className="text-sm font-bold text-civic-navy">Created per day</h3>
        <p className="mb-4 text-xs text-slate-500">Daily incident inflow trend</p>
        <div className="h-56 w-full">
          {createdPerDay.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              No daily trend data for current filters
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={createdPerDay} margin={{ top: 5, right: 12, left: -18, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#0D9488"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0D9488' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
