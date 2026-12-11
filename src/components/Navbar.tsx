import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Shield, Sparkles, User, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { logoutUser } from '../lib/api';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { session } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const isLanding = location.pathname === '/';

  function handleSectionNav(sectionId: string) {
    setMobileOpen(false);
    if (isLanding) {
      const el = document.getElementById(sectionId);
      el?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate(`/#${sectionId}`);
    }
  }

  async function handleLogout() {
    try {
      await logoutUser();
    } catch (err) {
      console.error('[CivicPulse Navbar] Logout error:', err);
    }
    setMobileOpen(false);
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex items-center gap-2.5 rounded-xl py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-civic-primary"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-cyan-700 text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <span className="text-base font-extrabold tracking-tight text-civic-navy">
              CivicPulse <span className="text-civic-primary">AI</span>
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-wider text-slate-400 sm:block">
              Smart City Triage
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => handleSectionNav('how-it-works')}
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-civic-navy"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={() => handleSectionNav('features')}
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-civic-navy"
          >
            Features
          </button>
          <Link
            to="/map"
            className={`rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-slate-100 hover:text-civic-navy ${
              location.pathname === '/map' ? 'bg-teal-50 text-civic-primary' : 'text-slate-600'
            }`}
          >
            Live map
          </Link>
          <Link
            to="/my-complaints"
            className={`rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-slate-100 hover:text-civic-navy ${
              location.pathname === '/my-complaints'
                ? 'bg-teal-50 text-civic-primary'
                : 'text-slate-600'
            }`}
          >
            My complaints
          </Link>
          {session?.role === 'admin' ? (
            <Link
              to="/admin"
              className={`rounded-lg px-3 py-2 text-sm font-semibold transition hover:bg-slate-100 hover:text-civic-navy ${
                location.pathname === '/admin' ? 'bg-teal-50 text-civic-primary' : 'text-civic-navy'
              }`}
            >
              Admin board
            </Link>
          ) : null}
        </nav>

        {/* Desktop CTAs */}
        <div className="hidden items-center gap-2.5 md:flex">
          {session ? (
            <div className="flex items-center gap-2">
              <Link
                to={session.role === 'admin' ? '/admin' : '/my-complaints'}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-civic-navy transition hover:bg-slate-100"
              >
                {session.role === 'admin' ? (
                  <Shield className="h-3.5 w-3.5 text-civic-primary" aria-hidden="true" />
                ) : (
                  <User className="h-3.5 w-3.5 text-civic-primary" aria-hidden="true" />
                )}
                <span>{session.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-civic-navy"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-civic-navy transition hover:border-slate-300 hover:bg-slate-50"
            >
              Login
            </Link>
          )}
          <Link
            to="/report"
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-civic-primary px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-civic-primaryDark"
          >
            Report an issue
          </Link>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-panel"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen ? (
        <div
          id="mobile-nav-panel"
          className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg md:hidden"
        >
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleSectionNav('how-it-works')}
              className="flex min-h-[44px] items-center rounded-xl px-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              How it works
            </button>
            <button
              type="button"
              onClick={() => handleSectionNav('features')}
              className="flex min-h-[44px] items-center rounded-xl px-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Features
            </button>
            <Link
              to="/map"
              className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Live map
            </Link>
            <Link
              to="/my-complaints"
              className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              My complaints
            </Link>
            {session?.role === 'admin' ? (
              <Link
                to="/admin"
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold text-civic-primary hover:bg-teal-50"
              >
                Admin board
              </Link>
            ) : null}
          </div>

          <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-100 pt-4">
            <Link
              to="/report"
              className="flex min-h-[48px] items-center justify-center rounded-xl bg-civic-primary px-4 text-sm font-semibold text-white shadow-sm hover:bg-civic-primaryDark"
            >
              Report an issue
            </Link>
            {session ? (
              <>
                <Link
                  to={session.role === 'admin' ? '/admin' : '/my-complaints'}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-civic-navy"
                >
                  {session.role === 'admin' ? 'Admin Board' : `Signed in as ${session.name}`}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="flex min-h-[48px] items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-civic-navy hover:bg-slate-50"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
