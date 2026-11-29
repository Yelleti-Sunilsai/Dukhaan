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
import { processVoiceTranscript } from '../services/voiceService';
import { sendN8nTransaction } from '../services/n8nService';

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
    lang: 'Hinglish (Mandatory Demo)',
    text: 'Ramesh ko 2 kilo rice udhaar diya, 120 rupaye.',
  },
  {
    lang: 'Hindi (Repayment)',
    text: 'Suresh ne 500 rupaye cash diye udhaar jama karo',
  },
  {
    lang: 'Hinglish (Cash Sale)',
    text: '2 packet Amul doodh cash sale 54 rupaye',
  },
  {
    lang: 'Hinglish (Expense)',
    text: '150 rupaye subah ki chai aur safai kharch cash',
  },
  {
    lang: 'English (Stock Restock)',
    text: 'Restock 20 kg Rice Sona Masoori from Gupta Wholesalers',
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
  const [isPersisting, setIsPersisting] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<any | null>(null);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState<number>(0);

  const recognitionRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialPrompt) {
      setTranscript(initialPrompt);
      setParsedData(null);
      setParseError(null);
    }
  }, [initialPrompt]);

  const cleanupAudio = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
      mediaRecorderRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    if (audioContextRef.current) {
      try {
        void audioContextRef.current.close();
      } catch {
        // ignore
      }
      audioContextRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }

    setIsListening(false);
    setAudioLevel(0);
  };

  useEffect(() => {
    return () => {
      cleanupAudio();
    };
  }, []);

  const startAudioMeter = async (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateMeter = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
        animFrameRef.current = requestAnimationFrame(updateMeter);
      };
      updateMeter();
    } catch (e) {
      console.warn('Audio meter initialization skipped:', e);
    }
  };

  const handleToggleMic = async () => {
    if (isListening) {
      cleanupAudio();
      return;
    }

    setParseError(null);
    setAppliedBanner(null);

    // 1. First, request microphone hardware permissions explicitly via navigator.mediaDevices
    let stream: MediaStream | null = null;
    audioChunksRef.current = [];

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        void startAudioMeter(stream);

        // Start media recorder
        try {
          const recorder = new MediaRecorder(stream);
          mediaRecorderRef.current = recorder;
          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) audioChunksRef.current.push(e.data);
          };
          recorder.start();
        } catch {
          // ignore
        }
      } catch (micErr: any) {
        console.warn('Microphone hardware access warning:', micErr);
        if (micErr.name === 'NotAllowedError' || micErr.name === 'PermissionDeniedError') {
          setParseError('Microphone permission was denied in your browser. Please allow microphone access in your browser address bar.');
          return;
        }
      }
    }

    // 2. Check Web Speech API
    const win = window as any;
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition || win.mozSpeechRecognition || win.msSpeechRecognition;

    if (!SpeechRecognition) {
      setIsListening(true);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      // Select speech recognition language
      if (selectedLang === 'English') {
        recognition.lang = 'en-IN';
      } else if (selectedLang === 'Telugu') {
        recognition.lang = 'te-IN';
      } else {
        recognition.lang = 'hi-IN'; // Works for Hindi and Hinglish
      }

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        const spoken = (finalTranscript || interimTranscript).trim();
        if (spoken) {
          setTranscript(spoken);
        }

        if (finalTranscript.trim()) {
          cleanupAudio();
          void handleParse(finalTranscript.trim());
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('SpeechRecognition error:', event.error);
        if (event.error === 'network') {
          setParseError('Voice speech recognition was interrupted by browser network restrictions. You can type any transaction below or click an example prompt.');
        } else if (event.error === 'no-speech') {
          setParseError('No speech was detected. Please speak closer to your microphone or click an example prompt.');
        } else if (event.error === 'not-allowed') {
          setParseError('Microphone permission blocked. Please enable microphone permissions in your browser address bar.');
        }
        cleanupAudio();
      };

      recognition.onend = () => {
        cleanupAudio();
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch (err: any) {
      cleanupAudio();
      console.error('Failed to initialize speech recognition:', err);
      setParseError(`Could not start speech listener: ${err.message || 'Browser speech API failed'}`);
    }
  };

  const handleParse = async (textOverride?: string) => {
    const queryText = (textOverride ?? transcript).trim();
    if (!queryText) return;

    setIsParsing(true);
    setParseError(null);
    setAppliedBanner(null);
    setParsedData(null);

    try {
      // Send to n8n AI voice processor -> get structured interpretation
      const result = await processVoiceTranscript(queryText);
      setParsedData(result);
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'AI Interpretation failed.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleConfirmAndPersist = async () => {
    if (!parsedData || !parsedData.readyTransactionPayload) return;

    setIsPersisting(true);
    setParseError(null);

    try {
      const response = await sendN8nTransaction(parsedData.readyTransactionPayload);

      if (response.status === 'FAILED') {
        throw new Error(response.message || 'Transaction could not be persisted into Excel.');
      }

      setAppliedBanner(`✓ Confirmed & Persisted to Excel! ${response.message}`);

      // Map to legacy action for UI state update
      const p = parsedData.readyTransactionPayload;
      const tData = p.transactionData;
      const legacyAction: ParsedVoiceAction = {
        intent:
          p.transactionType === 'RECORD_SALE'
            ? tData.paymentMethod === 'CREDIT'
              ? 'udhaar_add'
              : 'sale'
            : p.transactionType === 'RECORD_PAYMENT'
            ? 'udhaar_payment'
            : p.transactionType === 'RECORD_EXPENSE'
            ? 'expense'
            : 'stock_add',
        customerName: tData.customerName || (p.transactionType === 'RECORD_SALE' ? 'Walk-in Customer' : ''),
        paymentMethod: tData.paymentMethod === 'CREDIT' ? 'Udhaar' : tData.paymentMethod === 'UPI' ? 'UPI' : 'Cash',
        items: tData.productName ? [
          {
            productId: tData.productId,
            name: tData.productName,
            quantity: tData.quantity || 1,
            unit: tData.unit || 'units',
            unitPrice: tData.unitPrice || (tData.total && tData.quantity ? Math.round(tData.total / tData.quantity) : tData.total || 0),
            lineTotal: tData.total || tData.amount || 0,
          },
        ] : [],
        totalAmount: tData.total || tData.amount || 0,
        expenseCategory: tData.category,
        expenseNote: tData.description || transcript,
        replyText: parsedData.interpretation.message,
      };

      onApplyParsedAction(transcript, legacyAction);
      setParsedData(null);
    } catch (err: any) {
      setParseError(err.message || 'Excel transaction write failed.');
    } finally {
      setIsPersisting(false);
    }
  };

  return (
    <div className={`space-y-5 ${compact ? 'p-1' : 'py-5 pb-16 max-w-4xl'}`}>
      {!compact && (
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Voice Bahi-Khata (AI + n8n + Excel)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Speak natural Hindi, Hinglish, English or Telugu. AI parses the intent, requires confirmation, then n8n updates Excel worksheets atomically.
          </p>
        </div>
      )}

      {/* Voice Input Container */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleToggleMic()}
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-md ${
                isListening
                  ? 'bg-rose-600 text-white animate-pulse ring-4 ring-rose-400/40 scale-105'
                  : 'bg-emerald-800 text-white hover:bg-emerald-900 active:scale-95'
              }`}
              title={isListening ? 'Stop listening' : 'Start microphone listening'}
            >
              <span className="material-symbols-outlined text-[28px]">
                {isListening ? 'mic' : 'mic_none'}
              </span>
            </button>
            <div>
              <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span>{isListening ? 'Listening... Speak now!' : 'Click Mic to Speak'}</span>
                {isListening && (
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                    <span className="text-xs text-rose-600 font-semibold">Active</span>
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500">
                {isListening ? 'Mic level active • Say your transaction' : 'Supports Hindi, Hinglish, English, Telugu'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-semibold">Language:</span>
            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              className="h-9 px-3 rounded-xl bg-slate-100 text-xs font-bold text-slate-800 border border-slate-200 focus:outline-none"
            >
              <option value="Hindi / Hinglish">Hindi / Hinglish (hi-IN)</option>
              <option value="English">English (en-IN)</option>
              <option value="Telugu">Telugu (te-IN)</option>
              <option value="Bhojpuri">Bhojpuri</option>
            </select>
          </div>
        </div>

        {/* Dynamic Voice Level Equalizer when listening */}
        {isListening && (
          <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-700">
              <span className="material-symbols-outlined text-[16px] animate-bounce">graphic_eq</span>
              <span>Capturing voice audio...</span>
            </div>
            <div className="flex-1 max-w-xs h-2 bg-rose-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-rose-600 transition-all duration-75"
                style={{ width: `${Math.max(15, audioLevel)}%` }}
              />
            </div>
            <button
              type="button"
              onClick={cleanupAudio}
              className="text-xs font-bold text-rose-800 hover:underline cursor-pointer"
            >
              Done Speaking
            </button>
          </div>
        )}

        {/* Input box */}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleParse();
            }}
            placeholder='Type or speak transaction, e.g. "5 packet doodh cash sale 135 rupaye" or "Anita ko 1 kg cheeni udhaar"'
            className="flex-1 h-12 px-4 rounded-xl bg-slate-50 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700/30 border border-slate-200"
          />
          <button
            type="button"
            disabled={isParsing || !transcript.trim()}
            onClick={() => void handleParse()}
            className="h-12 px-6 rounded-xl bg-emerald-800 text-white text-sm font-bold hover:bg-emerald-900 disabled:opacity-50 cursor-pointer shrink-0 transition-colors shadow-xs"
          >
            {isParsing ? 'AI Processing...' : 'Parse with AI'}
          </button>
        </div>

        {/* Quick Click Prompts */}
        <div className="space-y-1.5 pt-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Quick Vernacular Test Phrases (Click to Auto-Parse):
          </div>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_PROMPTS.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setTranscript(sample.text);
                  void handleParse(sample.text);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-left text-xs text-slate-800 border border-slate-200/80 transition-colors cursor-pointer"
              >
                <span className="font-bold text-emerald-800 mr-1">[{sample.lang}]:</span>
                <span>"{sample.text}"</span>
              </button>
            ))}
          </div>
        </div>

        {parseError && (
          <div className="p-3.5 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-xs font-semibold flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{parseError}</span>
          </div>
        )}

        {appliedBanner && (
          <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-300 text-xs font-semibold flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            <span>{appliedBanner}</span>
          </div>
        )}

        {/* AI CONFIRMATION CARD BEFORE EXCEL COMMIT */}
        {parsedData && (
          <div className="p-5 rounded-xl bg-emerald-50 border-2 border-emerald-300 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-800 text-[20px]">verified</span>
                <span className="text-sm font-bold text-slate-900">
                  Step 3: AI Confirmation Required
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-200 text-emerald-900">
                Model: {parsedData.interpretation.provider === 'fallback' ? 'Local NLP Engine' : (parsedData.interpretation.provider || 'AI Engine')} (Confidence: {(parsedData.interpretation.confidence * 100).toFixed(0)}%)
              </span>
            </div>

            <p className="text-sm text-slate-800 leading-relaxed italic bg-white p-3 rounded-lg border border-emerald-200">
              "{parsedData.interpretation.message}"
            </p>

            {/* Contextual Grid based on transactionType */}
            {parsedData.readyTransactionPayload.transactionType === 'RECORD_SALE' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Customer:</div>
                  <div className="font-bold text-sm text-slate-900 truncate">
                    {parsedData.readyTransactionPayload.transactionData.customerName || 'Walk-in Customer'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Product:</div>
                  <div className="font-bold text-sm text-slate-900 truncate">
                    {parsedData.readyTransactionPayload.transactionData.productName || 'Items'} ({parsedData.readyTransactionPayload.transactionData.quantity || 1} {parsedData.readyTransactionPayload.transactionData.unit || 'units'})
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Amount:</div>
                  <div className="font-bold text-sm text-emerald-800">
                    {formatINR(parsedData.readyTransactionPayload.transactionData.total || parsedData.readyTransactionPayload.transactionData.amount || 0)}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Payment Mode:</div>
                  <div className="font-bold text-sm text-amber-800">
                    {parsedData.readyTransactionPayload.transactionData.paymentMethod}
                  </div>
                </div>
              </div>
            )}

            {parsedData.readyTransactionPayload.transactionType === 'RECORD_PAYMENT' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Customer:</div>
                  <div className="font-bold text-sm text-slate-900 truncate">
                    {parsedData.readyTransactionPayload.transactionData.customerName || 'Customer'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Operation:</div>
                  <div className="font-bold text-sm text-indigo-700">Udhaar Repayment</div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Amount Received:</div>
                  <div className="font-bold text-sm text-emerald-800">
                    {formatINR(parsedData.readyTransactionPayload.transactionData.amount || 0)}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Payment Mode:</div>
                  <div className="font-bold text-sm text-amber-800">
                    {parsedData.readyTransactionPayload.transactionData.paymentMethod || 'CASH'}
                  </div>
                </div>
              </div>
            )}

            {parsedData.readyTransactionPayload.transactionType === 'RECORD_EXPENSE' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Expense Category:</div>
                  <div className="font-bold text-sm text-slate-900 truncate">
                    {parsedData.readyTransactionPayload.transactionData.category || 'Store Expense'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Note / Purpose:</div>
                  <div className="font-bold text-sm text-slate-700 truncate">
                    {parsedData.readyTransactionPayload.transactionData.description || 'Shop Expense'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Amount:</div>
                  <div className="font-bold text-sm text-rose-700">
                    {formatINR(parsedData.readyTransactionPayload.transactionData.amount || 0)}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Paid Via:</div>
                  <div className="font-bold text-sm text-amber-800">
                    {parsedData.readyTransactionPayload.transactionData.paymentMethod || 'CASH'}
                  </div>
                </div>
              </div>
            )}

            {parsedData.readyTransactionPayload.transactionType === 'ADD_INVENTORY' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Restock Product:</div>
                  <div className="font-bold text-sm text-slate-900 truncate">
                    {parsedData.readyTransactionPayload.transactionData.productName || 'Stock Item'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Quantity Inward:</div>
                  <div className="font-bold text-sm text-blue-700">
                    +{parsedData.readyTransactionPayload.transactionData.quantity || 1} {parsedData.readyTransactionPayload.transactionData.unit || 'units'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Supplier:</div>
                  <div className="font-bold text-sm text-slate-800 truncate">
                    {parsedData.readyTransactionPayload.transactionData.supplier || 'Gupta Wholesalers'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                  <div className="text-slate-500 font-medium">Status:</div>
                  <div className="font-bold text-sm text-emerald-800">
                    Ready to Restock
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setParsedData(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 text-slate-800 hover:bg-slate-300 cursor-pointer"
              >
                Cancel / Edit
              </button>
              <button
                type="button"
                disabled={isPersisting}
                onClick={() => void handleConfirmAndPersist()}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-50 cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                {isPersisting ? (
                  <>
                    <span className="material-symbols-outlined text-[16px] animate-spin">refresh</span>
                    <span>Persisting to Excel &amp; n8n...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">task_alt</span>
                    <span>Confirm &amp; Persist to Excel</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Voice History */}
      {!compact && voiceHistory.length > 0 && (
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Recent Voice Operations</h2>
          <div className="divide-y divide-slate-100">
            {voiceHistory.slice(0, 6).map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-medium text-slate-900">"{item.transcript}"</div>
                  <div className="text-slate-400 text-[11px]">{item.timestamp}</div>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[10px] text-slate-700">
                  {item.intent}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
