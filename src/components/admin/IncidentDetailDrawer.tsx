import { useEffect, useState } from 'react';
import {
  Bot,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileText,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  CategoryBadge,
  SampleDataBadge,
  SeverityBadge,
  StatusBadge,
} from '../Badges';
import { ErrorBanner } from '../States';
import { getIncidentDetailBundle, isSampleIncident } from '../../lib/api';
import type {
  AgentLogRow,
  ComplaintRow,
  IncidentRow,
  IncidentStatus,
} from '../../types/civic';

const STEP_LABELS: Record<string, string> = {
  '1_fetch': 'Fetch complaint',
  '2_vision_agent': 'Vision agent',
  '3_validator': 'Validator',
  '4_duplicate_agent': 'Duplicate check',
  '5_priority_agent': 'Priority scoring',
  '7_action_agent': 'Letter writer',
  '8_update': 'Final update',
  error: 'Error',
};

function formatTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

interface IncidentDetailDrawerProps {
  incident: IncidentRow | null;
  onClose: () => void;
  onStatusChange: (incidentId: string, status: IncidentStatus) => Promise<void>;
}

export function IncidentDetailDrawer({
  incident,
  onClose,
  onStatusChange,
}: IncidentDetailDrawerProps) {
  const [complaints, setComplaints] = useState<ComplaintRow[]>([]);
  const [logs, setLogs] = useState<AgentLogRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!incident) return;
    let active = true;
    setLoading(true);
    setError('');
    setCopied(false);

    getIncidentDetailBundle(incident.id)
      .then((bundle) => {
        if (!active) return;
        setComplaints(bundle.complaints);
        setLogs(bundle.logs);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load incident details.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [incident?.id]);

  if (!incident) return null;

  const primaryComplaint = complaints[0] ?? null;
  const avgConfidence =
    complaints.length > 0
      ? complaints.reduce((sum, c) => sum + (c.confidence ?? 0), 0) /
        complaints.filter((c) => typeof c.confidence === 'number').length
      : null;

  async function handleCopyLetter() {
    if (!incident?.letter) return;
    try {
      await navigator.clipboard.writeText(incident.letter);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[1000] flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Incident ${incident.id} details`}
    >
      <div className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-slate-400">
                #{incident.id.slice(0, 8)}
              </span>
              <CategoryBadge category={incident.category} />
              <SeverityBadge severity={incident.severity} />
              {isSampleIncident(incident) ? <SampleDataBadge /> : null}
            </div>
            <h2 className="mt-1.5 text-lg font-extrabold text-civic-navy">
              Incident Details &amp; Agent Trace
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-civic-navy"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Status & Summary Strip */}
          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Department
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-civic-navy">
                <Building2 className="h-4 w-4 text-civic-primary" aria-hidden="true" />
                {incident.department}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Complaints · Confidence
                </p>
                <p className="mt-1 flex items-center gap-2 text-sm font-bold text-civic-navy">
                  <Users className="h-4 w-4 text-civic-primary" aria-hidden="true" />
                  {incident.complaint_count}
                  {avgConfidence && !Number.isNaN(avgConfidence)
                    ? ` · ${Math.round(avgConfidence * 100)}%`
                    : ''}
                </p>
              </div>

              <div>
                <label htmlFor="drawer-status-select" className="sr-only">
                  Update incident status
                </label>
                <select
                  id="drawer-status-select"
                  value={incident.status}
                  onChange={(e) =>
                    onStatusChange(incident.id, e.target.value as IncidentStatus)
                  }
                  className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-civic-navy focus:border-civic-primary focus:outline-none"
                >
                  <option value="verified">Verified</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-36 animate-pulse rounded-2xl bg-slate-100" />
              <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
            </div>
          ) : error ? (
            <ErrorBanner message={error} />
          ) : (
            <>
              {/* Linked Complaint Photos & AI Description */}
              <section>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Linked Citizen Complaints ({complaints.length})
                  </h3>
                  <StatusBadge status={incident.status} />
                </div>

                {complaints.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                    No individual citizen complaint rows linked to this incident yet (sample or
                    seeded incident).
                  </p>
                ) : (
                  <div className="space-y-3">
                    {primaryComplaint?.ai_description ? (
                      <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-3.5 text-sm text-civic-navy">
                        <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-civic-primaryDark">
                          AI Description
                        </span>
                        {primaryComplaint.ai_description}
                      </div>
                    ) : null}

                    <div className="grid gap-3 sm:grid-cols-2">
                      {complaints.map((c) => (
                        <div
                          key={c.id}
                          className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                        >
                          <img
                            src={c.photo_url}
                            alt={`Complaint ${c.id}`}
                            className="aspect-video w-full object-cover"
                          />
                          <div className="p-3 text-xs">
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-slate-500">
                                #{c.id.slice(0, 8)}
                              </span>
                              <StatusBadge status={c.status} />
                            </div>
                            <p className="line-clamp-2 text-slate-600">
                              {c.note || c.ai_description || 'No citizen note provided.'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Drafted Department Letter */}
              <section className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <FileText className="h-4 w-4 text-civic-primary" aria-hidden="true" />
                    Drafted Municipal Letter
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyLetter}
                    disabled={!incident.letter}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-civic-navy transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy letter
                      </>
                    )}
                  </button>
                </div>
                <p className="whitespace-pre-line rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
                  {incident.letter || 'No formal letter drafted yet for this incident.'}
                </p>
              </section>

              {/* AGENT TRACE PANEL */}
              <section className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="mb-4 flex items-center gap-2">
                  <Bot className="h-4 w-4 text-civic-primary" aria-hidden="true" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Agent Trace ({logs.length} steps)
                  </h3>
                </div>

                {logs.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-500">
                    No <code className="font-mono">agent_logs</code> entries found for linked
                    complaints.
                  </p>
                ) : (
                  <ol className="relative space-y-4 border-l-2 border-slate-200 pl-5">
                    {logs.map((log) => {
                      const isFail =
                        log.step === 'error' ||
                        Boolean(log.output?.error) ||
                        log.output?.valid === false;
                      const label = STEP_LABELS[log.step] ?? log.step;
                      const out = log.output ?? {};
                      const keyChips: string[] = [];
                      if (out.category !== undefined) keyChips.push(`category: ${String(out.category)}`);
                      if (out.severity !== undefined) keyChips.push(`severity: ${String(out.severity)}`);
                      if (out.confidence !== undefined) {
                        keyChips.push(`confidence: ${String(out.confidence)}`);
                      }
                      if (out.is_duplicate !== undefined) {
                        keyChips.push(`is_duplicate: ${String(out.is_duplicate)}`);
                      }
                      if (out.priority_score !== undefined) {
                        keyChips.push(`priority_score: ${String(out.priority_score)}`);
                      }

                      return (
                        <li key={log.id} className="relative">
                          <span
                            className={`absolute -left-[29px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white ring-2 ${
                              isFail
                                ? 'text-red-600 ring-red-200'
                                : 'text-emerald-600 ring-emerald-200'
                            }`}
                          >
                            {isFail ? (
                              <XCircle className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>

                          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-civic-navy">{label}</span>
                              <span className="text-[11px] text-slate-400">
                                {formatTime(log.created_at)}
                              </span>
                            </div>

                            {keyChips.length > 0 ? (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {keyChips.map((chip) => (
                                  <span
                                    key={chip}
                                    className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 ring-1 ring-slate-200"
                                  >
                                    {chip}
                                  </span>
                                ))}
                              </div>
                            ) : null}

                            <details className="mt-2">
                              <summary className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-civic-primary hover:underline">
                                <ChevronDown className="h-3 w-3" aria-hidden="true" />
                                Raw JSON (input &amp; output)
                              </summary>
                              <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-slate-900 p-2.5 text-[11px] text-slate-100">
                                {JSON.stringify(
                                  { input: log.input, output: log.output },
                                  null,
                                  2,
                                )}
                              </pre>
                            </details>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
