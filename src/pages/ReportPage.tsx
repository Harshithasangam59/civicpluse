import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  Crosshair,
  GitMerge,
  Loader2,
  Lock,
  MapPin,
  Mic,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  CategoryBadge,
  SeverityBadge,
  StatusBadge,
} from '../components/Badges';
import { LeafletMap } from '../components/LeafletMap';
import { VoiceRecorder } from '../components/VoiceRecorder';
import { SAMPLE_UPLOAD_SCENES, VIJAYAWADA_CENTER } from '../data/mock';
import { useAuth } from '../hooks/useAuth';
import { submitComplaint } from '../lib/api';
import type { AIAnalysisResult } from '../types/civic';

const ANALYSIS_STEPS = [
  'Uploading',
  'Analyzing photo',
  'Checking duplicates',
  'Prioritizing',
];

export function ReportPage() {
  const { session, loading: authLoading } = useAuth();
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoName, setPhotoName] = useState<string>('');
  const [note, setNote] = useState('');
  const [voiceLanguage, setVoiceLanguage] = useState('');
  const [voiceAudioUrl, setVoiceAudioUrl] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(VIJAYAWADA_CENTER);
  const [locating, setLocating] = useState(false);
  const [geoBlocked, setGeoBlocked] = useState(false);
  const [locationMessage, setLocationMessage] = useState<string>(
    'Detecting your location...',
  );
  const [error, setError] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [result, setResult] = useState<AIAnalysisResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setGeoBlocked(true);
      setLocationMessage(
        'Location detection unavailable. Tap anywhere on the map to place a pin.',
      );
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        setCoords(next);
        setGeoBlocked(false);
        setLocating(false);
        setLocationMessage(`Auto-detected GPS (${next.lat}, ${next.lng}). Tap map to adjust.`);
      },
      () => {
        setLocating(false);
        setGeoBlocked(true);
        setCoords(VIJAYAWADA_CENTER);
        setLocationMessage(
          'Location access blocked or unavailable — tap the map below to place your pin.',
        );
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }

    setError('');
    setPhotoFile(file);
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleUseSample(idx: number) {
    const sample = SAMPLE_UPLOAD_SCENES[idx];
    if (!sample) return;
    setPhotoFile(null);
    setPhotoPreview(sample.photoUrl);
    setPhotoName(`${sample.label}.svg`);
    if (!note.trim()) {
      setNote(sample.note);
    }
    setError('');
  }

  function handleTranscriptAppend(chunk: string) {
    setNote((prev) => (prev.trim() ? `${prev.trim()} ${chunk}` : chunk));
  }

  function handleUseMyLocation() {
    if (!('geolocation' in navigator)) {
      setGeoBlocked(true);
      setLocationMessage(
        'Browser geolocation is unavailable. Tap anywhere on the map to place a pin.',
      );
      return;
    }

    setLocating(true);
    setLocationMessage('Fetching your GPS coordinates...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        setCoords(next);
        setGeoBlocked(false);
        setLocating(false);
        setLocationMessage(`GPS locked at ${next.lat}, ${next.lng}. Tap map to adjust.`);
      },
      () => {
        setLocating(false);
        setGeoBlocked(true);
        setCoords(VIJAYAWADA_CENTER);
        setLocationMessage(
          'Location permission declined or unavailable. Tap the map to place your pin.',
        );
      },
      { enableHighAccuracy: true, timeout: 7000 },
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!photoPreview) {
      setError('Please upload a photo, take a camera snapshot, or pick a sample photo first.');
      return;
    }

    setError('');
    setResult(null);
    setAnalyzing(true);
    setActiveStep(0);

    try {
      const analysis = await submitComplaint(
        {
          photoFile,
          photoDataUrl: photoPreview,
          note,
          lat: coords.lat,
          lng: coords.lng,
          voiceLanguage: voiceLanguage || undefined,
          voiceAudioUrl: voiceAudioUrl || undefined,
        },
        (stageIdx) => setActiveStep(stageIdx),
      );
      setResult(analysis);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while saving your report. Please try again.',
      );
    } finally {
      setAnalyzing(false);
    }
  }

  function handleReset() {
    setResult(null);
    setPhotoFile(null);
    setPhotoPreview('');
    setPhotoName('');
    setNote('');
    setVoiceLanguage('');
    setVoiceAudioUrl('');
    setError('');
    setActiveStep(0);
  }

  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-gradient-to-b from-teal-50/50 via-white to-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-semibold text-civic-primary shadow-sm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            AI Vision &amp; Multilingual Voice Triage
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-civic-navy sm:text-4xl">
            Report a civic issue
          </h1>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Upload a photo, record a voice description in any language below it, and pin the spot.
          </p>
        </div>

        {authLoading ? (
          <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white p-8" />
        ) : !session ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-soft sm:p-12">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-civic-primary">
              <Lock className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-extrabold text-civic-navy">Sign in to report an issue</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Your reports are stored securely under your citizen account so you can track
              verification and municipal resolution in real time.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/login"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-civic-primary px-6 text-sm font-semibold text-white hover:bg-civic-primaryDark"
              >
                Login
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/signup"
                className="inline-flex min-h-[48px] items-center rounded-xl border border-slate-200 px-6 text-sm font-semibold text-civic-navy hover:bg-slate-50"
              >
                Create account
              </Link>
            </div>
          </div>
        ) : analyzing ? (
          <section
            aria-live="polite"
            aria-label="AI analysis progress"
            className="animate-fade-up rounded-3xl border border-teal-200 bg-white p-8 shadow-soft"
          >
            <div className="mx-auto max-w-lg text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-civic-primary">
                <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
              </div>
              <h2 className="text-2xl font-extrabold text-civic-navy">
                AI is analyzing your complaint
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Running Vision Agent, Validator, Duplicate Detector, and Priority Scorer...
              </p>

              <ol className="mt-8 space-y-3 text-left">
                {ANALYSIS_STEPS.map((label, idx) => {
                  const isDone = idx < activeStep;
                  const isCurrent = idx === activeStep;
                  return (
                    <li
                      key={label}
                      className={`flex items-center justify-between rounded-2xl border px-4 py-3.5 transition ${
                        isCurrent
                          ? 'border-teal-300 bg-teal-50/70 text-civic-navy'
                          : isDone
                            ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                            : 'border-slate-200 bg-slate-50/70 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {isDone ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                        ) : isCurrent ? (
                          <Loader2
                            className="h-5 w-5 animate-spin text-civic-primary"
                            aria-hidden="true"
                          />
                        ) : (
                          <span className="h-5 w-5 rounded-full border-2 border-slate-300" />
                        )}
                        <span className="text-sm font-semibold">{label}</span>
                      </div>
                      <span className="text-xs font-medium">
                        {isDone ? 'Complete' : isCurrent ? 'Running...' : 'Queued'}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>
        ) : result ? (
          <section
            aria-live="polite"
            className="animate-fade-up space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                    {result.edgeFunctionFailed
                      ? 'Saved to database'
                      : `Analysis Complete${
                          typeof result.confidence === 'number'
                            ? ` · ${Math.round(result.confidence * 100)}% confidence`
                            : ''
                        }`}
                  </span>
                </div>
                <h2 className="text-2xl font-extrabold text-civic-navy">
                  Complaint #{result.complaint.id.slice(0, 8)}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Submit another
              </button>
            </div>

            {result.edgeFunctionFailed ? (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-amber-900">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold">Saved. An admin will review it.</p>
                  <p className="mt-0.5 text-xs text-amber-800">
                    Your photo and location were saved to Supabase, and the automated triage service
                    could not complete right now.
                  </p>
                </div>
              </div>
            ) : null}

            {!result.edgeFunctionFailed && result.isDuplicate ? (
              <div className="flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50/90 p-4 text-teal-950">
                <GitMerge className="mt-0.5 h-5 w-5 shrink-0 text-civic-primary" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold">
                    This matches an existing report, so priority increased.
                  </p>
                  <p className="mt-0.5 text-xs text-teal-800">
                    Linked to incident cluster {result.incidentId ? `#${result.incidentId.slice(0, 8)}` : ''}.
                  </p>
                </div>
              </div>
            ) : null}

            {!result.edgeFunctionFailed && result.needsReview ? (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-amber-900">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold">Sent for human review.</p>
                  <p className="mt-0.5 text-xs text-amber-800">
                    Our validator flagged this submission for quick moderator verification before
                    dispatch.
                  </p>
                </div>
              </div>
            ) : null}

            <div className="grid gap-6 md:grid-cols-12">
              <div className="md:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  <img
                    src={result.complaint.photo_url}
                    alt="Submitted civic issue preview"
                    className="aspect-video w-full object-cover"
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Pinned at {result.complaint.lat}, {result.complaint.lng}
                </p>
                {result.voiceAudioUrl ? (
                  <div className="mt-3 rounded-xl border border-teal-200 bg-teal-50/50 p-3">
                    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-civic-navy">
                      <Mic className="h-3.5 w-3.5 text-civic-primary" aria-hidden="true" />
                      Voice note ({result.voiceLanguage || 'Audio'})
                    </p>
                    <audio controls src={result.voiceAudioUrl} className="h-9 w-full" />
                  </div>
                ) : null}
              </div>

              <div className="space-y-4 md:col-span-7">
                <div className="flex flex-wrap items-center gap-2">
                  {result.category ? <CategoryBadge category={result.category} /> : null}
                  {result.severity ? <SeverityBadge severity={result.severity} /> : null}
                  <StatusBadge status={result.complaint.status} />
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    AI Description
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-civic-navy">
                    {result.description}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Building2 className="h-4 w-4 text-civic-primary" aria-hidden="true" />
                    Department
                  </div>
                  <p className="mt-1 text-sm font-bold text-civic-navy">{result.department}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
              <Link
                to="/map"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-civic-navy hover:bg-slate-50"
              >
                <MapPin className="h-4 w-4 text-civic-primary" aria-hidden="true" />
                View on live map
              </Link>
              <Link
                to="/my-complaints"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-civic-primary px-5 text-sm font-semibold text-white hover:bg-civic-primaryDark"
              >
                Track in My complaints
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </section>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-soft sm:p-8"
          >
            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            {/* 1. Photo Upload + Mobile Camera */}
            <div>
              <span className="mb-2 block text-sm font-bold text-civic-navy">
                1. Issue photo <span className="text-red-500" aria-hidden="true">*</span>
              </span>

              <input
                ref={fileInputRef}
                id="issue-photo-upload"
                name="photo"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
              <input
                ref={cameraInputRef}
                id="issue-photo-camera"
                name="camera"
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="sr-only"
              />

              {photoPreview ? (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  <img
                    src={photoPreview}
                    alt="Selected issue preview"
                    className="aspect-video w-full object-cover"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3">
                    <span className="truncate text-xs font-medium text-slate-600">
                      {photoName || 'Captured photo ready for AI analysis'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-semibold text-civic-navy hover:bg-slate-50"
                      >
                        Replace photo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoFile(null);
                          setPhotoPreview('');
                          setPhotoName('');
                        }}
                        className="min-h-[40px] rounded-xl px-3 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center transition hover:border-teal-300 hover:bg-teal-50/30">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-civic-primary">
                    <Upload className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-civic-navy">
                    Upload a photo or snap directly from your camera
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Supports JPG, PNG, WebP · Uploaded securely to Supabase Storage
                  </p>

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-civic-primary px-4 text-sm font-semibold text-white shadow-sm hover:bg-civic-primaryDark"
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      Choose photo
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-civic-navy hover:bg-slate-50"
                    >
                      <Camera className="h-4 w-4 text-civic-primary" aria-hidden="true" />
                      Take photo
                    </button>
                  </div>

                  <div className="mt-5 border-t border-slate-200/80 pt-4">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Or attach a test illustration
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {SAMPLE_UPLOAD_SCENES.map((sample, idx) => (
                        <button
                          key={sample.label}
                          type="button"
                          onClick={() => handleUseSample(idx)}
                          className="min-h-[38px] rounded-full border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition hover:border-teal-300 hover:text-civic-primary"
                        >
                          {sample.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Multilingual Voice Description + Note Box */}
            <div className="space-y-4">
              <span className="block text-sm font-bold text-civic-navy">
                2. Voice or text description (optional)
              </span>

              <VoiceRecorder
                onTranscriptAppend={handleTranscriptAppend}
                onVoiceChange={({ languageLabel, audioUrl }) => {
                  setVoiceLanguage(languageLabel);
                  setVoiceAudioUrl(audioUrl);
                }}
              />

              <div>
                <label htmlFor="issue-note" className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Complaint description (transcribed from voice or typed in any language)
                </label>
                <textarea
                  id="issue-note"
                  name="note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Describe nearby landmarks or hazards in any language..."
                  className="w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-civic-navy placeholder:text-slate-400 focus:border-civic-primary focus:outline-none focus:ring-2 focus:ring-teal-100"
                />
              </div>
            </div>

            {/* 3. Location Section */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="block text-sm font-bold text-civic-navy">
                    3. Pin exact location
                  </span>
                  <p className="text-xs text-slate-500">{locationMessage}</p>
                </div>
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={locating}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 text-xs font-semibold text-civic-primaryDark transition hover:bg-teal-100 disabled:opacity-60"
                >
                  <Crosshair className="h-4 w-4" aria-hidden="true" />
                  {locating ? 'Locating...' : 'Use my location'}
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="h-64 w-full">
                  <LeafletMap
                    center={coords}
                    zoom={14}
                    interactivePin={coords}
                    onSelectLocation={(next) => {
                      setCoords(next);
                      setLocationMessage(`Pin placed at ${next.lat}, ${next.lng}.`);
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-medium text-civic-navy">
                    <MapPin className="h-3.5 w-3.5 text-civic-primary" aria-hidden="true" />
                    Lat {coords.lat.toFixed(5)}, Lng {coords.lng.toFixed(5)}
                  </span>
                  <span>
                    {geoBlocked ? 'Tap map to choose location' : 'Tap map to fine-tune pin'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-civic-primary px-6 py-3.5 text-base font-semibold text-white shadow-soft transition hover:bg-civic-primaryDark"
            >
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              Submit &amp; Analyze with AI
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
