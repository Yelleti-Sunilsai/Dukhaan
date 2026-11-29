import React, { useMemo, useState } from 'react';
import { CustomerRecord } from '../types';
import { formatINR } from '../utils/format';

interface CustomersAndUdhaarViewProps {
  mode: 'customers' | 'udhaar';
  customers: CustomerRecord[];
  searchQuery: string;
  onOpenCustomerModal: () => void;
  onOpenWhatsAppModal: (customer: CustomerRecord) => void;
  onOpenReceiveCashModal: (customer: CustomerRecord) => void;
  onOpenSaleModal: () => void;
}

export const CustomersAndUdhaarView: React.FC<CustomersAndUdhaarViewProps> = ({
  mode,
  customers,
  searchQuery,
  onOpenCustomerModal,
  onOpenWhatsAppModal,
  onOpenReceiveCashModal,
  onOpenSaleModal,
}) => {
  const [segmentFilter, setSegmentFilter] = useState<string>('ALL');

  const totalUdhaar = useMemo(
    () => customers.reduce((sum, c) => sum + c.udhaarBalance, 0),
    [customers],
  );
  const overdue7Plus = useMemo(
    () =>
      customers
        .filter((c) => c.udhaarBalance > 0 && c.overdueDays >= 7)
        .reduce((sum, c) => sum + c.udhaarBalance, 0),
    [customers],
  );
  const activeCreditAccounts = useMemo(
    () => customers.filter((c) => c.udhaarBalance > 0).length,
    [customers],
  );

  const displayed = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (mode === 'udhaar' && c.udhaarBalance <= 0) return false;
        if (mode === 'customers' && segmentFilter !== 'ALL' && c.segment !== segmentFilter) {
          return false;
        }
        if (q) {
          return `${c.name} ${c.phone} ${c.segment}`.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => b.udhaarBalance - a.udhaarBalance);
  }, [customers, mode, segmentFilter, searchQuery]);

  return (
    <div className="py-5 space-y-5 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold text-on-surface tracking-tight">
            {mode === 'udhaar' ? 'Bahi-Khata (Udhaar Ledger)' : 'Store Customers Directory'}
          </h1>
          <p className="text-[14px] text-on-surface-variant">
            {mode === 'udhaar'
              ? 'Track pending credit balances, send 1-tap WhatsApp reminders, and settle cash'
              : 'Regular household shoppers, commercial buyers, and credit khata accounts'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSaleModal}
            className="px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[13px] font-semibold hover:bg-surface-container cursor-pointer"
          >
            + Record Credit Sale
          </button>
          <button
            type="button"
            onClick={onOpenCustomerModal}
            className="px-4 py-2.5 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">person_add</span>
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs">
          <span className="text-[11px] font-bold uppercase text-on-surface-variant">
            Total Outstanding Udhaar
          </span>
          <div className="font-numeric text-[30px] font-bold text-error mt-1 tabular-nums">
            {formatINR(totalUdhaar)}
          </div>
          <span className="text-[12px] text-on-surface-variant tabular-nums">
            Across {activeCreditAccounts} active Khata customers
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs">
          <span className="text-[11px] font-bold uppercase text-on-surface-variant">
            Overdue 7+ Days
          </span>
          <div className="font-numeric text-[30px] font-bold text-secondary mt-1 tabular-nums">
            {formatINR(overdue7Plus)}
          </div>
          <span className="text-[12px] text-on-surface-variant">
            Priority WhatsApp follow-up
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-primary text-on-primary shadow-xs">
          <span className="text-[11px] font-bold uppercase text-primary-fixed">
            Total Registered Buyers
          </span>
          <div className="font-numeric text-[30px] font-bold text-primary-fixed mt-1 tabular-nums">
            {customers.length}
          </div>
          <span className="text-[12px] text-primary-fixed-dim">
            Auto-SMS enabled for credit alerts
          </span>
        </div>
      </div>

      {mode === 'customers' && (
        <div className="flex flex-wrap gap-2">
          {['ALL', 'Regular Household', 'Commercial Buyer', 'Credit Regular'].map((seg) => (
            <button
              key={seg}
              type="button"
              onClick={() => setSegmentFilter(seg)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer ${
                segmentFilter === seg
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-lowest text-on-surface-variant'
              }`}
            >
              {seg === 'ALL' ? 'All Segments' : seg}
            </button>
          ))}
        </div>
      )}

      {/* List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {displayed.length === 0 ? (
          <div className="md:col-span-2 p-8 rounded-2xl bg-surface-container-lowest text-center text-on-surface-variant">
            {mode === 'udhaar'
              ? 'All Udhaar accounts are settled!'
              : 'No customers match your search.'}
          </div>
        ) : (
          displayed.map((cust) => (
            <div
              key={cust.id}
              className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[16px] font-bold text-on-surface">{cust.name}</h3>
                    {cust.reminderSent && (
                      <span className="px-2 py-0.5 rounded bg-primary-fixed text-on-primary-fixed text-[10px] font-bold">
                        Reminded
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-on-surface-variant mt-0.5 font-numeric">
                    {cust.phone} · {cust.segment}
                  </p>
                  <p className="text-[12px] text-on-surface-variant mt-1 tabular-nums">
                    Last visit: {cust.lastPurchase} · Lifetime spend: {formatINR(cust.totalSpent)}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] font-bold uppercase text-on-surface-variant block">
                    Udhaar Balance
                  </span>
                  <span
                    className={`font-numeric text-[22px] font-bold tabular-nums ${
                      cust.udhaarBalance > 0 ? 'text-error' : 'text-primary'
                    }`}
                  >
                    {formatINR(cust.udhaarBalance)}
                  </span>
                  {cust.udhaarBalance > 0 && (
                    <span className="block text-[11px] font-semibold text-secondary">
                      {cust.overdueDays > 0 ? `${cust.overdueDays} days overdue` : 'Due today'}
                    </span>
                  )}
                </div>
              </div>

              {cust.udhaarBalance > 0 && (
                <div className="flex items-center gap-2 pt-2 border-t border-surface-container-low">
                  <button
                    type="button"
                    onClick={() => onOpenWhatsAppModal(cust)}
                    className="flex-1 py-2 px-3 rounded-xl bg-primary text-on-primary text-[12px] font-bold flex items-center justify-center gap-1.5 hover:bg-primary-container cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">send</span>
                    <span>Send WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenReceiveCashModal(cust)}
                    className="flex-1 py-2 px-3 rounded-xl bg-surface-container-highest text-on-surface text-[12px] font-bold hover:bg-surface-dim cursor-pointer"
                  >
                    Receive Cash / UPI
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
