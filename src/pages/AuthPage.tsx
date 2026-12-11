import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import { loginUser, signupUser } from '../lib/api';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export function AuthPage({ mode }: AuthPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    form?: string;
  }>({});
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();

  function validateField(field: 'name' | 'email' | 'password', value: string): string | undefined {
    if (field === 'name' && mode === 'signup') {
      if (value.trim().length < 2) return 'Please enter your full name (at least 2 characters).';
    }
    if (field === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!value.trim()) return 'Please enter an email address.';
      if (!emailRegex.test(value.trim())) return 'Enter a valid email address.';
    }
    if (field === 'password') {
      if (!value) return 'Please enter a password.';
      if (value.length < 6) return 'Password must be at least 6 characters.';
    }
    return undefined;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setInfoMessage('');

    const nextErrors: { name?: string; email?: string; password?: string } = {
      name: validateField('name', name),
      email: validateField('email', email),
      password: validateField('password', password),
    };

    const cleanErrors = Object.fromEntries(
      Object.entries(nextErrors).filter(([, v]) => Boolean(v)),
    ) as typeof nextErrors;

    setErrors(cleanErrors);

    if (cleanErrors.name) {
      nameRef.current?.focus();
      return;
    }
    if (cleanErrors.email) {
      emailRef.current?.focus();
      return;
    }
    if (cleanErrors.password) {
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const session = await loginUser({ email, password });
        navigate(session.role === 'admin' ? '/admin' : '/report');
      } else {
        const { session, needsEmailConfirmation } = await signupUser({
          name,
          email,
          password,
        });
        if (needsEmailConfirmation || !session) {
          setInfoMessage(
            'Account created! Check your inbox to confirm your email, then sign in.',
          );
          return;
        }
        navigate(session.role === 'admin' ? '/admin' : '/report');
      }
    } catch (err) {
      setErrors({
        form:
          err instanceof Error
            ? err.message
            : 'Unable to authenticate right now. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-gradient-to-b from-teal-50/70 via-white to-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md animate-fade-up">
        <div className="mb-6 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-semibold text-civic-primary shadow-sm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            CivicPulse AI Account
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-civic-navy">
            {mode === 'login' ? 'Welcome back' : 'Create your CivicPulse account'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {mode === 'login'
              ? 'Sign in to report civic issues or manage your city dashboard.'
              : 'Sign up as a citizen to submit reports and track live updates.'}
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-soft sm:p-8">
          {infoMessage ? (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{infoMessage}</span>
            </div>
          ) : null}

          {errors.form ? (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{errors.form}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} method="POST" noValidate className="space-y-4">
            {mode === 'signup' ? (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-sm font-semibold text-civic-navy">
                  Full name <span className="text-red-500" aria-hidden="true">*</span>
                </label>
                <input
                  ref={nameRef}
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  required
                  value={name}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'auth-name-error' : undefined}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  onBlur={() => {
                    const msg = validateField('name', name);
                    if (msg) setErrors((prev) => ({ ...prev, name: msg }));
                  }}
                  placeholder="Aarav Sharma"
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-civic-navy placeholder:text-slate-400 focus:border-civic-primary focus:outline-none focus:ring-2 focus:ring-teal-100"
                />
                {errors.name ? (
                  <p id="auth-name-error" role="status" className="mt-1.5 text-xs font-medium text-red-600">
                    {errors.name}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-sm font-semibold text-civic-navy">
                Email address <span className="text-red-500" aria-hidden="true">*</span>
              </label>
              <input
                ref={emailRef}
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={email}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'auth-email-error' : undefined}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                onBlur={() => {
                  const msg = validateField('email', email);
                  if (msg) setErrors((prev) => ({ ...prev, email: msg }));
                }}
                placeholder="citizen@vijayawada.in"
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-civic-navy placeholder:text-slate-400 focus:border-civic-primary focus:outline-none focus:ring-2 focus:ring-teal-100"
              />
              {errors.email ? (
                <p id="auth-email-error" role="status" className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-sm font-semibold text-civic-navy">
                Password <span className="text-red-500" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  enterKeyHint="done"
                  minLength={6}
                  required
                  value={password}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'auth-password-error' : 'auth-password-hint'}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  onBlur={() => {
                    const msg = validateField('password', password);
                    if (msg) setErrors((prev) => ({ ...prev, password: msg }));
                  }}
                  placeholder="••••••••"
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-3.5 pr-12 text-civic-navy placeholder:text-slate-400 focus:border-civic-primary focus:outline-none focus:ring-2 focus:ring-teal-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-civic-navy"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password ? (
                <p id="auth-password-error" role="status" className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.password}
                </p>
              ) : (
                <p id="auth-password-hint" className="mt-1.5 text-xs text-slate-500">
                  At least 6 characters. Your role is loaded automatically from your profile.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-civic-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-civic-primaryDark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            {mode === 'login' ? (
              <p>
                New to CivicPulse AI?{' '}
                <Link to="/signup" className="font-semibold text-civic-primary hover:underline">
                  Create an account
                </Link>
              </p>
            ) : (
              <p>
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-civic-primary hover:underline">
                  Sign in
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
