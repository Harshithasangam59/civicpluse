import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Filter, Layers, MapPin, Plus } from 'lucide-react';
import { SampleDataBadge } from '../components/Badges';
import { LeafletMap } from '../components/LeafletMap';
import { EmptyState, ErrorBanner, MapSkeleton } from '../components/States';
import { CATEGORY_LABELS, VIJAYAWADA_CENTER } from '../data/mock';
import { getIncidents, isSampleIncident } from '../lib/api';
import type { IncidentRow, IssueCategory } from '../types/civic';

type SeverityFilter = 'all' | 'low' | 'medium' | 'high';

const SEVERITY_CHIPS: {
  id: SeverityFilter;
  label: string;
  dotColor?: string;
}[] = [
  { id: 'all', label: 'All severities' },
  { id: 'low', label: 'Low (1–2)', dotColor: 'bg-emerald-500' },
  { id: 'medium', label: 'Medium (3)', dotColor: 'bg-orange-500' },
  { id: 'high', label: 'High / Critical (4–5)', dotColor: 'bg-red-500' },
];

export function LiveMapPage() {
  const [incidents, setIncidents] = useState<IncidentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | IssueCategory>('all');

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getIncidents();
      setIncidents(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load live incident telemetry.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      if (categoryFilter !== 'all' && inc.category !== categoryFilter) {
        return false;
      }
      if (severityFilter === 'low') return inc.severity <= 2;
      if (severityFilter === 'medium') return inc.severity === 3;
      if (severityFilter === 'high') return inc.severity >= 4;
      return true;
    });
  }, [incidents, severityFilter, categoryFilter]);

  const hasSampleData = filteredIncidents.some(isSampleIncident);

  return (
    <div className="relative flex h-[calc(100dvh-4rem)] min-h-[540px] w-full flex-col bg-slate-100">
      {/* Top Filter Toolbar */}
      <div className="z-[500] border-b border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-civic-primary">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-sm font-extrabold text-civic-navy sm:text-base">
                  Live City Civic Map
                </h1>
                <p className="text-[11px] text-slate-500">
                  Showing {filteredIncidents.length} of {incidents.length} incidents · Click any pin
                  for details
                </p>
              </div>
            </div>
            {hasSampleData ? <SampleDataBadge /> : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Severity Filter Chips */}
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter map pins by severity"
            >
              {SEVERITY_CHIPS.map((chip) => {
                const active = severityFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setSeverityFilter(chip.id)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-civic-navy text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {chip.dotColor ? (
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${chip.dotColor}`}
                        aria-hidden="true"
                      />
                    ) : (
                      <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {/* Category filter */}
            <label htmlFor="map-category-filter" className="sr-only">
              Filter by category
            </label>
            <div className="relative flex items-center">
              <Layers
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              <select
                id="map-category-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | IssueCategory)}
                className="min-h-[38px] rounded-full border border-slate-200 bg-white pl-8 pr-4 text-xs font-semibold text-civic-navy focus:border-civic-primary focus:outline-none"
              >
                <option value="all">All categories</option>
                {(Object.keys(CATEGORY_LABELS) as IssueCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <Link
              to="/report"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-civic-primary px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-civic-primaryDark"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Report issue
            </Link>
          </div>
        </div>
      </div>

      {/* Map Canvas */}
      <div className="relative flex-1">
        {loading ? (
          <div className="h-full p-4">
            <MapSkeleton />
          </div>
        ) : error ? (
          <div className="mx-auto max-w-2xl p-6">
            <ErrorBanner message={error} onRetry={loadIncidents} />
          </div>
        ) : filteredIncidents.length === 0 ? (
          <div className="mx-auto max-w-xl p-8">
            <EmptyState
              title={
                incidents.length === 0
                  ? 'No incidents reported yet'
                  : 'No incidents match these filters'
              }
              description={
                incidents.length === 0
                  ? 'Submit the first civic complaint or load sample Vijayawada incidents from the Admin board.'
                  : 'Reset the severity or category filter to view all incidents.'
              }
              action={
                incidents.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSeverityFilter('all');
                      setCategoryFilter('all');
                    }}
                    className="min-h-[44px] rounded-xl bg-civic-primary px-4 text-sm font-semibold text-white hover:bg-civic-primaryDark"
                  >
                    Reset map filters
                  </button>
                ) : (
                  <Link
                    to="/report"
                    className="inline-flex min-h-[44px] items-center rounded-xl bg-civic-primary px-4 text-sm font-semibold text-white hover:bg-civic-primaryDark"
                  >
                    Report an issue
                  </Link>
                )
              }
            />
          </div>
        ) : (
          <LeafletMap
            incidents={filteredIncidents}
            center={VIJAYAWADA_CENTER}
            zoom={13}
            className="h-full w-full"
            showPopups
          />
        )}
      </div>
    </div>
  );
}
