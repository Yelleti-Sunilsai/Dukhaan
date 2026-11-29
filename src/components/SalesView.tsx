import React, { useMemo, useState } from 'react';
import { PaymentMethod, SaleTransaction } from '../types';
import { formatINR, formatINRDecimal } from '../utils/format';

interface SalesViewProps {
  transactions: SaleTransaction[];
  totalOrdersCount: number;
  todaySales: number;
  upiSales: number;
  cashSales: number;
  udhaarToday: number;
  searchQuery: string;
  onOpenSaleModal: () => void;
  onOpenReceiptModal: (tx: SaleTransaction) => void;
}

export const SalesView: React.FC<SalesViewProps> = ({
  transactions,
  totalOrdersCount,
  todaySales,
  upiSales,
  cashSales,
  udhaarToday,
  searchQuery,
  onOpenSaleModal,
  onOpenReceiptModal,
}) => {
  const [filter, setFilter] = useState<'ALL' | PaymentMethod>('ALL');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filter !== 'ALL' && tx.paymentMethod !== filter) return false;
      if (q) {
        return `${tx.id} ${tx.customerName} ${tx.itemsSummary} ${tx.paymentMethod}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [transactions, filter, searchQuery]);

  const exportCsv = () => {
    const header = ['Order ID', 'Time', 'Customer', 'Items', 'Payment Method', 'Amount (INR)'];
    const rows = filtered.map((t) => [
      t.id,
      t.time,
      `"${t.customerName.replace(/"/g, '""')}"`,
      `"${t.itemsSummary.replace(/"/g, '""')}"`,
      t.paymentMethod,
      String(t.amount),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dukaanos-sales.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="py-5 space-y-5 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold text-on-surface tracking-tight">
            Sales &amp; POS Register
          </h1>
          <p className="text-[14px] text-on-surface-variant">
            All counter bills, UPI QR settlements, and Udhaar entries for today
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[13px] font-semibold hover:bg-surface-container flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onOpenSaleModal}
            className="px-4 py-2.5 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
            <span>New POS Bill</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-surface-container-lowest shadow-xs">
          <span className="text-[11px] font-bold uppercase text-on-surface-variant">
            Total Today ({totalOrdersCount} Bills)
          </span>
          <div className="font-numeric text-[26px] font-bold text-on-surface mt-1 tabular-nums">
            {formatINR(todaySales)}
          </div>
          <span className="text-[12px] text-primary font-semibold tabular-nums">
            Avg Bill: {formatINRDecimal(totalOrdersCount > 0 ? todaySales / totalOrdersCount : 0)}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest shadow-xs">
          <span className="text-[11px] font-bold uppercase text-on-surface-variant">
            UPI Collected
          </span>
          <div className="font-numeric text-[26px] font-bold text-primary mt-1 tabular-nums">
            {formatINR(upiSales)}
          </div>
          <span className="text-[12px] text-on-surface-variant">PhonePe, GooglePay &amp; Paytm</span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest shadow-xs">
          <span className="text-[11px] font-bold uppercase text-on-surface-variant">
            Cash Drawer
          </span>
          <div className="font-numeric text-[26px] font-bold text-secondary mt-1 tabular-nums">
            {formatINR(cashSales)}
          </div>
          <span className="text-[12px] text-on-surface-variant">Physical counter cash</span>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest shadow-xs">
          <span className="text-[11px] font-bold uppercase text-on-surface-variant">
            Credit (Udhaar)
          </span>
          <div className="font-numeric text-[26px] font-bold text-error mt-1 tabular-nums">
            {formatINR(udhaarToday)}
          </div>
          <span className="text-[12px] text-on-surface-variant">Auto SMS sent</span>
        </div>
      </div>

      {/* Table Card */}
      <div className="p-6 rounded-2xl bg-surface-container-lowest shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[18px] font-semibold text-on-surface">Transaction History</h2>
          <div className="flex items-center gap-1.5">
            {(['ALL', 'UPI', 'Cash', 'Udhaar'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer ${
                  filter === tab
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                {tab === 'ALL' ? 'All Modes' : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead>
              <tr className="text-on-surface-variant font-bold text-[11px] uppercase bg-surface-container-low/60">
                <th className="py-3 px-4 rounded-l-xl">Time &amp; ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Items Summary</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-center rounded-r-xl">Bill</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-low">
              {filtered.map((tx) => (
                <tr key={tx.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="py-3 px-4 tabular-nums">
                    <div className="font-semibold text-on-surface">{tx.time}</div>
                    <div className="text-[11px] font-mono text-on-surface-variant">{tx.id}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-on-surface">{tx.customerName}</div>
                    <div className="text-[11px] text-on-surface-variant">{tx.customerSubtext}</div>
                  </td>
                  <td className="py-3 px-4 text-on-surface-variant">{tx.itemsSummary}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        tx.paymentMethod === 'UPI'
                          ? 'bg-primary-fixed text-on-primary-fixed'
                          : tx.paymentMethod === 'Udhaar'
                            ? 'bg-error-container text-on-error-container'
                            : 'bg-secondary-fixed text-on-secondary-fixed-variant'
                      }`}
                    >
                      {tx.paymentMethod}
                      {tx.upiProvider ? ` (${tx.upiProvider})` : ''}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-numeric text-[16px] font-bold tabular-nums">
                    {formatINR(tx.amount)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => onOpenReceiptModal(tx)}
                      className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container cursor-pointer"
                      title="Open Digital Bill"
                    >
                      <span className="material-symbols-outlined text-[18px]">receipt</span>
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-on-surface-variant">
                    No sales match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
