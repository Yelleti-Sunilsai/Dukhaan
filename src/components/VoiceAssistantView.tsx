import React, { useEffect, useRef, useState } from 'react';
import {
  CustomerRecord,
  ParsedVoiceAction,
  PaymentMethod,
  ProductItem,
  StoreSettingsState,
  VoiceHistoryEntry,
} from '../types';
import { formatINR } from '../utils/format';

interface SpeechRecognitionResultEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface VoiceAssistantViewProps {
  products: ProductItem[];
  customers: CustomerRecord[];
  settings: StoreSettingsState;
  voiceHistory: VoiceHistoryEntry[];
  initialPrompt?: string;
  compact?: boolean;
  onApplyParsedAction: (transcript: string, action: ParsedVoiceAction) => void;
  onClose?: () => void;
}

const SAMPLE_PROMPTS = [
  {
    lang: 'Hinglish',
    text: 'Ramesh ko 2 packet Amul doodh aur 1 kg cheeni udhaar likho',
  },
  {
    lang: 'Hindi',
    text: 'Sunita Devi ne 300 rupaye cash diye baaki udhaar jama karo',
  },
  {
    lang: 'Bhojpuri / Hinglish',
    text: '2 kg Sona Masoori chawal aur 1 litre Fortune tel UPI PhonePe bill banao',
  },
  {
    lang: 'Hinglish',
    text: '120 rupaye subah ki chai aur cleaning kharch cash likho',
  },
  {
    lang: 'English',
    text: 'Restock 25 kg Rice Sona Masoori from Gupta Wholesalers',
  },
];

export const VoiceAssistantView: React.FC<VoiceAssistantViewProps> = ({
  products,
  customers,
  settings,
  voiceHistory,
  initialPrompt,
  compact = false,
  onApplyParsedAction,
  onClose,
}) => {
  const [transcript, setTranscript] = useState(initialPrompt ?? '');
  const [selectedLang, setSelectedLang] = useState<string>(settings.voiceLanguage);
  const [isListening, setIsListening] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedAction, setParsedAction] = useState<ParsedVoiceAction | null>(null);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    if (initialPrompt) {
      setTranscript(initialPrompt);
      setParsedAction(null);
      setParseError(null);
    }
  }, [initialPrompt]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, []);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition,
    );

  const startOrStopListening = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    if (!speechSupported) {
      setParseError(
        'Browser microphone speech recognition is unavailable here. Type or tap a vernacular example below to parse with DukaanOS AI.',
      );
      return;
    }

    setParseError(null);
    const win = window as unknown as Record<string, new () => SpeechRecognitionLike>;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    const recognition = new SpeechRec();
    recognition.lang = selectedLang === 'English' ? 'en-IN' : 'hi-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript ?? '';
      if (spoken) {
        setTranscript(spoken);
        void handleParse(spoken);
      }
    };
    recognition.onerror = (event) => {
      setIsListening(false);
      setParseError(`Microphone error (${event.error}). You can type your command directly below.`);
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleParse = async (textOverride?: string) => {
    const queryText = (textOverride ?? transcript).trim();
    if (!queryText) return;

    setIsParsing(true);
    setParseError(null);
    setAppliedBanner(null);
    setParsedAction(null);

    try {
      const response = await fetch('/api/voice-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: queryText,
          inventory: products.map((p) => ({
            id: p.id,
            name: p.name,
            unit: p.unit,
            price: p.price,
            stock: p.stock,
          })),
          customers: customers.map((c) => ({
            id: c.id,
            name: c.name,
            udhaarBalance: c.udhaarBalance,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not parse voice command.');
      }

      setParsedAction(data as ParsedVoiceAction);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Voice parsing failed.';
      setParseError(msg);
    } finally {
      setIsParsing(false);
    }
  };

  const handleConfirmApply = () => {
    if (!parsedAction) return;
    onApplyParsedAction(transcript.trim(), parsedAction);
    setAppliedBanner(parsedAction.replyText);
    setParsedAction(null);
    setTranscript('');
  };

  const updateParsedPayment = (method: PaymentMethod) => {
    if (!parsedAction) return;
    setParsedAction({
      ...parsedAction,
      paymentMethod: method,
      intent: method === 'Udhaar' && parsedAction.intent === 'sale' ? 'udhaar_add' : parsedAction.intent,
    });
  };

  return (
    <div className={compact ? 'space-y-4' : 'py-5 space-y-5'}>
      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-bold text-on-surface tracking-tight">
              Voice Bahi-Khata Assistant
            </h1>
            <p className="text-[14px] text-on-surface-variant">
              Speak or type in Hindi, Hinglish, Bhojpuri, Punjabi, Gujarati, or English to bill and
              update ledgers hands-free.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(['Hindi / Hinglish', 'Bhojpuri', 'Punjabi', 'Gujarati', 'English'] as const).map(
              (lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setSelectedLang(lang)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    selectedLang === lang
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {lang}
                </button>
              ),
            )}
          </div>
        </div>
      )}

      <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-3'} gap-4`}>
        {/* Voice Command Composer */}
        <div
          className={`${
            compact ? '' : 'lg:col-span-2'
          } p-5 rounded-2xl bg-surface-container-lowest shadow-xs space-y-4`}
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={startOrStopListening}
              className={`shrink-0 px-5 py-3.5 rounded-xl font-bold text-[14px] flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
                isListening
                  ? 'bg-error text-on-error animate-pulse shadow-md'
                  : 'bg-primary text-on-primary hover:bg-primary-container shadow-md shadow-primary/20'
              }`}
            >
              <span className="material-symbols-outlined material-symbols-filled text-[22px]">
                {isListening ? 'stop_circle' : 'mic'}
              </span>
              <span>{isListening ? 'Listening... Tap to Stop' : 'Speak Command'}</span>
            </button>

            <div className="flex-1 flex items-center gap-2">
              <input
                type="text"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleParse();
                }}
                placeholder='e.g. "Ramesh ko 2 packet Amul doodh aur 1 kg cheeni udhaar likho"'
                className="w-full h-12 px-4 rounded-xl bg-surface-container-low text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/30 text-[14px]"
              />
              <button
                type="button"
                disabled={isParsing || !transcript.trim()}
                onClick={() => void handleParse()}
                className="h-12 px-4 rounded-xl bg-primary-container text-on-primary font-bold text-[13px] disabled:opacity-50 hover:bg-primary transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                {isParsing ? 'Parsing...' : 'Parse AI'}
              </button>
            </div>
          </div>

          {/* Quick Vernacular Prompts */}
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant block mb-2">
              Quick Vernacular Prompts (Tap to Auto-Fill &amp; Parse)
            </span>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample.text}
                  type="button"
                  onClick={() => {
                    setTranscript(sample.text);
                    void handleParse(sample.text);
                  }}
                  className="text-left px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-[12px] text-on-surface transition-colors cursor-pointer"
                >
                  <span className="font-bold text-primary mr-1.5">{sample.lang}:</span>
                  <span>&ldquo;{sample.text}&rdquo;</span>
                </button>
              ))}
            </div>
          </div>

          {/* Error Display */}
          {parseError && (
            <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-[13px] flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">error</span>
              <span>{parseError}</span>
            </div>
          )}

          {/* Applied Success */}
          {appliedBanner && (
            <div className="p-3.5 rounded-xl bg-primary-fixed text-on-primary-fixed text-[13px] font-semibold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                <span>{appliedBanner}</span>
              </div>
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1 rounded-lg bg-primary text-on-primary text-[12px] font-bold cursor-pointer"
                >
                  Done
                </button>
              )}
            </div>
          )}

          {/* Parsed Action Confirmation Card */}
          {parsedAction && (
            <div className="p-4 rounded-2xl bg-surface-container-low border border-primary/20 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-primary text-on-primary">
                    {parsedAction.intent.replace('_', ' ')}
                  </span>
                  <span className="text-[15px] font-bold text-on-surface">
                    {parsedAction.customerName}
                  </span>
                </div>
                <div className="font-numeric text-[22px] font-bold text-primary tabular-nums">
                  {formatINR(parsedAction.totalAmount)}
                </div>
              </div>

              <p className="text-[13px] font-medium text-on-surface-variant">
                {parsedAction.replyText}
              </p>

              {parsedAction.items && parsedAction.items.length > 0 && (
                <div className="rounded-xl bg-surface-container-lowest p-3 space-y-1.5">
                  {parsedAction.items.map((it, idx) => (
                    <div
                      key={`${it.name}-${idx}`}
                      className="flex items-center justify-between text-[13px] tabular-nums"
                    >
                      <span className="font-medium text-on-surface">
                        {it.name} × {it.quantity} {it.unit}
                      </span>
                      <span className="font-numeric font-bold text-on-surface">
                        {formatINR(it.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {(parsedAction.intent === 'sale' || parsedAction.intent === 'udhaar_add') && (
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-semibold text-on-surface-variant">Mode:</span>
                  {(['UPI', 'Cash', 'Udhaar'] as PaymentMethod[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateParsedPayment(mode)}
                      className={`px-3 py-1 rounded-lg text-[12px] font-bold cursor-pointer ${
                        parsedAction.paymentMethod === mode
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-lowest text-on-surface'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setParsedAction(null)}
                  className="px-4 py-2 rounded-xl bg-surface-container-highest text-on-surface text-[13px] font-semibold cursor-pointer"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleConfirmApply}
                  className="px-5 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container transition-colors cursor-pointer"
                >
                  Confirm &amp; Save Entry
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Recent Voice Logs */}
        <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-bold text-on-surface">Recent Voice Logs</h3>
            <span className="text-[11px] font-semibold text-on-surface-variant tabular-nums">
              {voiceHistory.length} entries
            </span>
          </div>
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {voiceHistory.map((entry) => (
              <div
                key={entry.id}
                className="p-3 rounded-xl bg-surface-container-low space-y-1"
              >
                <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                  <span className="font-semibold uppercase">{entry.intent.replace('_', ' ')}</span>
                  <span className="tabular-nums">{entry.timestamp}</span>
                </div>
                <p className="text-[13px] italic text-on-surface">&ldquo;{entry.transcript}&rdquo;</p>
                <div className="flex items-center justify-between pt-1 text-[12px]">
                  <span className="font-semibold text-primary truncate pr-2">{entry.summary}</span>
                  {entry.amount > 0 && (
                    <span className="font-numeric font-bold text-on-surface tabular-nums shrink-0">
                      {formatINR(entry.amount)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
