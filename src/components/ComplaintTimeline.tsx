import { AlertCircle, Check, XCircle } from 'lucide-react';
import type { ComplaintStatus } from '../types/civic';

const STEPS: { key: 'received' | 'verified' | 'in_progress' | 'resolved'; label: string }[] = [
  { key: 'received', label: 'Received' },
  { key: 'verified', label: 'Verified' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'resolved', label: 'Resolved' },
];

const ORDER: Record<ComplaintStatus, number> = {
  received: 0,
  needs_review: 0,
  verified: 1,
  in_progress: 2,
  resolved: 3,
  rejected: 0,
};

export function ComplaintTimeline({ status }: { status: ComplaintStatus }) {
  const activeIdx = ORDER[status];
  const isNeedsReview = status === 'needs_review';
  const isRejected = status === 'rejected';

  return (
    <div className="pt-2">
      {isNeedsReview ? (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs font-medium text-amber-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>Sent for human review before municipal dispatch.</span>
        </div>
      ) : null}

      {isRejected ? (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/90 px-3 py-2 text-xs font-medium text-red-800">
          <XCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>This complaint was rejected after moderator review.</span>
        </div>
      ) : null}

      <ol className="grid grid-cols-4 gap-2" aria-label="Complaint progress timeline">
        {STEPS.map((step, idx) => {
          const isCompleted = !isNeedsReview && !isRejected && idx < activeIdx;
          const isCurrent = !isNeedsReview && !isRejected && idx === activeIdx;
          const isReviewPause = isNeedsReview && idx === 0;
          const isRejectedStep = isRejected && idx === 0;

          return (
            <li key={step.key} className="relative flex flex-col items-start">
              <div className="mb-2 flex w-full items-center gap-1.5">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                    isCompleted
                      ? 'bg-emerald-500 text-white'
                      : isCurrent
                        ? 'bg-civic-primary text-white ring-4 ring-teal-100'
                        : isReviewPause
                          ? 'bg-amber-500 text-white ring-4 ring-amber-100'
                          : isRejectedStep
                            ? 'bg-red-500 text-white ring-4 ring-red-100'
                            : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : isRejectedStep ? (
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    idx + 1
                  )}
                </span>
                {idx < STEPS.length - 1 ? (
                  <div
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      isCompleted ? 'bg-emerald-400' : 'bg-slate-200'
                    }`}
                  />
                ) : null}
              </div>

              <span
                className={`text-[11px] font-semibold leading-tight sm:text-xs ${
                  isCompleted
                    ? 'text-emerald-700'
                    : isCurrent
                      ? 'text-civic-primary'
                      : isReviewPause
                        ? 'text-amber-700'
                        : isRejectedStep
                          ? 'text-red-700'
                          : 'text-slate-400'
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
