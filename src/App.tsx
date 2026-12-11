import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SupabaseNoticeBanner } from './components/SupabaseNoticeBanner';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { LandingPage } from './pages/LandingPage';
import { LiveMapPage } from './pages/LiveMapPage';
import { MyComplaintsPage } from './pages/MyComplaintsPage';
import { ReportPage } from './pages/ReportPage';

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.replace('#', ''));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function NotFoundPage() {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center px-4 text-center">
      <p className="text-xs font-bold uppercase tracking-wider text-civic-primary">404</p>
      <h1 className="mt-2 text-3xl font-extrabold text-civic-navy">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The page you are looking for does not exist or moved.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-[46px] items-center rounded-xl bg-civic-primary px-5 text-sm font-semibold text-white hover:bg-civic-primaryDark"
      >
        Return home
      </Link>
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const isFullScreenMap = location.pathname === '/map';
  const isAdminBoard = location.pathname === '/admin';

  return (
    <div className="flex min-h-dvh flex-col bg-white text-slate-800">
      <ScrollManager />
      <SupabaseNoticeBanner />
      {!isAdminBoard ? <Navbar /> : null}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="/report" element={<ReportPage />} />
          <Route path="/my-complaints" element={<MyComplaintsPage />} />
          <Route path="/map" element={<LiveMapPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {!isFullScreenMap && !isAdminBoard ? <Footer /> : null}
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
