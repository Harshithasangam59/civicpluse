import { useState } from 'react';
import { Check, Loader2, ShieldAlert, X } from 'lucide-react';
import { CategoryBadge, SeverityBadge, StatusBadge } from '../Badges';
import { EmptyState } from '../States';
import type { AdminNeedsReviewItem } from '../../types/civic';

interface NeedsReviewTabProps {
  items: AdminNeedsReviewItem[];
  onApprove: (complaintId: string) => Promise<void>;
  onReject: (complaintId: string) => Promise<void>;
}

export function NeedsReviewTab({ items, onApprove, onReject }: NeedsReviewTabProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <EmptyState
        title="No complaints waiting for human review"
        description="When the Validator agent flags a low-confidence or uncertain complaint, it will appear here for approval or rejection."
      />
    );
  }

  async function handleAction(id: string, kind: 'approve' | 'reject') {
    setBusyId(id);
    try {
      if (kind === 'approve') {
        await onApprove(id);
      } else {
        await onReject(id);
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {items.map(({ complaint, validatorReason }) => {
        const isBusy = busyId === complaint.id;
        return (
          <article
            key={complaint.id}
            className="flex flex-col overflow-hidden rounded-3xl border border-amber-200/90 bg-white shadow-card"
          >
            <div className="relative aspect-video bg-slate-100">
              <img
                src={complaint.photo_url}
                alt={`Review complaint ${complaint.id}`}
                className="h-full w-full object-cover"
              />
              <span className="absolute left-3 top-3 rounded-full bg-civic-navy/85 px-2.5 py-1 font-mono text-[11px] font-bold text-white">
                #{complaint.id.slice(0, 8)}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <StatusBadge status={complaint.status} />
                  {complaint.category ? <CategoryBadge category={complaint.category} /> : null}
                  {complaint.severity ? (
                    <SeverityBadge severity={complaint.severity} showLabel={false} />
                  ) : null}
                  {typeof complaint.confidence === 'number' ? (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      Confidence: {Math.round(complaint.confidence * 100)}%
                    </span>
                  ) : null}
                </div>

                <p className="text-sm text-civic-navy">
                  {complaint.ai_description || complaint.note || 'No description available.'}
                </p>

                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  <div>
                    <strong className="block font-semibold">Validator Reason</strong>
                    <span>
                      {validatorReason ||
                        'Flagged by Validator agent or edge function fallback for manual verification.'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleAction(complaint.id, 'approve')}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-civic-primary px-4 text-xs font-semibold text-white transition hover:bg-civic-primaryDark disabled:opacity-60"
                >
                  {isBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  )}
                  Approve &amp; Run AI
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleAction(complaint.id, 'reject')}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Reject
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
