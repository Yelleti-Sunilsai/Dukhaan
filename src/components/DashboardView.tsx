import React, { useMemo, useState } from 'react';
import {
  CustomerRecord,
  NavPath,
  ProductItem,
  SaleTransaction,
  StoreSettingsState,
} from '../types';
import { formatINR } from '../utils/format';

interface DashboardViewProps {
  settings: StoreSettingsState;
  onToggleStoreOpen: () => void;
  onNavigate: (path: NavPath) => void;
  onOpenVoiceModal: (presetPrompt?: string) => void;
  onOpenSaleModal: () => void;
  onOpenExpenseModal: () => void;
  onOpenCustomerModal: () => void;
  onOpenStockModal: (product?: ProductItem, defaultQty?: number) => void;
  onOpenWhatsAppModal: (customer: CustomerRecord) => void;
  onOpenReceiveCashModal: (customer: CustomerRecord) => void;
  onOpenReceiptModal: (tx: SaleTransaction) => void;
  transactions: SaleTransaction[];
  products: ProductItem[];
  customers: CustomerRecord[];
  searchQuery: string;
  metrics: {
    todaySales: number;
    totalOrdersCount: number;
    upiSales: number;
    cashSales: number;
    cashReceivedTotal: number;
    udhaarToday: number;
    udhaarCustomersToday: number;
    estimatedProfit: number;
    costOfGoods: number;
    profitMarginPct: number;
    cashReceivedPct: number;
    upiSharePct: number;
    cashSharePct: number;
    udhaarSharePct: number;
    yesterdaySales: number;
    totalCatalogSkuCount: number;
    totalOutstandingUdhaar: number;
    lowStockCount: number;
  };
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  settings,
  onToggleStoreOpen,
  onNavigate,
  onOpenVoiceModal,
  onOpenSaleModal,
  onOpenExpenseModal,
  onOpenCustomerModal,
  onOpenStockModal,
  onOpenWhatsAppModal,
  onOpenReceiveCashModal,
  onOpenReceiptModal,
  transactions,
  products,
  customers,
  searchQuery,
  metrics,
}) => {
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'SALES_TREND' | 'INVENTORY_ALERTS' | 'UDHAAR_KHATA'>(
    'OVERVIEW'
  );
  const [txFilter, setTxFilter] = useState<'ALL' | 'UPI' | 'UDHAAR'>('ALL');

  const lowStockItems = useMemo(
    () =>
      products
        .filter((p) => p.stock <= p.threshold)
        .sort((a, b) => a.stock / a.threshold - b.stock / b.threshold)
        .slice(0, 5),
    [products]
  );

  const udhaarCustomers = useMemo(
    () =>
      customers
        .filter((c) => c.udhaarBalance > 0)
        .sort((a, b) => b.udhaarBalance - a.udhaarBalance)
        .slice(0, 5),
    [customers]
  );

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (txFilter === 'UPI' && tx.paymentMethod !== 'UPI') return false;
        if (txFilter === 'UDHAAR' && tx.paymentMethod !== 'Udhaar') return false;
        if (q) {
          const hay = `${tx.id} ${tx.customerName} ${tx.itemsSummary} ${tx.paymentMethod}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .slice(0, 8);
  }, [transactions, txFilter, searchQuery]);

  const firstName = settings.ownerName.split(' ')[0] || 'Ravi';

  return (
    <div className="flex flex-col w-full pb-16 space-y-6">
      {/* 1. HERO HEADER: CLEAN & CRISP */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Good morning, {firstName} 👋
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide uppercase ${
                settings.isOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}
            >
              {settings.isOpen ? 'Shop Open' : 'Shop Closed'}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1 flex items-center gap-2">
            <span>{settings.storeName} ({settings.branchName})</span>
            <span>•</span>
            <span className="text-emerald-700 font-medium flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Excel &amp; n8n Automation Engine Connected
            </span>
          </p>
        </div>

        {/* PRIMARY CALL-TO-ACTIONS */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenVoiceModal()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 text-white font-bold text-sm shadow hover:bg-emerald-900 transition-all cursor-pointer ring-4 ring-emerald-800/10 active:scale-95"
          >
            <span className="material-symbols-outlined text-[20px]">mic</span>
            <span>Speak Voice Bill</span>
          </button>

          <button
            type="button"
            onClick={onOpenSaleModal}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 text-slate-800 font-semibold text-sm hover:bg-slate-200 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-emerald-700">add_shopping_cart</span>
            <span>New Sale</span>
          </button>

          <button
            type="button"
            onClick={onOpenCustomerModal}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 text-slate-800 font-semibold text-sm hover:bg-slate-200 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-blue-600">person_add</span>
            <span>Add Customer</span>
          </button>

          <button
            type="button"
            onClick={onOpenExpenseModal}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 text-slate-800 font-semibold text-sm hover:bg-slate-200 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-amber-600">receipt_long</span>
            <span>Expense</span>
          </button>
        </div>
      </section>

      {/* 2. THE 4 ESSENTIAL STORE METRICS: INSTANT IDENTIFIABILITY */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Sales */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-emerald-500/50 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Today&apos;s Sales</span>
            <span className="flex items-center text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full text-xs font-bold">
              ↑ 14%
            </span>
          </div>
          <div className="mt-3 text-3xl font-black text-slate-900 tracking-tight">
            {formatINR(metrics.todaySales)}
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
            <span>{metrics.totalOrdersCount} orders done</span>
            <span className="font-semibold text-slate-700">Peak: ₹2.4k/hr</span>
          </div>
        </div>

        {/* Metric 2: Cash & UPI Received */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-emerald-500/50 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Cash &amp; UPI Received</span>
            <span className="text-emerald-700 bg-emerald-50 font-bold px-2 py-0.5 rounded-full text-xs">
              {metrics.cashReceivedPct}% Paid
            </span>
          </div>
          <div className="mt-3 text-3xl font-black text-emerald-700 tracking-tight">
            {formatINR(metrics.cashReceivedTotal)}
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-emerald-800 font-semibold">UPI: {formatINR(metrics.upiSales)}</span>
            <span className="text-amber-800 font-semibold">Cash: {formatINR(metrics.cashSales)}</span>
          </div>
        </div>

        {/* Metric 3: Udhaar Given */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-rose-400 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Today&apos;s Udhaar</span>
            <span className="text-rose-700 bg-rose-50 font-bold px-2 py-0.5 rounded-full text-xs">
              {metrics.udhaarCustomersToday} customers
            </span>
          </div>
          <div className="mt-3 text-3xl font-black text-rose-600 tracking-tight">
            {formatINR(metrics.udhaarToday)}
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
            <span>Total Ledger: {formatINR(metrics.totalOutstandingUdhaar)}</span>
            <button
              type="button"
              onClick={() => onNavigate('udhaar')}
              className="text-rose-600 font-bold hover:underline cursor-pointer"
            >
              Open Khata →
            </button>
          </div>
        </div>

        {/* Metric 4: Estimated Profit */}
        <div className="bg-emerald-900 rounded-2xl p-5 text-white shadow-xs">
          <div className="flex items-center justify-between text-emerald-200 text-xs font-bold uppercase tracking-wider">
            <span>Estimated Profit</span>
            <span className="bg-emerald-800 text-emerald-100 px-2 py-0.5 rounded-full text-xs font-bold">
              {metrics.profitMarginPct}% Margin
            </span>
          </div>
          <div className="mt-3 text-3xl font-black text-emerald-300 tracking-tight">
            {formatINR(metrics.estimatedProfit)}
          </div>
          <div className="mt-2 text-xs text-emerald-200 flex items-center justify-between pt-2 border-t border-emerald-800">
            <span>Cost of Goods: {formatINR(metrics.costOfGoods)}</span>
            <span className="font-bold text-emerald-100">Healthy ✨</span>
          </div>
        </div>
      </section>

      {/* 3. CLARITY TAB SELECTOR: KEEPS ALL FEATURES ACCESSIBLE WITHOUT OVERWHELM */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        {[
          { key: 'OVERVIEW', label: 'Store Overview & Quick Billing', icon: 'grid_view' },
          { key: 'SALES_TREND', label: 'Sales Trends & Peak Hours', icon: 'trending_up' },
          { key: 'INVENTORY_ALERTS', label: `Low Stock Alerts (${metrics.lowStockCount})`, icon: 'inventory_2' },
          { key: 'UDHAAR_KHATA', label: `Udhaar Balances (${udhaarCustomers.length})`, icon: 'menu_book' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as any)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              activeTab === tab.key
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB CONTENT 1: OVERVIEW & RECENT OPERATIONS */}
      {activeTab === 'OVERVIEW' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Live Transactions (2 Cols) */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Recent Customer Transactions</h2>
                <p className="text-xs text-slate-500">Live sales synced sequentially into Microsoft Excel</p>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-bold">
                {(['ALL', 'UPI', 'UDHAAR'] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setTxFilter(filter)}
                    className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      txFilter === filter ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            {filteredTransactions.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                No transactions recorded yet today.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    onClick={() => onOpenReceiptModal(tx)}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs ${
                          tx.paymentMethod === 'Udhaar'
                            ? 'bg-rose-100 text-rose-700'
                            : tx.paymentMethod === 'UPI'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {tx.paymentMethod === 'Udhaar' ? 'CREDIT' : tx.paymentMethod}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {tx.customerName}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {tx.itemsSummary || 'Counter Items'} • {tx.time}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-black text-slate-900">
                        {formatINR(tx.amount)}
                      </div>
                      <div className="text-[11px] font-medium text-slate-400 font-mono">
                        {tx.id}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Side Panel: Voice Bahi-Khata Quick Card & Business Memory Query */}
          <div className="space-y-6">
            {/* Voice Assistant Shortcut */}
            <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  AI Voice Counter
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              </div>
              <h3 className="text-base font-bold text-emerald-950">
                Speak vernacular Hindi, Hinglish or English to bill
              </h3>
              <p className="text-xs text-emerald-800 leading-relaxed">
                Try saying: <span className="font-semibold italic">&ldquo;Ramesh ko 2 kilo rice udhaar diya, 120 rupaye.&rdquo;</span>
              </p>
              <button
                type="button"
                onClick={() => onOpenVoiceModal('Ramesh ko 2 kilo rice udhaar diya, 120 rupaye.')}
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">mic</span>
                <span>Open Voice Bahi-Khata</span>
              </button>
            </div>

            {/* Quick Inventory & Udhaar Watchlist */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Urgent Store Watchlist
                </span>
                <span className="text-xs font-bold text-slate-700">
                  {lowStockItems.length} Low Stock
                </span>
              </div>
              <div className="space-y-2">
                {lowStockItems.slice(0, 3).map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs py-1">
                    <span className="font-semibold text-slate-800 truncate">{item.name}</span>
                    <span className="font-bold text-rose-600 shrink-0">
                      {item.stock} {item.unit} left
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('INVENTORY_ALERTS')}
                className="w-full py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                View All Low Stock Items
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: SALES TRENDS */}
      {activeTab === 'SALES_TREND' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Today vs Yesterday Sales Curve</h2>
              <p className="text-xs text-slate-500">Hourly sales volume with morning and evening peak hours</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-emerald-800">
                <span className="w-3 h-3 rounded-full bg-emerald-700 inline-block" />
                Today ({formatINR(metrics.todaySales)})
              </span>
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-3 h-3 rounded-full bg-slate-300 inline-block" />
                Yesterday ({formatINR(metrics.yesterdaySales)})
              </span>
            </div>
          </div>

          <div className="h-64 w-full pt-4">
            <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 540 180">
              <line stroke="#f1f5f9" strokeWidth="1" x1="0" x2="540" y1="30" y2="30" />
              <line stroke="#f1f5f9" strokeWidth="1" x1="0" x2="540" y1="90" y2="90" />
              <line stroke="#f1f5f9" strokeWidth="1" x1="0" x2="540" y1="150" y2="150" />
              <path
                d="M10,150 C70,140 110,65 160,80 C210,95 270,130 330,125 C390,120 440,55 520,70"
                fill="none"
                stroke="#cbd5e1"
                strokeDasharray="4 4"
                strokeWidth="2.5"
              />
              <path
                d="M10,160 C70,150 110,40 160,50 C210,60 270,120 330,105 C390,90 440,25 520,30 L520,180 L10,180 Z"
                fill="rgba(4, 120, 87, 0.12)"
              />
              <path
                d="M10,160 C70,150 110,40 160,50 C210,60 270,120 330,105 C390,90 440,25 520,30"
                fill="none"
                stroke="#047857"
                strokeLinecap="round"
                strokeWidth="3.5"
              />
              <circle cx="160" cy="50" fill="#f59e0b" r="6" stroke="#ffffff" strokeWidth="2" />
              <circle cx="480" cy="28" fill="#047857" r="6" stroke="#ffffff" strokeWidth="2" />
            </svg>
          </div>

          <div className="flex justify-between items-center text-xs text-slate-400 font-semibold pt-2">
            <span>6 AM</span>
            <span>8 AM (Morning Peak)</span>
            <span>12 PM</span>
            <span>4 PM</span>
            <span>8 PM (Evening Rush)</span>
            <span>10 PM</span>
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: INVENTORY ALERTS */}
      {activeTab === 'INVENTORY_ALERTS' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Inventory Below Reorder Threshold</h2>
              <p className="text-xs text-slate-500">Items requiring restock before evening business rush</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
            >
              Full Catalog ({metrics.totalCatalogSkuCount} items) →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {lowStockItems.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200/60 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-sm text-slate-900">{item.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Supplier: {item.supplier}
                  </div>
                  <div className="text-xs font-bold text-rose-600 mt-1">
                    Stock: {item.stock} {item.unit} (Threshold: {item.threshold} {item.unit})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenStockModal(item, item.threshold * 2)}
                  className="px-3.5 py-2 rounded-lg bg-emerald-800 text-white font-bold text-xs hover:bg-emerald-900 transition-colors shrink-0 cursor-pointer"
                >
                  Restock
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT 4: UDHAAR KHATA */}
      {activeTab === 'UDHAAR_KHATA' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Highest Outstanding Customer Dues</h2>
              <p className="text-xs text-slate-500">Send 1-click WhatsApp payment reminders or record cash collections</p>
            </div>
            <div className="text-sm font-black text-rose-600">
              Total Outstanding: {formatINR(metrics.totalOutstandingUdhaar)}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {udhaarCustomers.map((cust) => (
              <div
                key={cust.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200/60 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-sm text-slate-900">{cust.name}</div>
                    <div className="text-xs text-slate-500">{cust.phone}</div>
                    <div className="text-xs font-semibold text-rose-600 mt-1">
                      {cust.overdueDays > 0 ? `${cust.overdueDays} days overdue` : 'Due today'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-black text-rose-600">
                      {formatINR(cust.udhaarBalance)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-200/60">
                  <button
                    type="button"
                    onClick={() => onOpenWhatsAppModal(cust)}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-700 text-white font-bold text-xs hover:bg-emerald-800 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[14px]">send</span>
                    <span>WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenReceiveCashModal(cust)}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-slate-200 text-slate-800 font-bold text-xs hover:bg-slate-300 transition-colors cursor-pointer"
                  >
                    Receive Cash
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
