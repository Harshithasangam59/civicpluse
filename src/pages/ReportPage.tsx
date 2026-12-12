import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Image as ImageIcon,
  LogIn,
  MapPin,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
  UserPlus,
} from 'lucide-react';
import { CategoryIcon } from '../components/Badges';
import { LeafletMap } from '../components/LeafletMap';
import { VIJAYAWADA_CENTER } from '../data/mock';
import { useAuth } from '../hooks/useAuth';
import { submitComplaint } from '../lib/api';
import type { AIAnalysisResult, IssueCategory } from '../types/civic';

type LangCode = 'en' | 'hi' | 'te';

const LANG_STORAGE_KEY = 'civicpulse_report_lang';
const PENDING_REPORT_KEY = 'civicpulse_pending_report';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

interface ReportStrings {
  pageTitle: string;
  takePhoto: string;
  chooseGallery: string;
  previewAlt: string;
  sendBtn: string;
  retakeBtn: string;
  allowLocationLine: string;
  allowLocationBtn: string;
  tapMapHint: string;
  addNoteToggle: string;
  notePlaceholder: string;
  speakBtn: string;
  listeningBtn: string;
  micUnsupported: string;
  stepSending: string;
  stepChecking: string;
  stepDone: string;
  duplicateMsg: string;
  needsReviewMsg: string;
  fallbackSavedMsg: string;
  trackBtn: string;
  reportAnotherBtn: string;
  authHeading: string;
  authSub: string;
  loginBtn: string;
  signupBtn: string;
  changePhotoBtn: string;
  invalidImageError: string;
  submitError: string;
  categories: Record<IssueCategory, string>;
  deptFallback: string;
  foundSentPattern: (catLabel: string, dept: string) => string;
}

const TRANSLATIONS: Record<LangCode, ReportStrings> = {
  en: {
    pageTitle: 'Report a problem',
    takePhoto: 'Take a photo',
    chooseGallery: 'Choose from gallery',
    previewAlt: 'Photo of the problem',
    sendBtn: 'Send',
    retakeBtn: 'Retake',
    allowLocationLine: 'Please allow location',
    allowLocationBtn: 'Allow location',
    tapMapHint: 'Tap on the map to mark the spot',
    addNoteToggle: 'Add a note (optional)',
    notePlaceholder: 'Say or type what is wrong...',
    speakBtn: 'Speak',
    listeningBtn: 'Listening... Tap to stop',
    micUnsupported: 'Voice typing is not supported on this browser.',
    stepSending: 'Sending photo',
    stepChecking: 'AI is checking',
    stepDone: 'Done',
    duplicateMsg: 'Others reported this too. We made it a priority.',
    needsReviewMsg: 'Received. Our team will check it.',
    fallbackSavedMsg: 'Saved. An admin will review it.',
    trackBtn: 'Track my complaint',
    reportAnotherBtn: 'Report another',
    authHeading: 'Sign in to send your photo',
    authSub: 'Your photo is saved and will stay right here.',
    loginBtn: 'Log in',
    signupBtn: 'Sign up',
    changePhotoBtn: 'Choose another photo',
    invalidImageError: 'Please choose an image file.',
    submitError: 'Could not send right now. Please try again.',
    categories: {
      pothole: 'Pothole',
      garbage: 'Garbage',
      streetlight: 'Broken streetlight',
      water_leak: 'Water leak',
      drainage: 'Blocked drain',
      other: 'City issue',
    },
    deptFallback: 'City Maintenance',
    foundSentPattern: (catLabel, dept) => `${catLabel} found. Sent to ${dept}.`,
  },
  hi: {
    pageTitle: 'समस्या की रिपोर्ट करें',
    takePhoto: 'फ़ोटो खींचें',
    chooseGallery: 'गैलरी से चुनें',
    previewAlt: 'समस्या की फ़ोटो',
    sendBtn: 'भेजें',
    retakeBtn: 'दोबारा लें',
    allowLocationLine: 'कृपया लोकेशन की अनुमति दें',
    allowLocationBtn: 'लोकेशन चालू करें',
    tapMapHint: 'जगह चुनने के लिए मैप पर टैप करें',
    addNoteToggle: 'नोट जोड़ें (ज़रूरी नहीं)',
    notePlaceholder: 'बोलकर या लिखकर बताएं...',
    speakBtn: 'बोलें',
    listeningBtn: 'सुन रहे हैं... रोकने के लिए दबाएं',
    micUnsupported: 'इस ब्राउज़र में बोलकर लिखना उपलब्ध नहीं है।',
    stepSending: 'फ़ोटो भेजी जा रही है',
    stepChecking: 'AI जांच कर रहा है',
    stepDone: 'हो गया',
    duplicateMsg: 'अन्य लोगों ने भी इसकी रिपोर्ट की है। हमने इसे प्राथमिकता दी है।',
    needsReviewMsg: 'प्राप्त हो गया। हमारी टीम इसकी जांच करेगी।',
    fallbackSavedMsg: 'सहेजा गया। एडमिन इसकी जांच करेंगे।',
    trackBtn: 'मेरी शिकायत देखें',
    reportAnotherBtn: 'एक और रिपोर्ट करें',
    authHeading: 'फ़ोटो भेजने के लिए साइन इन करें',
    authSub: 'आपकी फ़ोटो सुरक्षित है और यहीं रहेगी।',
    loginBtn: 'लॉग इन करें',
    signupBtn: 'साइन अप करें',
    changePhotoBtn: 'दूसरी फ़ोटो चुनें',
    invalidImageError: 'कृपया एक फ़ोटो चुनें।',
    submitError: 'अभी भेजा नहीं जा सका। कृपया फिर कोशिश करें।',
    categories: {
      pothole: 'गड्ढा',
      garbage: 'कचरा',
      streetlight: 'खराब स्ट्रीटलाइट',
      water_leak: 'पानी का रिसाव',
      drainage: 'जाम नाली',
      other: 'शहरी समस्या',
    },
    deptFallback: 'नगर रखरखाव विभाग',
    foundSentPattern: (catLabel, dept) => `${catLabel} मिला। ${dept} को भेजा गया।`,
  },
  te: {
    pageTitle: 'సమస్యను నివేదించండి',
    takePhoto: 'ఫోటో తీయండి',
    chooseGallery: 'గ్యాలరీ నుండి ఎంచుకోండి',
    previewAlt: 'సమస్య ఫోటో',
    sendBtn: 'పంపండి',
    retakeBtn: 'మళ్లీ తీయండి',
    allowLocationLine: 'దయచేసి లొకేషన్ అనుమతించండి',
    allowLocationBtn: 'లొకేషన్ అనుమతించు',
    tapMapHint: 'స్థలాన్ని గుర్తించడానికి మ్యాప్‌పై నొక్కండి',
    addNoteToggle: 'నోట్ జోడించండి (ఐచ్ఛికం)',
    notePlaceholder: 'మాట్లాడి లేదా టైప్ చేసి చెప్పండి...',
    speakBtn: 'మాట్లాడండి',
    listeningBtn: 'వింటున్నాము... ఆపడానికి నొక్కండి',
    micUnsupported: 'ఈ బ్రౌజర్‌లో వాయిస్ టైపింగ్ అందుబాటులో లేదు.',
    stepSending: 'ఫోటో పంపుతోంది',
    stepChecking: 'AI పరిశీలిస్తోంది',
    stepDone: 'పూర్తయింది',
    duplicateMsg: 'ఇతరులు కూడా దీనిని నివేదించారు. మేము దీనికి ప్రాధాన్యత ఇచ్చాము.',
    needsReviewMsg: 'అందింది. మా బృందం దీనిని పరిశీలిస్తుంది.',
    fallbackSavedMsg: 'సేవ్ అయింది. అడ్మిన్ దీనిని పరిశీలిస్తారు.',
    trackBtn: 'నా ఫిర్యాదు చూడండి',
    reportAnotherBtn: 'మరొకటి నివేదించండి',
    authHeading: 'ఫోటో పంపడానికి సైన్ ఇన్ చేయండి',
    authSub: 'మీ ఫోటో సేవ్ చేయబడింది, ఇక్కడే ఉంటుంది.',
    loginBtn: 'లాగిన్',
    signupBtn: 'సైన్ అప్',
    changePhotoBtn: 'మరో ఫోటో ఎంచుకోండి',
    invalidImageError: 'దయచేసి ఫోటో ఫైల్‌ను ఎంచుకోండి.',
    submitError: 'ఇప్పుడు పంపలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.',
    categories: {
      pothole: 'రోడ్డు గుంత',
      garbage: 'చెత్త',
      streetlight: 'వీధి దీపం సమస్య',
      water_leak: 'నీటి లీకేజీ',
      drainage: 'డ్రైనేజీ అడ్డుపడటం',
      other: 'నగర సమస్య',
    },
    deptFallback: 'నగర నిర్వహణ విభాగం',
    foundSentPattern: (catLabel, dept) => `${catLabel} గుర్తించబడింది. ${dept} కు పంపబడింది.`,
  },
};

const SPEECH_LOCALE: Record<LangCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  te: 'te-IN',
};

const LANG_BUTTONS: { code: LangCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'te', label: 'తెలుగు' },
];

function getInitialLanguage(): LangCode {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'hi' || saved === 'te') return saved;
  } catch {
    // Ignore storage issues
  }
  return 'en';
}

interface PendingReportStorage {
  photoDataUrl: string;
  photoName: string;
  note: string;
}

export function ReportPage() {
  const { session, loading: authLoading } = useAuth();

  const [lang, setLang] = useState<LangCode>(getInitialLanguage);
  const t = TRANSLATIONS[lang];

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoName, setPhotoName] = useState<string>('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState('');

  // Location state: hidden unless blocked, map shown only if retry still fails
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(VIJAYAWADA_CENTER);
  const [locationStage, setLocationStage] = useState<'ready' | 'blocked' | 'map'>('ready');
  const [locating, setLocating] = useState(false);

  // Voice speech-to-text state
  const [listening, setListening] = useState(false);
  const [micMessage, setMicMessage] = useState('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Submission & result
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [progressStep, setProgressStep] = useState<0 | 1 | 2>(0);
  const [result, setResult] = useState<AIAnalysisResult | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const speechWindow = typeof window !== 'undefined' ? (window as unknown as WindowWithSpeech) : null;
  const speechSupported = Boolean(
    speechWindow && (speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition),
  );

  // Persist language choice
  function handleChangeLanguage(next: LangCode) {
    setLang(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage error
    }
  }

  // Restore pending photo after returning from login/signup
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(PENDING_REPORT_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PendingReportStorage;
      if (parsed?.photoDataUrl) {
        setPhotoPreview(parsed.photoDataUrl);
        setPhotoName(parsed.photoName || 'photo.jpg');
        if (parsed.note) {
          setNote(parsed.note);
          setNoteOpen(true);
        }
      }
    } catch {
      // Ignore malformed cache
    }
  }, []);

  // Keep pending photo synced in sessionStorage until submitted or retaken
  useEffect(() => {
    try {
      if (photoPreview && !result) {
        const payload: PendingReportStorage = {
          photoDataUrl: photoPreview,
          photoName,
          note,
        };
        window.sessionStorage.setItem(PENDING_REPORT_KEY, JSON.stringify(payload));
      } else {
        window.sessionStorage.removeItem(PENDING_REPORT_KEY);
      }
    } catch {
      // Ignore quota errors on very large photos
    }
  }, [photoPreview, photoName, note, result]);

  // Silent automatic geolocation detection on mount
  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setLocationStage('blocked');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setLocationStage('ready');
      },
      () => {
        setLocationStage('blocked');
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );

    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  function handleAllowLocationRetry() {
    if (!('geolocation' in navigator)) {
      setLocationStage('map');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setLocationStage('ready');
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationStage('map');
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError(t.invalidImageError);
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
    e.target.value = '';
  }

  function handleToggleSpeech() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    if (!speechWindow) return;
    const SpeechCtor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setMicMessage(t.micUnsupported);
      return;
    }

    try {
      setMicMessage('');
      const recognition = new SpeechCtor();
      recognition.lang = SPEECH_LOCALE[lang];
      recognition.continuous = true;
      recognition.interimResults = false;

      recognition.onresult = (ev) => {
        let spoken = '';
        for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
          if (ev.results[i].isFinal) {
            spoken += `${ev.results[i][0]?.transcript ?? ''} `;
          }
        }
        const cleaned = spoken.trim();
        if (cleaned) {
          setNote((prev) => (prev.trim() ? `${prev.trim()} ${cleaned}` : cleaned));
        }
      };

      recognition.onerror = () => {
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognition.start();
      recognitionRef.current = recognition;
      setListening(true);
    } catch {
      setListening(false);
      setMicMessage(t.micUnsupported);
    }
  }

  function handleRetake() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }
    setPhotoFile(null);
    setPhotoPreview('');
    setPhotoName('');
    setError('');
    try {
      window.sessionStorage.removeItem(PENDING_REPORT_KEY);
    } catch {
      // Ignore
    }
  }

  async function handleSend() {
    if (!photoPreview) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }

    setError('');
    setSubmitting(true);
    setProgressStep(0); // Sending photo

    try {
      const analysis = await submitComplaint(
        {
          photoFile,
          photoDataUrl: photoPreview,
          note,
          lat: coords.lat,
          lng: coords.lng,
        },
        (stageIdx) => {
          if (stageIdx === 0) setProgressStep(0);
          else setProgressStep(1); // AI is checking
        },
      );

      setProgressStep(2); // Done
      await new Promise((r) => window.setTimeout(r, 450));
      setResult(analysis);
      try {
        window.sessionStorage.removeItem(PENDING_REPORT_KEY);
      } catch {
        // Ignore
      }
    } catch (err) {
      console.error('[CivicPulse Report] Submission failed:', err);
      setError(t.submitError);
    } finally {
      setSubmitting(false);
    }
  }

  function handleReportAnother() {
    setResult(null);
    setPhotoFile(null);
    setPhotoPreview('');
    setPhotoName('');
    setNote('');
    setNoteOpen(false);
    setError('');
    setProgressStep(0);
  }

  const progressItems = [
    { label: t.stepSending, icon: Upload },
    { label: t.stepChecking, icon: Cpu },
    { label: t.stepDone, icon: CheckCircle2 },
  ];

  const resolvedCategory: IssueCategory = result?.category ?? 'other';
  const categoryText = t.categories[resolvedCategory] ?? t.categories.other;
  const departmentText = result?.department || t.deptFallback;

  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-gradient-to-b from-teal-50/70 via-white to-slate-50 px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-xl">
        {/* Top Language Switcher */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-civic-navy sm:text-3xl">
            {t.pageTitle}
          </h1>

          <div
            className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-sm"
            role="group"
            aria-label="Language"
          >
            {LANG_BUTTONS.map((item) => {
              const active = lang === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleChangeLanguage(item.code)}
                  className={`min-h-[40px] rounded-xl px-3 text-xs font-bold transition sm:text-sm ${
                    active
                      ? 'bg-civic-navy text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hidden file inputs: camera vs gallery */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="sr-only"
          aria-label={t.takePhoto}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
          aria-label={t.chooseGallery}
        />

        {error ? (
          <div
            role="alert"
            className="mb-5 flex items-center gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-base font-semibold text-red-900"
          >
            <AlertTriangle className="h-6 w-6 shrink-0 text-red-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {/* SCREEN A: Animated Progress */}
        {submitting ? (
          <section
            aria-live="polite"
            className="animate-fade-up rounded-3xl border border-teal-200 bg-white p-6 shadow-soft sm:p-10"
          >
            <div className="space-y-4">
              {progressItems.map((step, idx) => {
                const Icon = step.icon;
                const isDone = idx < progressStep || (progressStep === 2 && idx === 2);
                const isCurrent = idx === progressStep && progressStep < 2;

                return (
                  <div
                    key={step.label}
                    className={`flex min-h-[72px] items-center gap-4 rounded-2xl border-2 px-5 py-4 transition ${
                      isDone
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                        : isCurrent
                          ? 'border-civic-primary bg-teal-50 text-civic-navy'
                          : 'border-slate-200 bg-slate-50 text-slate-400'
                    }`}
                  >
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                        isDone
                          ? 'bg-emerald-600 text-white'
                          : isCurrent
                            ? 'animate-pulse bg-civic-primary text-white'
                            : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span className="text-lg font-extrabold sm:text-xl">{step.label}</span>
                  </div>
                );
              })}
            </div>
          </section>
        ) : result ? (
          /* SCREEN B: Big Friendly Result Card */
          <section
            aria-live="polite"
            className="animate-fade-up space-y-6 rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-soft sm:p-8"
          >
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-teal-50 text-civic-primary">
              <CategoryIcon category={resolvedCategory} className="h-11 w-11 text-civic-primary" />
            </div>

            <h2 className="text-2xl font-extrabold leading-snug text-civic-navy sm:text-3xl">
              {t.foundSentPattern(categoryText, departmentText)}
            </h2>

            {result.edgeFunctionFailed ? (
              <div className="flex items-center justify-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-base font-bold text-amber-950">
                <ShieldAlert className="h-6 w-6 shrink-0 text-amber-600" aria-hidden="true" />
                <span>{t.fallbackSavedMsg}</span>
              </div>
            ) : result.needsReview ? (
              <div className="flex items-center justify-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-base font-bold text-amber-950">
                <ShieldAlert className="h-6 w-6 shrink-0 text-amber-600" aria-hidden="true" />
                <span>{t.needsReviewMsg}</span>
              </div>
            ) : null}

            {!result.edgeFunctionFailed && result.isDuplicate ? (
              <div className="flex items-center justify-center gap-3 rounded-2xl border border-teal-300 bg-teal-50 p-4 text-base font-bold text-teal-950">
                <Sparkles className="h-6 w-6 shrink-0 text-civic-primary" aria-hidden="true" />
                <span>{t.duplicateMsg}</span>
              </div>
            ) : null}

            <div className="grid gap-3 pt-2 sm:grid-cols-2">
              <Link
                to="/my-complaints"
                className="flex min-h-[60px] items-center justify-center gap-2 rounded-2xl bg-civic-primary px-5 text-base font-extrabold text-white shadow-sm transition hover:bg-civic-primaryDark"
              >
                {t.trackBtn}
              </Link>
              <button
                type="button"
                onClick={handleReportAnother}
                className="flex min-h-[60px] items-center justify-center gap-2 rounded-2xl bg-slate-200 px-5 text-base font-extrabold text-civic-navy transition hover:bg-slate-300"
              >
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
                {t.reportAnotherBtn}
              </button>
            </div>
          </section>
        ) : !photoPreview ? (
          /* SCREEN C: Single Huge Friendly Screen with Two Big Buttons */
          <section className="animate-fade-up grid gap-4">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex min-h-[156px] w-full flex-col items-center justify-center gap-3 rounded-3xl bg-civic-primary p-6 text-white shadow-soft transition hover:bg-civic-primaryDark active:scale-[0.99]"
            >
              <Camera className="h-14 w-14" aria-hidden="true" />
              <span className="text-2xl font-extrabold tracking-tight">{t.takePhoto}</span>
            </button>

            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="flex min-h-[136px] w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-slate-300 bg-white p-6 text-civic-navy shadow-card transition hover:border-civic-primary hover:bg-teal-50/40 active:scale-[0.99]"
            >
              <ImageIcon className="h-12 w-12 text-civic-primary" aria-hidden="true" />
              <span className="text-xl font-extrabold tracking-tight">{t.chooseGallery}</span>
            </button>
          </section>
        ) : !authLoading && !session ? (
          /* SCREEN D: Short Auth Screen After Photo Chosen (Preserves Photo) */
          <section className="animate-fade-up space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <img
                src={photoPreview}
                alt={t.previewAlt}
                className="aspect-video w-full object-cover"
              />
            </div>

            <div className="text-center">
              <h2 className="text-2xl font-extrabold text-civic-navy">{t.authHeading}</h2>
              <p className="mt-1 text-sm font-medium text-slate-600">{t.authSub}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                to="/login"
                className="flex min-h-[58px] items-center justify-center gap-2 rounded-2xl bg-civic-primary px-5 text-base font-extrabold text-white shadow-sm hover:bg-civic-primaryDark"
              >
                <LogIn className="h-5 w-5" aria-hidden="true" />
                {t.loginBtn}
              </Link>
              <Link
                to="/signup"
                className="flex min-h-[58px] items-center justify-center gap-2 rounded-2xl border-2 border-slate-300 bg-white px-5 text-base font-extrabold text-civic-navy hover:bg-slate-50"
              >
                <UserPlus className="h-5 w-5 text-civic-primary" aria-hidden="true" />
                {t.signupBtn}
              </Link>
            </div>

            <button
              type="button"
              onClick={handleRetake}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100"
            >
              {t.changePhotoBtn}
            </button>
          </section>
        ) : (
          /* SCREEN E: Photo Preview + Green Send / Gray Retake + Blocked Location Fallback + Optional Note */
          <section className="animate-fade-up space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <img
                src={photoPreview}
                alt={t.previewAlt}
                className="aspect-video w-full object-cover"
              />
            </div>

            {/* Blocked location fallback ONLY when browser geolocation was blocked */}
            {locationStage === 'blocked' ? (
              <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 sm:flex-row">
                <div className="flex items-center gap-2.5 text-base font-bold text-amber-950">
                  <MapPin className="h-6 w-6 shrink-0 text-amber-700" aria-hidden="true" />
                  <span>{t.allowLocationLine}</span>
                </div>
                <button
                  type="button"
                  onClick={handleAllowLocationRetry}
                  disabled={locating}
                  className="min-h-[52px] w-full rounded-xl bg-amber-600 px-5 text-base font-extrabold text-white hover:bg-amber-700 disabled:opacity-60 sm:w-auto"
                >
                  {t.allowLocationBtn}
                </button>
              </div>
            ) : null}

            {/* Small tap map ONLY if Allow location still failed */}
            {locationStage === 'map' ? (
              <div className="overflow-hidden rounded-2xl border border-slate-300">
                <p className="bg-slate-100 px-4 py-2 text-center text-sm font-bold text-civic-navy">
                  {t.tapMapHint}
                </p>
                <div className="h-52 w-full">
                  <LeafletMap
                    center={coords}
                    zoom={14}
                    interactivePin={coords}
                    onSelectLocation={(next) => setCoords(next)}
                  />
                </div>
              </div>
            ) : null}

            {/* Two Large Action Buttons: Green Send & Gray Retake */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleSend}
                className="flex min-h-[64px] items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 px-4 text-xl font-extrabold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
              >
                <Send className="h-6 w-6" aria-hidden="true" />
                {t.sendBtn}
              </button>

              <button
                type="button"
                onClick={handleRetake}
                className="flex min-h-[64px] items-center justify-center gap-2.5 rounded-2xl bg-slate-200 px-4 text-xl font-extrabold text-slate-900 transition hover:bg-slate-300 active:scale-[0.99]"
              >
                <RotateCcw className="h-6 w-6" aria-hidden="true" />
                {t.retakeBtn}
              </button>
            </div>

            {/* Small optional note toggle + speech-to-text mic */}
            <div className="border-t border-slate-100 pt-3 text-center">
              <button
                type="button"
                onClick={() => setNoteOpen((prev) => !prev)}
                aria-expanded={noteOpen}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-civic-primary hover:bg-teal-50"
              >
                <span>{t.addNoteToggle}</span>
                {noteOpen ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {noteOpen ? (
                <div className="mt-3 space-y-2.5 text-left">
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t.notePlaceholder}
                    className="w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-base text-civic-navy placeholder:text-slate-400 focus:border-civic-primary focus:outline-none focus:ring-2 focus:ring-teal-100"
                  />

                  {speechSupported ? (
                    <button
                      type="button"
                      onClick={handleToggleSpeech}
                      className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-base font-bold transition ${
                        listening
                          ? 'bg-red-600 text-white hover:bg-red-700'
                          : 'border border-teal-300 bg-teal-50 text-civic-primaryDark hover:bg-teal-100'
                      }`}
                    >
                      {listening ? (
                        <>
                          <MicOff className="h-5 w-5" aria-hidden="true" />
                          {t.listeningBtn}
                        </>
                      ) : (
                        <>
                          <Mic className="h-5 w-5" aria-hidden="true" />
                          {t.speakBtn}
                        </>
                      )}
                    </button>
                  ) : null}

                  {micMessage ? (
                    <p className="text-xs font-medium text-slate-500">{micMessage}</p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
