import React, { useState } from 'react';
import {
  BusinessMemoryFact,
  CustomerRecord,
  ExpenseRecord,
  ProductItem,
  StoreSettingsState,
} from '../types';
import { formatINR } from '../utils/format';

interface BusinessMemoryViewProps {
  facts: BusinessMemoryFact[];
  products: ProductItem[];
  customers: CustomerRecord[];
  expenses: ExpenseRecord[];
  todaySales: number;
  estimatedProfit: number;
}

export const BusinessMemoryView: React.FC<BusinessMemoryViewProps> = ({
  facts,
  products,
  customers,
  expenses,
  todaySales,
  estimatedProfit,
}) => {
  const [question, setQuestion] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [askError, setAskError] = useState<string | null>(null);

  const askMemory = async (qOverride?: string) => {
    const q = (qOverride ?? question).trim();
    if (!q) return;
    setIsAsking(true);
    setAskError(null);
    try {
      const response = await fetch('/api/business-memory/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          storeContext: {
            todaySales,
            estimatedProfit,
            lowStockProducts: products
              .filter((p) => p.stock <= p.threshold)
              .map((p) => ({ name: p.name, stock: p.stock, unit: p.unit, supplier: p.supplier })),
            udhaarDues: customers
              .filter((c) => c.udhaarBalance > 0)
              .map((c) => ({ name: c.name, balance: c.udhaarBalance, overdueDays: c.overdueDays })),
            recentExpenses: expenses.slice(0, 4),
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not query Business Memory.');
      }
      setAnswer(data.answer);
    } catch (err: unknown) {
      setAskError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="py-5 space-y-5 pb-16">
      <div>
        <h1 className="text-[28px] font-bold text-on-surface tracking-tight">
          Business Memory (AI)
        </h1>
        <p className="text-[14px] text-on-surface-variant">
          Long-term Kirana knowledge learned from your daily sales, customer habits, and supplier
          timings
        </p>
      </div>

      {/* Ask Business Memory Box */}
      <div className="p-6 rounded-2xl bg-surface-container-lowest shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[22px]">neurology</span>
          <h2 className="text-[18px] font-semibold text-on-surface">
            Ask Your Store Memory
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void askMemory();
            }}
            placeholder="e.g. Sham ke rush ke liye sabse pehle kya mangwana chahiye?"
            className="flex-1 h-11 px-4 rounded-xl bg-surface-container-low text-[14px] focus:outline-none focus:ring-2 focus:ring-primary/25"
          />
          <button
            type="button"
            disabled={isAsking || !question.trim()}
            onClick={() => void askMemory()}
            className="h-11 px-5 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container disabled:opacity-50 cursor-pointer shrink-0"
          >
            {isAsking ? 'Thinking...' : 'Ask Memory'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            'Which items should I reorder before 6 PM?',
            'Kaunse customers ka udhaar sabse zyada overdue hai?',
            'How is my profit margin looking today?',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setQuestion(preset);
                void askMemory(preset);
              }}
              className="px-3 py-1.5 rounded-lg bg-surface-container-low text-[12px] font-medium text-on-surface hover:bg-surface-container cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>

        {askError && (
          <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-[13px]">
            {askError}
          </div>
        )}

        {answer && (
          <div className="p-4 rounded-xl bg-primary-fixed/45 border border-primary/20 text-[14px] text-on-surface leading-relaxed">
            {answer}
          </div>
        )}
      </div>

      {/* Learned Facts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {facts.map((fact) => (
          <div
            key={fact.id}
            className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  {fact.category}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low text-[11px] font-bold text-on-surface">
                  {fact.impactLabel}
                </span>
              </div>
              <h3 className="text-[16px] font-bold text-on-surface">{fact.title}</h3>
              <p className="text-[13px] text-on-surface-variant mt-1.5 leading-relaxed">
                {fact.detail}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface StoreSettingsViewProps {
  settings: StoreSettingsState;
  onUpdateSettings: (next: StoreSettingsState) => void;
  onResetDemoData: () => void;
  todaySales: number;
}

export const StoreSettingsView: React.FC<StoreSettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetDemoData,
  todaySales,
}) => {
  const [form, setForm] = useState<StoreSettingsState>(settings);
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(form);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="py-5 space-y-5 pb-16 max-w-4xl">
      <div>
        <h1 className="text-[28px] font-bold text-on-surface tracking-tight">Store Settings</h1>
        <p className="text-[14px] text-on-surface-variant">
          Configure {settings.storeName} details, UPI QR merchant ID, and Voice Bahi-Khata language
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="p-6 rounded-2xl bg-surface-container-lowest shadow-xs space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Store Name
            </label>
            <input
              type="text"
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Locality / Branch
            </label>
            <input
              type="text"
              value={form.branchName}
              onChange={(e) => setForm({ ...form, branchName: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Owner Name
            </label>
            <input
              type="text"
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Merchant UPI ID
            </label>
            <input
              type="text"
              value={form.upiId}
              onChange={(e) => setForm({ ...form, upiId: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              GSTIN
            </label>
            <input
              type="text"
              value={form.gstNumber}
              onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[14px] font-mono"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Primary Voice Language
            </label>
            <select
              value={form.voiceLanguage}
              onChange={(e) =>
                setForm({
                  ...form,
                  voiceLanguage: e.target.value as StoreSettingsState['voiceLanguage'],
                })
              }
              className="w-full h-11 px-3 rounded-xl bg-surface-container-low text-[14px]"
            >
              <option value="Hindi / Hinglish">Hindi / Hinglish</option>
              <option value="Bhojpuri">Bhojpuri</option>
              <option value="Punjabi">Punjabi</option>
              <option value="Gujarati">Gujarati</option>
              <option value="English">English</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2">
          <label className="flex items-center gap-2 text-[14px] font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={form.isOpen}
              onChange={(e) => setForm({ ...form, isOpen: e.target.checked })}
              className="w-4 h-4 accent-primary"
            />
            <span>Store Currently Open</span>
          </label>
          <label className="flex items-center gap-2 text-[14px] font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={form.autoSmsUdhaar}
              onChange={(e) => setForm({ ...form, autoSmsUdhaar: e.target.checked })}
              className="w-4 h-4 accent-primary"
            />
            <span>Auto SMS on Udhaar Credit</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-surface-container-low">
          <button
            type="button"
            onClick={onResetDemoData}
            className="px-4 py-2 rounded-xl bg-error-container text-on-error-container text-[13px] font-bold cursor-pointer"
          >
            Reset Demo Store Data ({formatINR(todaySales)})
          </button>

          <div className="flex items-center gap-3">
            {savedToast && (
              <span className="text-[13px] font-bold text-primary">Settings saved!</span>
            )}
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container cursor-pointer"
            >
              Save Store Settings
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
