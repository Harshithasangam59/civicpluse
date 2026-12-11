import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Database,
  Loader2,
  LogOut,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CategoryIcon,
  SampleDataBadge,
  SeverityBadge,
} from '../components/Badges';
import { EmptyState, ErrorBanner } from '../components/States';
import { LeafletMap } from '../components/LeafletMap';
import { AdminCharts } from '../components/admin/AdminCharts';
import { IncidentDetailDrawer } from '../components/admin/IncidentDetailDrawer';
import { NeedsReviewTab } from '../components/admin/NeedsReviewTab';
import { CATEGORY_LABELS, VIJAYAWADA_CENTER } from '../data/mock';
import { useAuth } from '../hooks/useAuth';
import {
  approveComplaintReview,
  getIncidents,
  getNeedsReviewQueue,
  isSampleIncident,
  loadSampleVijayawadaIncidents,
  logoutUser,
  rejectComplaintReview,
  updateIncidentStatus,
} from '../lib/api';
import type {
  AdminNeedsReviewItem,
  IncidentRow,
  IncidentStatus,
  IssueCategory,
} from '../types/civic';

type DateRangeFilter = 'all' | '24h' | '7d' | '30d';
type SeverityFilter = 'all' | 'low' | 'medium' | 'high';

interface ToastState {
  id: number;
  kind: 'success' | 'error';
  message: string;
}

function formatAge(iso: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function AdminPage() {
  const { session, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [incidents, setIncidents] = useState<IncidentRow[]>([]);
  const [needsReview, setNeedsReview] = useState<AdminNeedsReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState<'board' | 'review'>('board');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [highlightedIncidentId, setHighlightedIncidentId] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Filters (preserved across 10s auto-refresh)
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | IssueCategory>('all');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | IncidentStatus>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [dateRange, setDateRangeFilter] = useState<DateRangeFilter>('all');

  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});

  const showToast = useCallback((kind: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToast({ id, kind, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3800);
  }, []);

  const fetchBoardData = useCallback(
    async (silent = false) => {
      if (!session || session.role !== 'admin') return;
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const [incData, reviewData] = await Promise.all([
          getIncidents(),
          getNeedsReviewQueue(),
        ]);
        setIncidents(incData);
        setNeedsReview(reviewData);
        setLastUpdated(new Date());
        setError('');
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error ? err.message : 'Unable to load admin board data.',
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [session],
  );

  useEffect(() => {
    if (authLoading) return;
    if (!session || session.role !== 'admin') {
      setLoading(false);
      return;
    }

    fetchBoardData(false);

    // Auto-refresh every 10 seconds without resetting filters, scroll, or drawer
    const timer = window.setInterval(() => {
      fetchBoardData(true);
    }, 10000);

    return () => window.clearInterval(timer);
  }, [authLoading, session, fetchBoardData]);

  const departments = useMemo(() => {
    const set = new Set<string>();
    incidents.forEach((i) => {
      if (i.department) set.add(i.department);
    });
    return Array.from(set).sort();
  }, [incidents]);

  const filteredIncidents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    const rangeCutoff =
      dateRange === '24h'
        ? now - 24 * 3600 * 1000
        : dateRange === '7d'
          ? now - 7 * 24 * 3600 * 1000
          : dateRange === '30d'
            ? now - 30 * 24 * 3600 * 1000
            : 0;

    return incidents
      .filter((inc) => {
        if (categoryFilter !== 'all' && inc.category !== categoryFilter) return false;
        if (statusFilter !== 'all' && inc.status !== statusFilter) return false;
        if (departmentFilter !== 'all' && inc.department !== departmentFilter) return false;

        if (severityFilter === 'low' && inc.severity > 2) return false;
        if (severityFilter === 'medium' && inc.severity !== 3) return false;
        if (severityFilter === 'high' && inc.severity < 4) return false;

        if (rangeCutoff > 0 && new Date(inc.created_at).getTime() < rangeCutoff) return false;

        if (q) {
          const hay = `${inc.id} ${inc.category} ${inc.department} ${inc.status} ${
            inc.letter ?? ''
          }`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.priority_score ?? 0) - (a.priority_score ?? 0));
  }, [
    incidents,
    search,
    categoryFilter,
    severityFilter,
    statusFilter,
    departmentFilter,
    dateRange,
  ]);

  // Keep drawer synced with refreshed incident data
  const activeDrawerIncident = useMemo(
    () => incidents.find((i) => i.id === selectedIncidentId) ?? null,
    [incidents, selectedIncidentId],
  );

  const mapCenter = useMemo(() => {
    const focused = incidents.find(
      (i) => i.id === (highlightedIncidentId ?? selectedIncidentId),
    );
    if (focused) return { lat: focused.lat, lng: focused.lng };
    if (filteredIncidents[0]) {
      return { lat: filteredIncidents[0].lat, lng: filteredIncidents[0].lng };
    }
    return VIJAYAWADA_CENTER;
  }, [incidents, filteredIncidents, highlightedIncidentId, selectedIncidentId]);

  const kpis = useMemo(() => {
    const total = incidents.length;
    const highSeverityOpen = incidents.filter(
      (i) => i.severity >= 4 && i.status !== 'resolved' && i.status !== 'rejected',
    ).length;
    const resolved = incidents.filter((i) => i.status === 'resolved').length;
    const avgPriority =
      total > 0
        ? (
            incidents.reduce((sum, i) => sum + (i.priority_score ?? 0), 0) / total
          ).toFixed(1)
        : '0.0';

    return {
      total,
      highSeverityOpen,
      needsReviewCount: needsReview.length,
      resolved,
      avgPriority,
    };
  }, [incidents, needsReview.length]);

  const hasSampleRows = incidents.some(isSampleIncident);

  function resetFilters() {
    setSearch('');
    setCategoryFilter('all');
    setSeverityFilter('all');
    setStatusFilter('all');
    setDepartmentFilter('all');
    setDateRangeFilter('all');
  }

  async function handleStatusChange(incidentId: string, nextStatus: IncidentStatus) {
    const previous = incidents;
    // Optimistic update
    setIncidents((curr) =>
      curr.map((inc) => (inc.id === incidentId ? { ...inc, status: nextStatus } : inc)),
    );

    try {
      await updateIncidentStatus(incidentId, nextStatus);
      showToast('success', `Incident #${incidentId.slice(0, 8)} marked ${nextStatus.replace('_', ' ')}.`);
    } catch (err) {
      setIncidents(previous);
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to save incident status.',
      );
    }
  }

  async function handleApproveReview(complaintId: string) {
    try {
      await approveComplaintReview(complaintId);
      showToast('success', 'Complaint approved and re-processed by AI pipeline.');
      await fetchBoardData(true);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to approve complaint.',
      );
    }
  }

  async function handleRejectReview(complaintId: string) {
    try {
      await rejectComplaintReview(complaintId);
      showToast('success', 'Complaint marked as rejected.');
      await fetchBoardData(true);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to reject complaint.',
      );
    }
  }

  async function handleLoadSampleData() {
    setLoadingSample(true);
    try {
      const inserted = await loadSampleVijayawadaIncidents();
      showToast(
        'success',
        `Inserted ${inserted.length} sample Vijayawada incidents into Supabase.`,
      );
      await fetchBoardData(true);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Could not insert sample data.',
      );
    } finally {
      setLoadingSample(false);
    }
  }

  async function handleSignOut() {
    await logoutUser();
    navigate('/login');
  }

  // Auth loading state
  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-12 w-64 animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  // Admin-only route guard
  if (!session || session.role !== 'admin') {
    return (
      <div className="flex min-h-[75dvh] items-center justify-center bg-slate-50 px-4 py-12">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-soft">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-extrabold text-civic-navy">Admin access required</h1>
          <p className="mt-2 text-sm text-slate-600">
            {session
              ? `You are signed in as ${session.email} (${session.role}). Only municipal admin profiles can open the Admin Interaction Board.`
              : 'Sign in with an admin account to access the CivicPulse AI Operations Board.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {!session ? (
              <Link
                to="/login"
                className="inline-flex min-h-[46px] items-center rounded-xl bg-civic-primary px-5 text-sm font-semibold text-white hover:bg-civic-primaryDark"
              >
                Sign in as Admin
              </Link>
            ) : (
              <Link
                to="/report"
                className="inline-flex min-h-[46px] items-center rounded-xl bg-civic-primary px-5 text-sm font-semibold text-white hover:bg-civic-primaryDark"
              >
                Go to Citizen Report
              </Link>
            )}
            <Link
              to="/"
              className="inline-flex min-h-[46px] items-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-civic-navy hover:bg-slate-50"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-slate-50/80">
      {/* Dedicated Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-cyan-700 text-white shadow-sm">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-sm font-extrabold text-civic-navy sm:text-base">
                  CivicPulse <span className="text-civic-primary">AI</span>
                </span>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Admin Interaction Board
                </span>
              </div>
            </Link>
            {hasSampleRows ? <SampleDataBadge /> : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {lastUpdated ? (
              <span className="text-xs text-slate-500">
                Last updated {lastUpdated.toLocaleTimeString()}
              </span>
            ) : null}

            <button
              type="button"
              onClick={() => fetchBoardData(true)}
              disabled={refreshing}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-civic-navy hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-civic-primary ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleLoadSampleData}
              disabled={loadingSample}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 text-xs font-semibold text-civic-primaryDark hover:bg-teal-100 disabled:opacity-60"
            >
              {loadingSample ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Load sample data
            </button>

            <Link
              to="/map"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <MapPin className="h-3.5 w-3.5 text-civic-primary" aria-hidden="true" />
              Live Map
            </Link>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
              <Shield className="h-3.5 w-3.5 text-civic-primary" aria-hidden="true" />
              <span className="hidden font-semibold text-civic-navy sm:inline">
                {session.email}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-red-600"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Sign out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6">
        {error ? <ErrorBanner message={error} onRetry={() => fetchBoardData(false)} /> : null}

        {/* 5 KPI Cards */}
        <section aria-label="Operations KPIs" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total incidents
            </p>
            <p className="mt-2 text-3xl font-extrabold text-civic-navy">{kpis.total}</p>
          </div>

          <div className="rounded-2xl border border-red-200/80 bg-white p-4 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-red-600">
              High severity open (4–5)
            </p>
            <p className="mt-2 text-3xl font-extrabold text-red-600">{kpis.highSeverityOpen}</p>
          </div>

          <div className="rounded-2xl border border-amber-200/80 bg-white p-4 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              Needs review
            </p>
            <p className="mt-2 text-3xl font-extrabold text-amber-600">{kpis.needsReviewCount}</p>
          </div>

          <div className="rounded-2xl border border-emerald-200/80 bg-white p-4 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Resolved
            </p>
            <p className="mt-2 text-3xl font-extrabold text-emerald-600">{kpis.resolved}</p>
          </div>

          <div className="rounded-2xl border border-teal-200/80 bg-white p-4 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-civic-primary">
              Avg priority score
            </p>
            <p className="mt-2 text-3xl font-extrabold text-civic-navy">{kpis.avgPriority}</p>
          </div>
        </section>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setActiveTab('board')}
              className={`min-h-[40px] rounded-xl px-4 text-xs font-bold transition ${
                activeTab === 'board'
                  ? 'bg-civic-navy text-white shadow-sm'
                  : 'text-slate-600 hover:text-civic-navy'
              }`}
            >
              Operations Board ({filteredIncidents.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('review')}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-xs font-bold transition ${
                activeTab === 'review'
                  ? 'bg-civic-navy text-white shadow-sm'
                  : 'text-slate-600 hover:text-civic-navy'
              }`}
            >
              Needs Review
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  activeTab === 'review'
                    ? 'bg-amber-400 text-civic-navy'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {needsReview.length}
              </span>
            </button>
          </div>

          <p className="text-xs text-slate-500">
            Auto-refreshes every 10s without resetting filters or open drawer
          </p>
        </div>

        {activeTab === 'review' ? (
          <NeedsReviewTab
            items={needsReview}
            onApprove={handleApproveReview}
            onReject={handleRejectReview}
          />
        ) : (
          <>
            {/* Filter Bar */}
            <section
              aria-label="Incident filters"
              className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card"
            >
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
                <div className="relative lg:col-span-2">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search ID, category, department..."
                    aria-label="Search incidents"
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs font-medium text-civic-navy placeholder:text-slate-400 focus:border-civic-primary focus:outline-none"
                  />
                </div>

                <select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as 'all' | IssueCategory)}
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-civic-navy focus:border-civic-primary focus:outline-none"
                >
                  <option value="all">All categories</option>
                  {(Object.keys(CATEGORY_LABELS) as IssueCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by severity"
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value as SeverityFilter)}
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-civic-navy focus:border-civic-primary focus:outline-none"
                >
                  <option value="all">All severities</option>
                  <option value="high">High / Critical (4–5)</option>
                  <option value="medium">Medium (3)</option>
                  <option value="low">Low (1–2)</option>
                </select>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | IncidentStatus)}
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-civic-navy focus:border-civic-primary focus:outline-none"
                >
                  <option value="all">All statuses</option>
                  <option value="received">Received</option>
                  <option value="needs_review">Needs Review</option>
                  <option value="verified">Verified</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="rejected">Rejected</option>
                </select>

                <select
                  aria-label="Filter by department"
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-civic-navy focus:border-civic-primary focus:outline-none"
                >
                  <option value="all">All departments</option>
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>

                <div className="flex gap-2">
                  <select
                    aria-label="Filter by date range"
                    value={dateRange}
                    onChange={(e) => setDateRangeFilter(e.target.value as DateRangeFilter)}
                    className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-civic-navy focus:border-civic-primary focus:outline-none"
                  >
                    <option value="all">All dates</option>
                    <option value="24h">Last 24h</option>
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                  </select>

                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-civic-navy"
                    title="Reset filters"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset
                  </button>
                </div>
              </div>
            </section>

            {/* Split View: Table (left) + Map (right) */}
            {loading ? (
              <div className="grid gap-5 lg:grid-cols-12">
                <div className="h-[520px] animate-pulse rounded-3xl bg-white lg:col-span-7" />
                <div className="h-[520px] animate-pulse rounded-3xl bg-white lg:col-span-5" />
              </div>
            ) : filteredIncidents.length === 0 ? (
              <EmptyState
                title={
                  incidents.length === 0
                    ? 'No incidents in Supabase yet'
                    : 'No incidents match these filters'
                }
                description={
                  incidents.length === 0
                    ? 'Click "Load sample data" above to populate 40 Vijayawada incidents, or submit a citizen report.'
                    : 'Try clearing some filters to view matching incidents.'
                }
                action={
                  incidents.length === 0 ? (
                    <button
                      type="button"
                      onClick={handleLoadSampleData}
                      className="min-h-[44px] rounded-xl bg-civic-primary px-4 text-sm font-semibold text-white hover:bg-civic-primaryDark"
                    >
                      Load sample data (40 Vijayawada incidents)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="min-h-[44px] rounded-xl bg-civic-primary px-4 text-sm font-semibold text-white hover:bg-civic-primaryDark"
                    >
                      Reset filters
                    </button>
                  )
                }
              />
            ) : (
              <div className="grid gap-5 lg:grid-cols-12">
                {/* Left: Incident Table sorted by priority_score desc */}
                <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-card lg:col-span-7">
                  <div className="max-h-[560px] overflow-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 text-[11px] font-bold uppercase tracking-wider text-slate-500 backdrop-blur-sm">
                        <tr>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-3 py-3">Severity</th>
                          <th className="px-3 py-3">Priority</th>
                          <th className="px-3 py-3">Department</th>
                          <th className="px-3 py-3">Reports</th>
                          <th className="px-3 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Age</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredIncidents.map((inc) => {
                          const isActive =
                            inc.id === highlightedIncidentId || inc.id === selectedIncidentId;
                          return (
                            <tr
                              key={inc.id}
                              ref={(el) => {
                                rowRefs.current[inc.id] = el;
                              }}
                              onClick={() => {
                                setHighlightedIncidentId(inc.id);
                                setSelectedIncidentId(inc.id);
                              }}
                              className={`cursor-pointer transition ${
                                isActive ? 'bg-teal-50/80' : 'hover:bg-slate-50'
                              }`}
                            >
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2 font-semibold text-civic-navy">
                                  <CategoryIcon category={inc.category} />
                                  <span>{CATEGORY_LABELS[inc.category] ?? inc.category}</span>
                                </div>
                                {isSampleIncident(inc) ? (
                                  <span className="mt-1 inline-block text-[10px] font-semibold text-teal-700">
                                    Sample data
                                  </span>
                                ) : null}
                              </td>

                              <td className="px-3 py-3">
                                <SeverityBadge severity={inc.severity} showLabel={false} />
                              </td>

                              <td className="px-3 py-3 font-extrabold text-civic-navy">
                                {inc.priority_score}
                              </td>

                              <td className="max-w-[170px] truncate px-3 py-3 font-medium text-slate-600">
                                {inc.department}
                              </td>

                              <td className="px-3 py-3 font-semibold text-civic-navy">
                                {inc.complaint_count}
                              </td>

                              <td
                                className="px-3 py-3"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <select
                                  aria-label={`Change status for incident ${inc.id}`}
                                  value={inc.status}
                                  onChange={(e) =>
                                    handleStatusChange(inc.id, e.target.value as IncidentStatus)
                                  }
                                  className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-civic-navy focus:border-civic-primary focus:outline-none"
                                >
                                  <option value="received">Received</option>
                                  <option value="needs_review">Needs Review</option>
                                  <option value="verified">Verified</option>
                                  <option value="in_progress">In Progress</option>
                                  <option value="resolved">Resolved</option>
                                  <option value="rejected">Rejected</option>
                                </select>
                              </td>

                              <td className="whitespace-nowrap px-4 py-3 text-right text-slate-500">
                                {formatAge(inc.created_at)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Right: Synchronized Leaflet Map */}
                <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-2 shadow-card lg:col-span-5">
                  <div className="h-[544px] w-full overflow-hidden rounded-2xl">
                    <LeafletMap
                      incidents={filteredIncidents}
                      center={mapCenter}
                      zoom={13}
                      selectedIncidentId={highlightedIncidentId ?? selectedIncidentId}
                      onSelectIncident={(inc) => {
                        setHighlightedIncidentId(inc.id);
                        setSelectedIncidentId(inc.id);
                        rowRefs.current[inc.id]?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'nearest',
                        });
                      }}
                      showPopups
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Recharts Analytics */}
            <AdminCharts incidents={filteredIncidents} />
          </>
        )}
      </main>

      {/* Incident Detail + Agent Trace Drawer */}
      <IncidentDetailDrawer
        incident={activeDrawerIncident}
        onClose={() => setSelectedIncidentId(null)}
        onStatusChange={handleStatusChange}
      />

      {/* Toast Notification */}
      {toast ? (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-[1100] flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-lg ${
            toast.kind === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
