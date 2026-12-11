import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Building2,
  Camera,
  CheckCircle2,
  Cpu,
  Eye,
  FileText,
  Gauge,
  GitMerge,
  Layers,
  MapPin,
  Radar,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { SampleDataBadge, SeverityBadge, StatusBadge } from '../components/Badges';
import { LeafletMap } from '../components/LeafletMap';
import { ErrorBanner } from '../components/States';
import { VIJAYAWADA_CENTER } from '../data/mock';
import { getIncidents, getLandingStats, isSampleIncident } from '../lib/api';
import { isSupabaseConfigured } from '../lib/supabase';
import type { IncidentRow, LandingStat } from '../types/civic';

function AnimatedStatValue({ stat }: { stat: LandingStat }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(stat.value);
      return;
    }

    let rafId = 0;
    const duration = 700;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(stat.value * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [stat.value]);

  const formatted = stat.decimals
    ? display.toFixed(stat.decimals)
    : Math.round(display).toLocaleString('en-IN');

  return (
    <span className="tabular-nums">
      {formatted}
      {stat.suffix}
    </span>
  );
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Snap a photo',
    description:
      'Capture a pothole, overflowing bin, dark streetlight, or water leak from your phone, speak in any language, and drop a pin.',
    icon: Camera,
  },
  {
    step: '02',
    title: 'AI analyzes it',
    description:
      'Vision and Validator agents classify the issue, verify photo clarity, and extract structured severity signals.',
    icon: Cpu,
  },
  {
    step: '03',
    title: 'Duplicates merged & priority scored',
    description:
      'Nearby matching citizen reports are clustered automatically so high-impact hotspots rise straight to the top.',
    icon: GitMerge,
  },
  {
    step: '04',
    title: 'The right department acts',
    description:
      'A formal action brief is routed directly to Roads, Sanitation, Water, Drainage, or Electrical teams with live tracking.',
    icon: Building2,
  },
];

const AI_AGENTS = [
  {
    name: 'Vision Agent',
    role: 'Image Classification',
    description: 'Inspects citizen photos to classify potholes, waste, streetlights, leaks, and drainage issues.',
    icon: Eye,
    accent: 'bg-teal-50 text-civic-primary',
  },
  {
    name: 'Validator',
    role: 'Quality & Safety Gate',
    description: 'Verifies photo authenticity and routes blurry or ambiguous submissions for quick human review.',
    icon: ShieldCheck,
    accent: 'bg-emerald-50 text-emerald-700',
  },
  {
    name: 'Duplicate Detector',
    role: 'Geo-Cluster Engine',
    description: 'Matches nearby complaints on the same street so repeat reports boost urgency instead of clutter.',
    icon: Layers,
    accent: 'bg-purple-50 text-purple-700',
  },
  {
    name: 'Priority Scorer',
    role: 'Severity 1–5 Ranking',
    description: 'Computes a 1–5 severity score from safety risk, hazard type, and clustered citizen demand.',
    icon: Gauge,
    accent: 'bg-orange-50 text-orange-700',
  },
  {
    name: 'Letter Writer',
    role: 'Department Briefing',
    description: 'Drafts crisp, regulation-ready civic work orders addressed to the exact municipal department.',
    icon: FileText,
    accent: 'bg-cyan-50 text-cyan-700',
  },
];

const FEATURES = [
  {
    title: 'Image analysis',
    description:
      'Zero dropdown fatigue. Upload a photo and AI fills in the issue category, hazard context, and severity.',
    icon: Camera,
  },
  {
    title: 'Duplicate detection',
    description:
      'Clusters overlapping citizen reports within hundreds of meters and increases issue priority automatically.',
    icon: GitMerge,
  },
  {
    title: 'Smart prioritization',
    description:
      'Color-coded Severity 1–5 triage ensures burst pipes and deep road craters reach crews before minor scuffs.',
    icon: TrendingUp,
  },
  {
    title: 'Live map',
    description:
      'Real-time geospatial awareness across Vijayawada wards with severity filters and cluster complaint counts.',
    icon: MapPin,
  },
  {
    title: 'Status tracking',
    description:
      'Transparent 4-stage timeline from Received and Verified through In Progress and Resolved.',
    icon: Radar,
  },
  {
    title: 'Auto-drafted complaint letters',
    description:
      'Instant formal municipal notices generated for every verified report, saving officers and citizens hours.',
    icon: FileText,
  },
];

export function LandingPage() {
  const [stats, setStats] = useState<LandingStat[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [previewIncidents, setPreviewIncidents] = useState<IncidentRow[]>([]);

  useEffect(() => {
    let active = true;
    setStatsLoading(true);

    getLandingStats()
      .then((data) => {
        if (active) {
          setStats(data);
          setStatsError('');
        }
      })
      .catch((err) => {
        if (active) {
          setStatsError(err instanceof Error ? err.message : 'Unable to load city stats.');
        }
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });

    getIncidents()
      .then((data) => {
        if (active) setPreviewIncidents(data.slice(0, 30));
      })
      .catch(() => {
        // Logged inside api.ts
      });

    return () => {
      active = false;
    };
  }, []);

  const hasSampleRows = previewIncidents.some(isSampleIncident);

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-teal-50/80 via-cyan-50/30 to-white pb-16 pt-12 sm:pb-24 sm:pt-20">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[760px] -translate-x-1/2 rounded-full bg-teal-100/60 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="animate-fade-up lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-civic-primary shadow-sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              AI-Powered Civic Issue Triage
            </div>

            <h1 className="text-[clamp(2rem,1.2rem+3.2vw,3.5rem)] font-extrabold leading-[1.1] tracking-tight text-civic-navy">
              Turning citizen complaints into{' '}
              <span className="bg-gradient-to-r from-teal-600 to-cyan-700 bg-clip-text text-transparent">
                intelligent city action
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Snap a photo of any street hazard or record a quick voice note in any language. Five
              specialized AI agents verify the report, merge duplicate complaints, score urgency,
              and route an actionable brief to the right city department.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to="/report"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-civic-primary px-6 py-3.5 text-base font-semibold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-civic-primaryDark"
              >
                Report an issue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/map"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-base font-semibold text-civic-navy shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:bg-teal-50/40"
              >
                <MapPin className="h-4 w-4 text-civic-primary" aria-hidden="true" />
                View live map
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                Multilingual voice descriptions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                {isSupabaseConfigured ? 'Live Supabase Telemetry' : 'Supabase Ready'}
              </span>
            </div>
          </div>

          {/* Phone-style AI Analysis Mockup */}
          <div className="lg:col-span-5">
            <div className="animate-float-gentle relative mx-auto max-w-[350px] rounded-[2.5rem] border-[8px] border-civic-navy bg-civic-navy p-2.5 shadow-2xl">
              <div className="mx-auto mb-2 h-1.5 w-20 rounded-full bg-slate-700" aria-hidden="true" />
              <div className="overflow-hidden rounded-[1.85rem] bg-slate-50">
                <div className="bg-gradient-to-r from-teal-600 to-cyan-700 px-4 py-3 text-white">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-wide">CivicPulse Vision AI</span>
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                      Live Triage
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-teal-100">Benz Circle, Vijayawada</p>
                </div>

                <div className="space-y-3 p-4">
                  <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 p-3 text-white">
                    <div className="flex items-center justify-between text-[11px] text-teal-200">
                      <span>IMG_8412.jpg</span>
                      <span className="rounded bg-teal-500/30 px-1.5 py-0.5 font-mono text-[10px] text-teal-100">
                        96% conf.
                      </span>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/20 text-red-300">
                        <Bot className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-white">Deep Road Crater Detected</p>
                        <p className="text-[11px] text-slate-300">
                          Matched 13 nearby citizen reports
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        AI Pipeline Preview
                      </span>
                      <SampleDataBadge />
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Category</span>
                        <span className="font-semibold text-civic-navy">Pothole</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Urgency</span>
                        <SeverityBadge severity={5} />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Status</span>
                        <StatusBadge status="verified" />
                      </div>
                      <div className="border-t border-slate-100 pt-2">
                        <span className="text-[11px] text-slate-500">Assigned Department</span>
                        <p className="font-semibold text-civic-navy">
                          Roads &amp; Highways Engineering
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-[11px] font-medium text-teal-900">
                    <GitMerge className="h-4 w-4 shrink-0 text-civic-primary" aria-hidden="true" />
                    <span>Merged with nearby cluster · Priority boosted</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Stats Strip */}
      <section className="border-y border-slate-200/80 bg-slate-50/70 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Live City Impact Telemetry
            </p>
            {hasSampleRows ? <SampleDataBadge /> : null}
          </div>

          {statsError ? (
            <ErrorBanner message={statsError} />
          ) : statsLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-soft"
                >
                  <p className="text-3xl font-extrabold tracking-tight text-civic-navy">
                    <AnimatedStatValue stat={stat} />
                  </p>
                  <p className="mt-1 text-sm font-semibold text-civic-primary">{stat.label}</p>
                  <p className="mt-1 text-xs text-slate-500">{stat.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="scroll-mt-20 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-civic-primary">
              How it works
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-civic-navy sm:text-4xl">
              From street photo to dispatched crew in 4 steps
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Citizens report in under 20 seconds while CivicPulse AI handles triage, deduplication,
              and departmental routing.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="group relative rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card transition duration-200 hover:-translate-y-1 hover:border-teal-200 hover:shadow-soft"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-civic-primary transition-colors group-hover:bg-civic-primary group-hover:text-white">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-extrabold tracking-widest text-slate-300">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-civic-navy">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Meet the AI Agents */}
      <section className="bg-gradient-to-b from-slate-50 to-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-civic-primary">
                Multi-Agent Pipeline
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-civic-navy sm:text-4xl">
                Meet the AI agents
              </h2>
              <p className="mt-2 max-w-xl text-base text-slate-600">
                Every complaint passes through five focused agents before landing on a department
                queue.
              </p>
            </div>
            <Link
              to="/report"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-civic-primary hover:text-civic-primaryDark"
            >
              Try the AI pipeline live
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {AI_AGENTS.map((agent) => {
              const Icon = agent.icon;
              return (
                <div
                  key={agent.name}
                  className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card transition duration-200 hover:-translate-y-1 hover:shadow-soft"
                >
                  <div
                    className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${agent.accent}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {agent.role}
                  </p>
                  <h3 className="mt-0.5 text-base font-bold text-civic-navy">{agent.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{agent.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="scroll-mt-20 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-civic-primary">
              Platform Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-civic-navy sm:text-4xl">
              Built for faster, fairer civic response
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card transition duration-200 hover:-translate-y-1 hover:border-teal-200 hover:shadow-soft"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-civic-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-civic-navy">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Map Preview Section */}
      <section className="bg-slate-50/70 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-civic-primary">
                  Geospatial Intelligence
                </span>
                {hasSampleRows ? <SampleDataBadge /> : null}
              </div>
              <h2 className="text-3xl font-extrabold tracking-tight text-civic-navy sm:text-4xl">
                See citywide issues on a live severity map
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Every verified incident appears on an interactive OpenStreetMap layer, color-coded
                by AI urgency so citizens and officials share one live picture.
              </p>

              <div className="mt-6 space-y-2.5 text-sm">
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full bg-red-500" aria-hidden="true" />
                  <span className="font-medium text-slate-700">
                    Severity 4–5 (Red): Immediate safety &amp; infrastructure hazards
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full bg-orange-500" aria-hidden="true" />
                  <span className="font-medium text-slate-700">
                    Severity 3 (Orange): Active disruptions queued for dispatch
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full bg-emerald-500" aria-hidden="true" />
                  <span className="font-medium text-slate-700">
                    Severity 1–2 (Green): Minor or recently resolved items
                  </span>
                </div>
              </div>

              <div className="mt-8">
                <Link
                  to="/map"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-civic-navy px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                >
                  Open full-screen live map
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-2.5 shadow-soft">
                <div className="h-[360px] w-full overflow-hidden rounded-2xl sm:h-[420px]">
                  <LeafletMap
                    incidents={previewIncidents}
                    center={VIJAYAWADA_CENTER}
                    zoom={13}
                    showPopups
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final Call-to-Action Banner */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-600 via-cyan-700 to-civic-navy px-6 py-12 text-white shadow-soft sm:px-12 sm:py-16">
            <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
                  Spot a civic issue in your neighborhood?
                </h2>
                <p className="mt-3 text-base text-teal-100">
                  Submit a photo or voice description in seconds and watch CivicPulse AI classify,
                  deduplicate, and route it to the right municipal team.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/report"
                  className="inline-flex min-h-[50px] items-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-bold text-civic-primaryDark shadow-sm transition hover:bg-teal-50"
                >
                  Report an issue
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/my-complaints"
                  className="inline-flex min-h-[50px] items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  Track my complaints
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
