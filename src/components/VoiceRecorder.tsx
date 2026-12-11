import { useEffect, useRef, useState } from 'react';
import { Globe, Mic, RotateCcw, Square, Trash2, Volume2 } from 'lucide-react';

export interface VoiceLanguageOption {
  code: string;
  label: string;
  sampleTranscript: string;
}

export const VOICE_LANGUAGES: VoiceLanguageOption[] = [
  {
    code: '',
    label: 'Auto (Device language)',
    sampleTranscript:
      'Large pothole right next to the bus stop causing two-wheelers to skid during evening traffic.',
  },
  {
    code: 'en-IN',
    label: 'English (India)',
    sampleTranscript:
      'Deep water-filled pothole near Benz Circle junction is blocking traffic and risking bike accidents.',
  },
  {
    code: 'te-IN',
    label: 'Telugu (తెలుగు)',
    sampleTranscript:
      'బెంజ్ సర్కిల్ దగ్గర రోడ్డుపై పెద్ద గుంత ఏర్పడింది, వాహనదారులకు చాలా ప్రమాదకరంగా ఉంది.',
  },
  {
    code: 'hi-IN',
    label: 'Hindi (हिन्दी)',
    sampleTranscript:
      'मुख्य सड़क के पास बड़ा गड्ढा और पानी का रिसाव है, कृपया तुरंत मरम्मत करवाएं।',
  },
  {
    code: 'ta-IN',
    label: 'Tamil (தமிழ்)',
    sampleTranscript:
      'முக்கிய சாலை சந்திப்பில் பெரிய குழி உள்ளது, இரவில் இருசக்கர வாகனங்களுக்கு ஆபத்தாக உள்ளது.',
  },
  {
    code: 'kn-IN',
    label: 'Kannada (ಕನ್ನಡ)',
    sampleTranscript:
      'ಮುಖ್ಯ ರಸ್ತೆಯ ಬದಿಯಲ್ಲಿ ದೊಡ್ಡ ಗುಂಡಿ ಮತ್ತು ಕಸದ ರಾಶಿ ಇದೆ, ದಯವಿಟ್ಟು ತಕ್ಷಣ ಸರಿಪಡಿಸಿ.',
  },
  {
    code: 'ml-IN',
    label: 'Malayalam (മലയാളം)',
    sampleTranscript:
      'റോഡിൽ വലിയ കുഴിയും വെള്ളക്കെട്ടും ഉണ്ട്, യാത്രക്കാർക്ക് വലിയ ബുദ്ധിമുട്ടാണ്.',
  },
  {
    code: 'mr-IN',
    label: 'Marathi (मराठी)',
    sampleTranscript:
      'मुख्य रस्त्यावर मोठा खड्डा पडला आहे आणि कचऱ्याचे ढीग साचले आहेत.',
  },
  {
    code: 'bn-IN',
    label: 'Bengali (বাংলা)',
    sampleTranscript:
      'রাস্তার পাশে বড় গর্ত এবং জল জমে আছে, দ্রুত মেরামতির প্রয়োজন।',
  },
  {
    code: 'gu-IN',
    label: 'Gujarati (ગુજરાતી)',
    sampleTranscript:
      'મુખ્ય રસ્તા પાસે મોટો ખાડો પડ્યો છે અને પાણી ભરાયેલું છે.',
  },
  {
    code: 'ur-IN',
    label: 'Urdu (اردو)',
    sampleTranscript:
      'مرکزی سڑک کے کنارے بڑا گڑھا اور پانی کا رساؤ ہے، فوری مرمت کی ضرورت ہے۔',
  },
  {
    code: 'es-ES',
    label: 'Spanish (Español)',
    sampleTranscript:
      'Hay un bache profundo cerca de la parada de autobús que dificulta el paso seguro.',
  },
  {
    code: 'fr-FR',
    label: 'French (Français)',
    sampleTranscript:
      'Un nid-de-poule important et une fuite d’eau bloquent la voie près du carrefour.',
  },
  {
    code: 'ar-SA',
    label: 'Arabic (العربية)',
    sampleTranscript:
      'توجد حفرة كبيرة وتسرب مياه بجانب الطريق الرئيسي مما يشكل خطراً على المركبات.',
  },
];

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

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

interface VoiceRecorderProps {
  onTranscriptAppend: (text: string) => void;
  onVoiceChange: (meta: { languageLabel: string; audioUrl: string }) => void;
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

export function VoiceRecorder({ onTranscriptAppend, onVoiceChange }: VoiceRecorderProps) {
  const [selectedLang, setSelectedLang] = useState<string>('en-IN');
  const [customLang, setCustomLang] = useState<string>('');
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [interimText, setInterimText] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [notice, setNotice] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const activeAudioUrlRef = useRef<string>('');

  const effectiveLangCode = selectedLang === 'custom' ? customLang.trim() : selectedLang;
  const activeLanguageLabel =
    selectedLang === 'custom'
      ? customLang.trim() || 'Custom Language'
      : VOICE_LANGUAGES.find((l) => l.code === selectedLang)?.label ?? 'Auto';

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (activeAudioUrlRef.current) {
        URL.revokeObjectURL(activeAudioUrlRef.current);
      }
    };
  }, []);

  function stopRecording() {
    setIsRecording(false);
    setInterimText('');
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already-stopped recognition
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  async function startRecording() {
    setNotice('');
    setInterimText('');

    const speechWindow = window as unknown as WindowWithSpeech;
    const SpeechCtor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;

    let startedSpeech = false;
    let startedAudio = false;

    // 1. Start Audio MediaRecorder (works across modern desktop/mobile browsers)
    if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        if (typeof MediaRecorder !== 'undefined') {
          const recorder = new MediaRecorder(stream);
          chunksRef.current = [];
          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) chunksRef.current.push(ev.data);
          };
          recorder.onstop = () => {
            if (chunksRef.current.length === 0) return;
            const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
            const reader = new FileReader();
            reader.onload = () => {
              const dataUrl = typeof reader.result === 'string' ? reader.result : '';
              setAudioUrl(dataUrl);
              onVoiceChange({ languageLabel: activeLanguageLabel, audioUrl: dataUrl });
            };
            reader.readAsDataURL(blob);
          };
          recorder.start();
          mediaRecorderRef.current = recorder;
          startedAudio = true;
        }
      } catch {
        setNotice(
          'Microphone access was blocked or unavailable. Allow mic permission in your browser, or test with a sample voice note below.',
        );
      }
    }

    // 2. Start SpeechRecognition for live transcription in selected language
    if (SpeechCtor) {
      try {
        const recognition = new SpeechCtor();
        recognition.continuous = true;
        recognition.interimResults = true;
        if (effectiveLangCode) {
          recognition.lang = effectiveLangCode;
        } else if (navigator.language) {
          recognition.lang = navigator.language;
        }

        recognition.onresult = (event) => {
          let interim = '';
          let finalChunk = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const res = event.results[i];
            const transcript = res[0]?.transcript ?? '';
            if (res.isFinal) {
              finalChunk += `${transcript.trim()} `;
            } else {
              interim += transcript;
            }
          }
          setInterimText(interim.trim());
          if (finalChunk.trim()) {
            onTranscriptAppend(finalChunk.trim());
          }
        };

        recognition.onerror = (ev) => {
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
            setNotice(
              'Speech recognition permission denied. You can still type or insert a sample transcript below.',
            );
          } else if (ev.error === 'language-not-supported') {
            setNotice(
              'Your browser speech engine does not recognize that language code, but your audio clip is still being recorded.',
            );
          }
        };

        recognition.onend = () => {
          setInterimText('');
        };

        recognition.start();
        recognitionRef.current = recognition;
        startedSpeech = true;
      } catch {
        // Fallback to audio-only if SpeechRecognition throws
      }
    } else if (startedAudio) {
      setNotice(
        'Audio recording active. Live speech-to-text is unavailable in this browser, so your audio clip will attach directly.',
      );
    }

    if (!startedAudio && !startedSpeech) {
      setIsRecording(false);
      if (!notice) {
        setNotice(
          'Voice recording is unavailable in this browser environment. Try Chrome/Edge with mic enabled or test a sample voice transcript below.',
        );
      }
      return;
    }

    setSeconds(0);
    setIsRecording(true);
    timerRef.current = window.setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
  }

  function handleClearVoice() {
    if (isRecording) stopRecording();
    setAudioUrl('');
    setSeconds(0);
    setInterimText('');
    setNotice('');
    onVoiceChange({ languageLabel: '', audioUrl: '' });
  }

  function handleSampleVoiceNote() {
    const preset =
      VOICE_LANGUAGES.find((l) => l.code === selectedLang) ?? VOICE_LANGUAGES[1];
    onTranscriptAppend(preset.sampleTranscript);
    onVoiceChange({ languageLabel: preset.label, audioUrl });
    setNotice(`Inserted sample ${preset.label} voice transcript into your complaint note.`);
  }

  return (
    <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/70 via-white to-cyan-50/50 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isRecording
                ? 'bg-red-100 text-red-600'
                : 'bg-teal-100 text-civic-primary'
            }`}
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-civic-navy">
              Voice description (any language)
            </p>
            <p className="text-xs text-slate-600">
              Speak naturally in Telugu, Hindi, English, or any language — we record audio and
              transcribe directly below.
            </p>
          </div>
        </div>

        {/* Language picker */}
        <div className="flex flex-col gap-1.5 sm:min-w-[220px]">
          <label htmlFor="voice-lang-select" className="sr-only">
            Voice recognition language
          </label>
          <div className="relative flex items-center">
            <Globe
              className="pointer-events-none absolute left-3 h-4 w-4 text-civic-primary"
              aria-hidden="true"
            />
            <select
              id="voice-lang-select"
              value={selectedLang}
              disabled={isRecording}
              onChange={(e) => setSelectedLang(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs font-semibold text-civic-navy focus:border-civic-primary focus:outline-none focus:ring-2 focus:ring-teal-100 disabled:opacity-60"
            >
              {VOICE_LANGUAGES.map((lang) => (
                <option key={lang.code || 'auto'} value={lang.code}>
                  {lang.label}
                </option>
              ))}
              <option value="custom">Other language (BCP-47 code)...</option>
            </select>
          </div>

          {selectedLang === 'custom' ? (
            <input
              type="text"
              value={customLang}
              onChange={(e) => setCustomLang(e.target.value)}
              placeholder="e.g. de-DE, ja-JP, pt-BR"
              aria-label="Custom BCP-47 language code"
              className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs text-civic-navy placeholder:text-slate-400 focus:border-civic-primary focus:outline-none"
            />
          ) : null}
        </div>
      </div>

      {/* Controls Row */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!isRecording ? (
          <button
            type="button"
            onClick={startRecording}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-civic-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-civic-primaryDark"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            {audioUrl ? 'Record again' : 'Start voice recording'}
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
          >
            <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Stop recording · {formatTimer(seconds)}
          </button>
        )}

        <button
          type="button"
          onClick={handleSampleVoiceNote}
          disabled={isRecording}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:text-civic-primary disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Insert sample {activeLanguageLabel.split(' ')[0]} voice note
        </button>

        {audioUrl ? (
          <button
            type="button"
            onClick={handleClearVoice}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete audio
          </button>
        ) : null}
      </div>

      {/* Live Speech Preview */}
      {isRecording ? (
        <div
          aria-live="polite"
          className="mt-3 flex items-center gap-2.5 rounded-xl border border-red-200 bg-white px-3.5 py-2.5 text-xs text-slate-700"
        >
          <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-red-500" />
          <span className="font-semibold text-red-700">Listening ({activeLanguageLabel}):</span>
          <span className="truncate italic text-slate-500">
            {interimText || 'Speak into your microphone...'}
          </span>
        </div>
      ) : null}

      {/* Playback Bar */}
      {audioUrl && !isRecording ? (
        <div className="mt-3 flex flex-col gap-2 rounded-xl border border-teal-200 bg-white p-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs font-semibold text-civic-navy">
            <Volume2 className="h-4 w-4 text-civic-primary" aria-hidden="true" />
            <span>Recorded voice clip ({activeLanguageLabel})</span>
          </div>
          <audio
            controls
            src={audioUrl}
            className="h-9 w-full sm:ml-auto sm:max-w-xs"
            aria-label="Recorded voice complaint playback"
          />
        </div>
      ) : null}

      {notice ? (
        <p role="status" className="mt-2.5 text-xs font-medium text-teal-800">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
