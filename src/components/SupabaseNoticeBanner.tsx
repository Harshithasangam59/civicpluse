import { Database } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

export function SupabaseNoticeBanner() {
  if (isSupabaseConfigured) return null;

  return (
    <div
      role="status"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 sm:px-6"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2 text-center">
        <Database className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <span>
          <strong>Supabase not connected yet:</strong> Add{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">VITE_SUPABASE_URL</code> and{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">VITE_SUPABASE_ANON_KEY</code>{' '}
          to <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">civicpulse-ai/.env</code>{' '}
          and restart the dev server.
        </span>
      </div>
    </div>
  );
}
