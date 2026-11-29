import React, { useMemo } from 'react';
import { ExpenseRecord, ProductItem, SaleTransaction } from '../types';
import { formatINR } from '../utils/format';

interface ExpensesViewProps {
  expenses: ExpenseRecord[];
  onOpenExpenseModal: () => void;
  searchQuery: string;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  expenses,
  onOpenExpenseModal,
  searchQuery,
}) => {
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((e) =>
      q ? `${e.title} ${e.category} ${e.note}`.toLowerCase().includes(q) : true,
    );
  }, [expenses, searchQuery]);

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const cashExpenses = expenses
    .filter((e) => e.paymentMode === 'Cash')
    .reduce((s, e) => s + e.amount, 0);

  return (
    <div className="py-5 space-y-5 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold text-on-surface tracking-tight">
            Store Expenses Register
          </h1>
          <p className="text-[14px] text-on-surface-variant">
            Daily supplier purchases, staff tea, inward cartage, and shop utilities
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenExpenseModal}
          className="px-4 py-2.5 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">payments</span>
          <span>Add Expense</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs">
          <span className="text-[11px] font-bold uppercase text-on-surface-variant">
            Total Logged Expenses
          </span>
          <div className="font-numeric text-[30px] font-bold text-on-surface mt-1 tabular-nums">
            {formatINR(totalExpenses)}
          </div>
          <span className="text-[12px] text-on-surface-variant">{expenses.length} vouchers</span>
        </div>
        <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs">
          <span className="text-[11px] font-bold uppercase text-on-surface-variant">
            Cash Paid from Galla
          </span>
          <div className="font-numeric text-[30px] font-bold text-secondary mt-1 tabular-nums">
            {formatINR(cashExpenses)}
          </div>
          <span className="text-[12px] text-on-surface-variant">Deducted from cash drawer</span>
        </div>
        <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs">
          <span className="text-[11px] font-bold uppercase text-on-surface-variant">
            UPI / Bank Expenses
          </span>
          <div className="font-numeric text-[30px] font-bold text-primary mt-1 tabular-nums">
            {formatINR(totalExpenses - cashExpenses)}
          </div>
          <span className="text-[12px] text-on-surface-variant">Digital vendor settlements</span>
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-surface-container-lowest shadow-xs overflow-x-auto">
        <table className="w-full text-left text-[14px]">
          <thead>
            <tr className="text-on-surface-variant font-bold text-[11px] uppercase bg-surface-container-low/60">
              <th className="py-3 px-4 rounded-l-xl">Time &amp; ID</th>
              <th className="py-3 px-4">Title &amp; Note</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Paid Via</th>
              <th className="py-3 px-4 text-right rounded-r-xl">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-low">
            {filtered.map((exp) => (
              <tr key={exp.id} className="hover:bg-surface-container-low/50">
                <td className="py-3 px-4 tabular-nums">
                  <div className="font-semibold text-on-surface">{exp.time}</div>
                  <div className="text-[11px] font-mono text-on-surface-variant">{exp.id}</div>
                </td>
                <td className="py-3 px-4">
                  <div className="font-bold text-on-surface">{exp.title}</div>
                  <div className="text-[12px] text-on-surface-variant">{exp.note}</div>
                </td>
                <td className="py-3 px-4 text-on-surface-variant">{exp.category}</td>
                <td className="py-3 px-4">
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-surface-container text-on-surface">
                    {exp.paymentMode}
                  </span>
                </td>
                <td className="py-3 px-4 text-right font-numeric text-[16px] font-bold text-error tabular-nums">
                  {formatINR(exp.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

interface AnalyticsViewProps {
  products: ProductItem[];
  transactions: SaleTransaction[];
  metrics: {
    todaySales: number;
    estimatedProfit: number;
    profitMarginPct: number;
    upiSales: number;
    cashSales: number;
    udhaarToday: number;
  };
}

const WEEKLY_TREND = [
  { day: 'Mon', sales: 10200, profit: 2550 },
  { day: 'Tue', sales: 9850, profit: 2420 },
  { day: 'Wed', sales: 11400, profit: 2910 },
  { day: 'Thu', sales: 10920, profit: 2780 },
  { day: 'Fri', sales: 11900, profit: 3080 },
  { day: 'Sat', sales: 14100, profit: 3680 },
];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  products,
  metrics,
}) => {
  const weekWithToday = [
    ...WEEKLY_TREND,
    { day: 'Today', sales: metrics.todaySales, profit: metrics.estimatedProfit },
  ];
  const maxSales = Math.max(...weekWithToday.map((d) => d.sales), 15000);

  const categoryDistribution = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      map[p.category] = (map[p.category] ?? 0) + p.price * Math.max(4, p.threshold);
    });
    const total = Object.values(map).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(map)
      .map(([name, val]) => ({
        name,
        share: Math.round((val / total) * 100),
      }))
      .sort((a, b) => b.share - a.share);
  }, [products]);

  return (
    <div className="py-5 space-y-5 pb-16">
      <div>
        <h1 className="text-[28px] font-bold text-on-surface tracking-tight">
          Kirana Store Analytics
        </h1>
        <p className="text-[14px] text-on-surface-variant">
          Weekly revenue vs margin performance, peak shopping hours, and category velocity
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 p-6 rounded-2xl bg-surface-container-lowest shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[18px] font-semibold text-on-surface">
                7-Day Revenue &amp; Gross Margin
              </h2>
              <p className="text-[13px] text-on-surface-variant">
                Consistent 25–26% Kirana net operational margin
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed text-[12px] font-bold tabular-nums">
              Today Margin: {metrics.profitMarginPct}%
            </span>
          </div>

          <div className="h-56 flex items-end justify-between gap-3 pt-6">
            {weekWithToday.map((d) => {
              const barPct = Math.round((d.sales / maxSales) * 100);
              const profitPct = Math.round((d.profit / maxSales) * 100);
              const isToday = d.day === 'Today';
              return (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-numeric text-[11px] font-bold text-on-surface-variant tabular-nums">
                    {formatINR(d.sales)}
                  </span>
                  <div className="w-full max-w-[44px] h-40 bg-surface-container-low rounded-xl flex flex-col justify-end overflow-hidden relative">
                    <div
                      className={`w-full rounded-t-xl transition-all ${
                        isToday ? 'bg-primary' : 'bg-primary-container/70'
                      }`}
                      style={{ height: `${barPct}%` }}
                    />
                    <div
                      className="w-full bg-secondary-container/90 absolute bottom-0 left-0 right-0"
                      style={{ height: `${profitPct}%` }}
                    />
                  </div>
                  <span
                    className={`text-[12px] font-bold ${
                      isToday ? 'text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    {d.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-surface-container-lowest shadow-xs space-y-4">
          <h2 className="text-[18px] font-semibold text-on-surface">Category Mix</h2>
          <div className="space-y-3">
            {categoryDistribution.map((c) => (
              <div key={c.name} className="space-y-1">
                <div className="flex justify-between text-[13px] font-semibold tabular-nums">
                  <span className="text-on-surface">{c.name}</span>
                  <span className="font-numeric text-primary">{c.share}%</span>
                </div>
                <div className="h-2 rounded-full bg-surface-container-low overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${c.share}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-surface-container-low space-y-2 text-[13px] tabular-nums">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">UPI Share</span>
              <span className="font-numeric font-bold text-primary">
                {formatINR(metrics.upiSales)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Cash Share</span>
              <span className="font-numeric font-bold text-secondary">
                {formatINR(metrics.cashSales)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Udhaar Share</span>
              <span className="font-numeric font-bold text-error">
                {formatINR(metrics.udhaarToday)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
