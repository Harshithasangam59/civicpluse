import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplets,
  HelpCircle,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Trash2,
  Waves,
  Wrench,
  XCircle,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../data/mock';
import type { ComplaintStatus, IssueCategory, SeverityLevel } from '../types/civic';

interface StatusBadgeProps {
  status: ComplaintStatus;
}

const STATUS_STYLES: Record<
  ComplaintStatus,
  { label: string; classes: string; icon: React.ReactNode }
> = {
  received: {
    label: 'Received',
    classes: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
    icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  needs_review: {
    label: 'Needs Review',
    classes: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
    icon: <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  verified: {
    label: 'Verified',
    classes: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
    icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  in_progress: {
    label: 'In Progress',
    classes: 'bg-purple-50 text-purple-700 ring-1 ring-purple-200',
    icon: <Wrench className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  resolved: {
    label: 'Resolved',
    classes: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  rejected: {
    label: 'Rejected',
    classes: 'bg-red-50 text-red-700 ring-1 ring-red-200',
    icon: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.received;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${cfg.classes}`}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

interface SeverityBadgeProps {
  severity: SeverityLevel;
  showLabel?: boolean;
}

export function getSeverityTone(severity: SeverityLevel) {
  if (severity <= 2) {
    return {
      label: 'Low',
      classes: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
      dot: '#10B981',
    };
  }
  if (severity === 3) {
    return {
      label: 'Medium',
      classes: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
      dot: '#F97316',
    };
  }
  return {
    label: severity === 5 ? 'Critical' : 'High',
    classes: 'bg-red-50 text-red-700 ring-1 ring-red-200',
    dot: '#EF4444',
  };
}

export function SeverityBadge({ severity, showLabel = true }: SeverityBadgeProps) {
  const tone = getSeverityTone(severity);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${tone.classes}`}
    >
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: tone.dot }}
        aria-hidden="true"
      />
      Severity {severity}/5{showLabel ? ` · ${tone.label}` : ''}
    </span>
  );
}

export function CategoryIcon({
  category,
  className = 'h-3.5 w-3.5 text-civic-primary',
}: {
  category: IssueCategory;
  className?: string;
}) {
  switch (category) {
    case 'pothole':
      return <AlertTriangle className={className} aria-hidden="true" />;
    case 'garbage':
      return <Trash2 className={className} aria-hidden="true" />;
    case 'streetlight':
      return <Lightbulb className={className} aria-hidden="true" />;
    case 'water_leak':
      return <Droplets className={className} aria-hidden="true" />;
    case 'drainage':
      return <Waves className={className} aria-hidden="true" />;
    default:
      return <HelpCircle className={className} aria-hidden="true" />;
  }
}

export function CategoryBadge({ category }: { category: IssueCategory }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
      <CategoryIcon category={category} />
      {CATEGORY_LABELS[category] ?? category}
    </span>
  );
}

export function SampleDataBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50/90 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-teal-800 ${className}`}
      title="Sample demonstration record"
    >
      <Sparkles className="h-3 w-3" aria-hidden="true" />
      Sample data
    </span>
  );
}
