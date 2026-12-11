import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50/70">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-civic-primary text-white">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-extrabold text-civic-navy">
                CivicPulse <span className="text-civic-primary">AI</span>
              </span>
            </Link>
            <p className="mt-2 max-w-sm text-sm text-slate-600">
              Turning citizen complaints into intelligent city action.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-slate-600">
            <Link to="/report" className="transition hover:text-civic-primary">
              Report an issue
            </Link>
            <Link to="/map" className="transition hover:text-civic-primary">
              Live map
            </Link>
            <Link to="/my-complaints" className="transition hover:text-civic-primary">
              My complaints
            </Link>
            <Link to="/login" className="transition hover:text-civic-primary">
              Sign in
            </Link>
            <Link to="/admin" className="transition hover:text-civic-primary">
              Admin
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p className="font-semibold text-civic-navy">Built for MindSprint 2K26</p>
          <p>
            Prototype powered by modular mock API (`src/lib/api.ts`) · Ready for Supabase integration.
          </p>
        </div>
      </div>
    </footer>
  );
}
