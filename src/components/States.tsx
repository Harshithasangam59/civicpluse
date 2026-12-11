import React from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

export function CardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card"
        >
          <div className="mb-4 aspect-video w-full animate-pulse rounded-xl bg-slate-200/80" />
          <div className="mb-3 flex items-center gap-2">
            <div className="h-6 w-20 animate-pulse rounded-full bg-slate-200/80" />
            <div className="h-6 w-24 animate-pulse rounded-full bg-slate-200/80" />
          </div>
          <div className="mb-2 h-5 w-3/4 animate-pulse rounded-lg bg-slate-200/80" />
          <div className="mb-4 h-4 w-full animate-pulse rounded-lg bg-slate-100" />
          <div className="grid grid-cols-4 gap-2 pt-2">
            <div className="h-2 animate-pulse rounded-full bg-slate-200" />
            <div className="h-2 animate-pulse rounded-full bg-slate-200" />
            <div className="h-2 animate-pulse rounded-full bg-slate-100" />
            <div className="h-2 animate-pulse rounded-full bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MapSkeleton() {
  return (
    <div
      className="flex h-full min-h-[420px] w-full animate-pulse flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 p-8 text-center"
      aria-busy="true"
      aria-label="Loading live map"
    >
      <div className="mb-3 h-12 w-12 rounded-2xl bg-teal-100" />
      <div className="mb-2 h-5 w-44 rounded-lg bg-slate-200" />
      <div className="h-4 w-64 rounded-lg bg-slate-200/70" />
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-civic-primary">
        <Inbox className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold text-civic-navy">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-600">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50/80 p-5 text-red-900 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold">We hit a temporary snag</p>
          <p className="mt-0.5 text-sm text-red-700">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
      ) : null}
    </div>
  );
}
