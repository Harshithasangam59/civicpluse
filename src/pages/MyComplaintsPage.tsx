import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Loader2,
  Lock,
  MapPin,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  CategoryBadge,
  SeverityBadge,
  StatusBadge,
} from '../components/Badges';
import { ComplaintTimeline } from '../components/ComplaintTimeline';
import { CardSkeleton, EmptyState, ErrorBanner } from '../components/States';
import { useAuth } from '../hooks/useAuth';
import { deleteMyComplaint, getMyComplaints } from '../lib/api';
import type { ComplaintRow, ComplaintStatus } from '../types/civic';

const STATUS_FILTERS: { value: 'all' | ComplaintStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'received', label: 'Received' },
  { value: 'needs_review', label: 'Needs Review' },
  { value: 'verified', label: 'Verified' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
];

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function MyComplaintsPage() {
  const { session, loading: authLoading } = useAuth();
  const [complaints, setComplaints] = useState<ComplaintRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>('all');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadComplaints = useCallback(
    async (silent = false) => {
      if (!session) {
        setLoading(false);
        return;
      }
      if (!silent) setLoading(true);
      try {
        const data = await getMyComplaints();
        setComplaints(data);
        setError('');
        setLastUpdated(new Date());
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load your complaints. Please try again.',
        );
      } finally {
        setLoading(false);
      }
    },
    [session],
  );

  useEffect(() => {
    if (authLoading) return;
    loadComplaints(false);

    if (!session) return;
    const interval = window.setInterval(() => {
      loadComplaints(true);
    }, 10000);

    return () => window.clearInterval(interval);
  }, [authLoading, session, loadComplaints]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return complaints;
    return complaints.filter((c) => c.status === statusFilter);
  }, [complaints, statusFilter]);

  async function handleDelete(item: ComplaintRow) {
    setDeletingId(item.id);
    setActionError('');
    try {
      await deleteMyComplaint(item);
      setComplaints((prev) => prev.filter((c) => c.id !== item.id));
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Could not delete this request. Please try again.',
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-slate-50/70 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-civic-primary">
                Citizen Tracker · Auto-refreshes every 10s
              </span>
              {lastUpdated ? (
                <span className="text-xs text-slate-400">
                  Updated {lastUpdated.toLocaleTimeString()}
                </span>
              ) : null}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-civic-navy sm:text-4xl">
              My complaints
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
              Follow every submitted report from AI verification through municipal resolution.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {session ? (
              <button
                type="button"
                onClick={() => loadComplaints(false)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-civic-navy hover:bg-slate-50"
              >
                <RefreshCw className="h-4 w-4 text-civic-primary" aria-hidden="true" />
                Refresh
              </button>
            ) : null}
            <Link
              to="/report"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-civic-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-civic-primaryDark"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New complaint
            </Link>
          </div>
        </div>

        {authLoading ? (
          <CardSkeleton count={4} />
        ) : !session ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-soft sm:p-12">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-civic-primary">
              <Lock className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-extrabold text-civic-navy">
              Sign in to view your complaints
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              For privacy, citizen complaint histories are visible only to the account that
              submitted them.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/login"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-civic-primary px-6 text-sm font-semibold text-white hover:bg-civic-primaryDark"
              >
                Login
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <>
            {actionError ? (
              <div className="mb-6">
                <ErrorBanner message={actionError} onRetry={() => setActionError('')} />
              </div>
            ) : null}

            {/* Status Filter Chips */}
            <div
              className="mb-6 flex flex-wrap gap-2"
              role="group"
              aria-label="Filter complaints by status"
            >
              {STATUS_FILTERS.map((f) => {
                const active = statusFilter === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setStatusFilter(f.value)}
                    className={`min-h-[40px] rounded-full px-4 text-xs font-semibold transition ${
                      active
                        ? 'bg-civic-navy text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-civic-navy'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {loading ? (
              <CardSkeleton count={4} />
            ) : error ? (
              <ErrorBanner message={error} onRetry={() => loadComplaints(false)} />
            ) : filtered.length === 0 ? (
              <EmptyState
                title={
                  complaints.length === 0
                    ? 'You have not submitted any complaints yet'
                    : 'No complaints match this filter'
                }
                description={
                  complaints.length === 0
                    ? 'Snap a photo of any civic issue to see live AI triage and tracking.'
                    : 'Try selecting another status filter or submit a new civic issue report.'
                }
                action={
                  <div className="flex flex-wrap justify-center gap-3">
                    {statusFilter !== 'all' ? (
                      <button
                        type="button"
                        onClick={() => setStatusFilter('all')}
                        className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-civic-navy hover:bg-slate-50"
                      >
                        Show all complaints
                      </button>
                    ) : null}
                    <Link
                      to="/report"
                      className="inline-flex min-h-[44px] items-center rounded-xl bg-civic-primary px-4 text-sm font-semibold text-white hover:bg-civic-primaryDark"
                    >
                      Report an issue
                    </Link>
                  </div>
                }
              />
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {filtered.map((item) => {
                  const isConfirming = confirmDeleteId === item.id;
                  const isDeleting = deletingId === item.id;

                  return (
                    <article
                      key={item.id}
                      className="animate-fade-up flex flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-soft"
                    >
                      <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                        <img
                          src={item.photo_url}
                          alt={`${item.category ?? 'Civic'} complaint`}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                        <div className="absolute left-3 top-3 flex items-center gap-2">
                          <span className="rounded-full bg-civic-navy/85 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                            #{item.id.slice(0, 8)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                        <div>
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {item.category ? <CategoryBadge category={item.category} /> : null}
                              <StatusBadge status={item.status} />
                              {item.severity ? (
                                <SeverityBadge severity={item.severity} showLabel={false} />
                              ) : null}
                            </div>

                            {!isConfirming ? (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                aria-label={`Delete complaint ${item.id.slice(0, 8)}`}
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Delete
                              </button>
                            ) : null}
                          </div>

                          {isConfirming ? (
                            <div
                              role="alertdialog"
                              aria-label="Confirm delete raised request"
                              className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-900"
                            >
                              <span className="font-semibold">
                                Delete this raised request?
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => handleDelete(item)}
                                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-red-600 px-3 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                                >
                                  {isDeleting ? (
                                    <Loader2
                                      className="h-3.5 w-3.5 animate-spin"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                  {isDeleting ? 'Deleting...' : 'Confirm delete'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : null}

                          <p className="text-sm leading-relaxed text-civic-navy sm:text-[15px]">
                            {item.ai_description ||
                              item.note ||
                              'Awaiting AI description summary.'}
                          </p>

                          <div className="mt-4 grid gap-1.5 text-xs text-slate-500">
                            <div className="flex items-center gap-2">
                              <MapPin
                                className="h-3.5 w-3.5 shrink-0 text-civic-primary"
                                aria-hidden="true"
                              />
                              <span>
                                {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                              <span>Submitted {formatShortDate(item.created_at)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-5 border-t border-slate-100 pt-4">
                          <ComplaintTimeline status={item.status} />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
