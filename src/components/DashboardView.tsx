import React, { useMemo, useState } from 'react';
import {
  CustomerRecord,
  NavPath,
  ProductItem,
  SaleTransaction,
  StoreSettingsState,
} from '../types';
import { formatINR, formatINRDecimal } from '../utils/format';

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

const HOURLY_CHART_DATA = [
  { label: '6 AM', x: 10, todayY: 160, yesterdayY: 150, todayVal: 420, yesterdayVal: 380 },
  { label: '8 AM', x: 85, todayY: 105, yesterdayY: 112, todayVal: 1650, yesterdayVal: 1410 },
  { label: '10 AM', x: 160, todayY: 50, yesterdayY: 80, todayVal: 2400, yesterdayVal: 1920 },
  { label: '12 PM', x: 235, todayY: 82, yesterdayY: 98, todayVal: 1480, yesterdayVal: 1290 },
  { label: '2 PM', x: 310, todayY: 112, yesterdayY: 126, todayVal: 980, yesterdayVal: 860 },
  { label: '4 PM', x: 385, todayY: 90, yesterdayY: 115, todayVal: 1320, yesterdayVal: 1080 },
  { label: '6 PM', x: 460, todayY: 36, yesterdayY: 64, todayVal: 2150, yesterdayVal: 1850 },
  { label: '8 PM', x: 500, todayY: 28, yesterdayY: 58, todayVal: 2050, yesterdayVal: 2130 },
  { label: '10 PM', x: 525, todayY: 34, yesterdayY: 72, todayVal: 1200, yesterdayVal: 990 },
];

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
  const [txFilter, setTxFilter] = useState<'ALL' | 'UPI' | 'UDHAAR'>('ALL');
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  const lowStockItems = useMemo(
    () =>
      products
        .filter((p) => p.stock <= p.threshold)
        .sort((a, b) => a.stock / a.threshold - b.stock / b.threshold)
        .slice(0, 4),
    [products],
  );

  const riceProduct = useMemo(
    () => products.find((p) => p.id === 'sku-rice') ?? lowStockItems[0],
    [products, lowStockItems],
  );

  const udhaarCustomers = useMemo(
    () =>
      customers
        .filter((c) => c.udhaarBalance > 0)
        .sort((a, b) => b.udhaarBalance - a.udhaarBalance)
        .slice(0, 4),
    [customers],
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
      .slice(0, 6);
  }, [transactions, txFilter, searchQuery]);

  const avgOrderValue =
    metrics.totalOrdersCount > 0 ? metrics.todaySales / metrics.totalOrdersCount : 0;

  const firstName = settings.ownerName.split(' ')[0] || 'Ravi';

  return (
    <div className="flex flex-col w-full pb-16">
      {/* Top Greeting & Live Store Telemetry */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 py-5">
        <div>
          <div className="flex items-center gap-2 text-on-surface">
            <h1 className="text-[28px] sm:text-[32px] leading-10 font-bold tracking-tight">
              Good morning, {firstName}
            </h1>
            <span className="text-2xl inline-block" aria-hidden="true">
              👋
            </span>
          </div>
          <p className="text-[14px] text-on-surface-variant flex flex-wrap items-center gap-2 mt-1">
            <span>Here&apos;s how your shop is doing today</span>
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-outline-variant" />
            <span className="font-semibold text-on-surface">
              {settings.storeName} ({settings.branchName})
            </span>
          </p>
        </div>

        {/* Live Status Indicators */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenVoiceModal()}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed shadow-xs hover:bg-primary-fixed-dim/80 transition-colors cursor-pointer"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
            </span>
            <span className="text-[12px] font-semibold">
              AI Voice Engine: Online ({settings.voiceLanguage} / English)
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleStoreOpen}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-high text-on-surface shadow-xs hover:bg-surface-dim transition-colors cursor-pointer"
            title="Toggle store Open/Closed status"
          >
            <span className="material-symbols-outlined material-symbols-filled text-primary text-[18px]">
              storefront
            </span>
            <span className="text-[12px] font-semibold">
              Store Status:{' '}
              <span className={settings.isOpen ? 'text-primary font-bold' : 'text-error font-bold'}>
                {settings.isOpen ? 'Open' : 'Closed'}
              </span>
            </span>
          </button>
        </div>
      </section>

      {/* Quick Action Drawer / Touch-Ready Command Strip */}
      <section className="grid grid-cols-2 md:grid-cols-5 gap-3 my-3">
        <button
          type="button"
          onClick={() => onOpenVoiceModal()}
          className="col-span-2 md:col-span-1 group relative flex items-center justify-center gap-3 p-4 rounded-xl bg-primary text-on-primary shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
        >
          <div className="relative flex items-center justify-center shrink-0">
            <span className="absolute inline-flex h-10 w-10 animate-ping rounded-full bg-primary-fixed opacity-40" />
            <div className="relative w-8 h-8 rounded-full bg-primary-container flex items-center justify-center">
              <span className="material-symbols-outlined material-symbols-filled text-[20px] text-on-primary-container">
                mic
              </span>
            </div>
          </div>
          <div className="flex flex-col text-left min-w-0">
            <span className="text-[14px] font-bold leading-tight truncate">Talk to DukaanOS</span>
            <span className="text-[11px] font-semibold text-on-primary/80 truncate">
              Voice Counter Billing
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenSaleModal}
          className="flex items-center gap-3 p-3.5 rounded-xl bg-surface-container-lowest text-on-surface shadow-xs hover:bg-surface-container-low transition-all cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed shrink-0">
            <span className="material-symbols-outlined text-[20px]">add_shopping_cart</span>
          </div>
          <div className="flex flex-col text-left min-w-0">
            <span className="text-[14px] font-semibold truncate">Record Sale</span>
            <span className="text-[11px] font-semibold text-on-surface-variant truncate">
              Quick POS Bill
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenExpenseModal}
          className="flex items-center gap-3 p-3.5 rounded-xl bg-surface-container-lowest text-on-surface shadow-xs hover:bg-surface-container-low transition-all cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed shrink-0 flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">payments</span>
          </div>
          <div className="flex flex-col text-left min-w-0">
            <span className="text-[14px] font-semibold truncate">Add Expense</span>
            <span className="text-[11px] font-semibold text-on-surface-variant truncate">
              Tea, Supplier, Bill
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenCustomerModal}
          className="flex items-center gap-3 p-3.5 rounded-xl bg-surface-container-lowest text-on-surface shadow-xs hover:bg-surface-container-low transition-all cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-surface-container text-on-surface shrink-0 flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">person_add</span>
          </div>
          <div className="flex flex-col text-left min-w-0">
            <span className="text-[14px] font-semibold truncate">Add Customer</span>
            <span className="text-[11px] font-semibold text-on-surface-variant truncate">
              Phone &amp; Udhaar
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenStockModal()}
          className="flex items-center gap-3 p-3.5 rounded-xl bg-surface-container-lowest text-on-surface shadow-xs hover:bg-surface-container-low transition-all cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-secondary-fixed text-on-secondary-fixed-variant shrink-0 flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">inventory</span>
          </div>
          <div className="flex flex-col text-left min-w-0">
            <span className="text-[14px] font-semibold truncate">Add Stock</span>
            <span className="text-[11px] font-semibold text-on-surface-variant truncate">
              Inward Delivery
            </span>
          </div>
        </button>
      </section>

      {/* KPI Metric Overview Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 my-2">
        {/* 1. Today's Sales */}
        <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs flex flex-col justify-between relative overflow-hidden hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[13px] tracking-[0.04em] font-bold uppercase text-on-surface-variant">
              Today&apos;s Sales
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary-fixed text-on-primary-fixed">
              <span className="material-symbols-outlined text-[14px]">arrow_upward</span>
              +{Math.max(1, Math.round(((metrics.todaySales - metrics.yesterdaySales) / metrics.yesterdaySales) * 100))}%
            </span>
          </div>
          <div className="my-3">
            <div className="font-numeric text-[36px] leading-[44px] font-bold text-on-surface tracking-tight tabular-nums">
              {formatINR(metrics.todaySales)}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[13px]">
              <span className="text-on-surface-variant tabular-nums">
                {metrics.totalOrdersCount} orders completed
              </span>
              <span className="text-outline-variant">•</span>
              <span className="text-primary font-semibold text-[12px]">Peak: ₹2.4k/hr</span>
            </div>
          </div>
          <div className="w-full pt-1">
            <svg className="w-full h-8 overflow-visible" preserveAspectRatio="none" viewBox="0 0 160 32">
              <defs>
                <linearGradient id="salesGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#004328" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#004328" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0,28 Q25,25 45,18 T90,20 T125,8 T160,4 L160,32 L0,32 Z"
                fill="url(#salesGrad)"
              />
              <path
                d="M0,28 Q25,25 45,18 T90,20 T125,8 T160,4"
                fill="none"
                stroke="#004328"
                strokeLinecap="round"
                strokeWidth="2.5"
              />
              <circle cx="160" cy="4" fill="#004328" r="3" />
            </svg>
          </div>
        </div>

        {/* 2. Cash Received Breakdown */}
        <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[13px] tracking-[0.04em] font-bold uppercase text-on-surface-variant">
              Cash Received
            </span>
            <span className="material-symbols-outlined material-symbols-filled text-[20px] text-primary">
              account_balance_wallet
            </span>
          </div>
          <div className="my-3">
            <div className="font-numeric text-[36px] leading-[44px] font-bold text-on-surface tracking-tight tabular-nums">
              {formatINR(metrics.cashReceivedTotal)}
            </div>
            <div className="text-[13px] text-on-surface-variant mt-1 tabular-nums">
              {metrics.cashReceivedPct}% collected immediately
            </div>
          </div>
          <div className="pt-2">
            <div className="w-full bg-surface-container rounded-full h-2 flex overflow-hidden">
              <div
                className="bg-primary h-full rounded-l-full transition-all"
                style={{ width: `${metrics.upiSharePct}%` }}
              />
              <div
                className="bg-secondary-container h-full rounded-r-full transition-all"
                style={{ width: `${metrics.cashSharePct}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[12px] font-semibold mt-2 tabular-nums">
              <span className="text-primary flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-primary inline-block" />
                UPI {formatINR(metrics.upiSales)}
              </span>
              <span className="text-secondary flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-secondary-container inline-block" />
                Cash {formatINR(metrics.cashSales)}
              </span>
            </div>
          </div>
        </div>

        {/* 3. Udhaar Given */}
        <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] tracking-[0.04em] font-bold uppercase text-on-surface-variant">
              Udhaar Given
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-error-container text-on-error-container flex items-center gap-1 whitespace-nowrap">
              <span className="material-symbols-outlined text-[13px]">warning</span>
              {metrics.udhaarCustomersToday} Customers
            </span>
          </div>
          <div className="my-3">
            <div className="font-numeric text-[36px] leading-[44px] font-bold text-error tracking-tight tabular-nums">
              {formatINR(metrics.udhaarToday)}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[13px] text-on-surface-variant tabular-nums">
                {metrics.udhaarSharePct}% of today&apos;s total volume
              </span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-surface-container-low flex items-center justify-between">
            <span className="text-[12px] font-semibold text-on-surface-variant">
              Auto SMS sent: {metrics.udhaarCustomersToday}/{metrics.udhaarCustomersToday}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('udhaar')}
              className="text-[12px] font-bold text-secondary hover:underline flex items-center gap-0.5 cursor-pointer"
            >
              Khata <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </button>
          </div>
        </div>

        {/* 4. Estimated Profit */}
        <div className="p-5 rounded-2xl bg-primary text-on-primary shadow-xs flex flex-col justify-between relative overflow-hidden hover:shadow-md transition-shadow">
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-primary-container opacity-50 pointer-events-none" />
          <div className="flex items-center justify-between relative z-10">
            <span className="text-[13px] tracking-[0.04em] font-bold uppercase text-primary-fixed">
              Estimated Profit
            </span>
            <span className="p-1 rounded-lg bg-primary-container text-on-primary">
              <span className="material-symbols-outlined text-[18px]">trending_up</span>
            </span>
          </div>
          <div className="my-3 relative z-10">
            <div className="font-numeric text-[36px] leading-[44px] font-bold text-primary-fixed tracking-tight tabular-nums">
              {formatINR(metrics.estimatedProfit)}
            </div>
            <div className="text-[13px] text-primary-fixed-dim mt-1 tabular-nums">
              {metrics.profitMarginPct}% net operational margin
            </div>
          </div>
          <div className="pt-2 relative z-10 flex items-center justify-between text-[12px] font-medium text-primary-fixed tabular-nums">
            <span>Cost of Goods: {formatINR(metrics.costOfGoods)}</span>
            <span className="font-bold">Healthy ✨</span>
          </div>
        </div>
      </section>

      {/* Sales Chart & Peak Hours Analytic Section */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 my-3">
        {/* Big Chart Bento: 2 Cols */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-surface-container-lowest shadow-xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                  Store Sales Trend
                </h2>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-primary-fixed text-on-primary-fixed">
                  Real-time
                </span>
              </div>
              <p className="text-[14px] text-on-surface-variant">
                Comparative performance: Today vs Yesterday
              </p>
            </div>
            <div className="flex items-center gap-3 text-[12px] font-semibold tabular-nums">
              <div className="flex items-center gap-1.5 text-on-surface">
                <span className="w-3 h-3 rounded-full bg-primary inline-block" />
                <span>Today ({formatINR(metrics.todaySales)})</span>
              </div>
              <div className="flex items-center gap-1.5 text-on-surface-variant">
                <span className="w-3 h-3 rounded-full bg-surface-dim inline-block" />
                <span>Yesterday ({formatINR(metrics.yesterdaySales)})</span>
              </div>
            </div>
          </div>

          {/* Interactive SVG Chart Area */}
          <div className="relative w-full h-56 pt-2">
            <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 540 180">
              <line stroke="#f0f3ff" strokeWidth="1" x1="0" x2="540" y1="30" y2="30" />
              <line stroke="#f0f3ff" strokeWidth="1" x1="0" x2="540" y1="75" y2="75" />
              <line stroke="#f0f3ff" strokeWidth="1" x1="0" x2="540" y1="120" y2="120" />
              <line stroke="#f0f3ff" strokeWidth="1" x1="0" x2="540" y1="165" y2="165" />

              <path
                d="M10,150 C70,140 110,65 160,80 C210,95 270,130 330,125 C390,120 440,55 520,70"
                fill="none"
                stroke="#cfdaf2"
                strokeDasharray="4 4"
                strokeWidth="2.5"
              />

              <defs>
                <linearGradient id="todayArea" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#004328" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#004328" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              <path
                d="M10,160 C70,150 110,40 160,50 C210,60 270,120 330,105 C390,90 440,25 520,30 L520,180 L10,180 Z"
                fill="url(#todayArea)"
              />
              <path
                d="M10,160 C70,150 110,40 160,50 C210,60 270,120 330,105 C390,90 440,25 520,30"
                fill="none"
                stroke="#004328"
                strokeLinecap="round"
                strokeWidth="3.5"
              />

              <circle cx="160" cy="50" fill="#fe932c" r="5" stroke="#ffffff" strokeWidth="2" />
              <circle cx="480" cy="28" fill="#004328" r="5" stroke="#ffffff" strokeWidth="2" />

              {HOURLY_CHART_DATA.map((pt, idx) => (
                <g key={pt.label}>
                  <circle
                    cx={pt.x}
                    cy={pt.todayY}
                    r={hoveredPointIdx === idx ? 6 : 4}
                    fill={hoveredPointIdx === idx ? '#fe932c' : 'transparent'}
                    stroke={hoveredPointIdx === idx ? '#ffffff' : 'transparent'}
                    strokeWidth="2"
                  />
                  <rect
                    x={pt.x - 24}
                    y={0}
                    width={48}
                    height={180}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredPointIdx(idx)}
                    onMouseLeave={() => setHoveredPointIdx(null)}
                  />
                </g>
              ))}
            </svg>

            <div className="absolute left-[24%] top-2 bg-secondary-fixed text-on-secondary-fixed px-2 py-0.5 rounded shadow-xs text-[11px] font-bold pointer-events-none">
              Morning Rush (8-11 AM)
            </div>
            <div className="absolute right-[6%] top-0 bg-primary text-on-primary px-2 py-0.5 rounded shadow-xs text-[11px] font-bold pointer-events-none">
              Evening Rush (6-9 PM)
            </div>

            {hoveredPointIdx !== null && (
              <div
                className="absolute bottom-2 right-2 bg-inverse-surface text-inverse-on-surface px-3 py-1.5 rounded-xl text-[12px] shadow-md pointer-events-none tabular-nums"
              >
                <span className="font-bold">{HOURLY_CHART_DATA[hoveredPointIdx].label}:</span>{' '}
                Today {formatINR(HOURLY_CHART_DATA[hoveredPointIdx].todayVal)} · Yesterday{' '}
                {formatINR(HOURLY_CHART_DATA[hoveredPointIdx].yesterdayVal)}
              </div>
            )}
          </div>

          <div className="flex justify-between items-center pt-3 text-[11px] text-on-surface-variant font-medium tabular-nums">
            <span>6 AM</span>
            <span>8 AM</span>
            <span>10 AM</span>
            <span>12 PM</span>
            <span>2 PM</span>
            <span>4 PM</span>
            <span>6 PM</span>
            <span>8 PM</span>
            <span>10 PM</span>
          </div>
        </div>

        {/* AI Voice Counter Interaction Tile */}
        <div className="p-6 rounded-2xl bg-surface-container-low shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined material-symbols-filled text-primary text-[22px]">
                  graphic_eq
                </span>
                <span className="text-[18px] font-semibold text-on-surface">
                  Voice Bahi-Khata
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed">
                Hindi AI
              </span>
            </div>
            <p className="text-[14px] text-on-surface-variant mt-1.5">
              Speak in natural everyday vernacular to bill items or adjust khata instantly.
            </p>

            <button
              type="button"
              onClick={() =>
                onOpenVoiceModal('Ramesh ko 2 packet Amul doodh aur 1 kg cheeni udhaar likho')
              }
              className="w-full text-left mt-4 p-3.5 rounded-xl bg-surface-container-lowest space-y-2 shadow-xs hover:ring-2 hover:ring-primary/20 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2 text-primary text-[12px] font-semibold">
                <span className="material-symbols-outlined text-[16px]">record_voice_over</span>
                <span>Example Voice Input (Tap to try):</span>
              </div>
              <p className="text-[14px] italic text-on-surface bg-surface-container-low p-2 rounded-lg leading-snug">
                &ldquo;Ramesh ko 2 packet Amul doodh aur 1 kg cheeni udhaar likho&rdquo;
              </p>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant pt-1">
                <span>DukaanOS Auto-mapped:</span>
                <span className="font-bold text-primary">₹142 added to Ramesh&apos;s Khata</span>
              </div>
            </button>
          </div>

          <div className="pt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onOpenVoiceModal()}
              className="w-full py-3 rounded-xl bg-primary text-on-primary text-[14px] font-bold flex items-center justify-center gap-2 shadow-md hover:bg-primary-container transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">mic</span>
              <span>Tap to Speak Bill Now</span>
            </button>
            <span className="text-center text-[11px] font-semibold text-on-surface-variant">
              Supports: Bhojpuri, Punjabi, Gujarati, Hindi &amp; English
            </span>
          </div>
        </div>
      </section>

      {/* Split Lower Grid: Low Stock, Udhaar Dues, AI Kirana Insight */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 my-3">
        {/* Card 1: Low Stock Alerts */}
        <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-secondary-fixed flex items-center justify-center text-on-secondary-fixed-variant">
                  <span className="material-symbols-outlined text-[18px]">warning</span>
                </div>
                <h3 className="text-[18px] font-semibold text-on-surface">Low Stock Alerts</h3>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-secondary-fixed text-on-secondary-fixed-variant tabular-nums">
                {metrics.lowStockCount} items low
              </span>
            </div>
            <p className="text-[14px] text-on-surface-variant mb-3">
              Reorder before evening rush starts.
            </p>

            <div className="space-y-2.5">
              {lowStockItems.length === 0 ? (
                <div className="p-4 rounded-xl bg-surface-container-low text-center text-[13px] text-on-surface-variant">
                  All inventory items are well stocked above thresholds.
                </div>
              ) : (
                lowStockItems.map((item, idx) => {
                  const isCritical = idx < 2 || item.stock <= item.threshold * 0.35;
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[14px] font-bold text-on-surface truncate">
                          {item.name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5 tabular-nums">
                          <span
                            className={`font-numeric text-[13px] font-bold ${
                              isCritical ? 'text-error' : 'text-secondary'
                            }`}
                          >
                            {item.stock} {item.unit} left
                          </span>
                          <span className="text-outline-variant text-[11px]">
                            • Threshold: {item.threshold} {item.unit}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenStockModal(item, Math.max(10, item.threshold))}
                        className={`shrink-0 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
                          isCritical
                            ? 'bg-primary text-on-primary hover:bg-primary-container shadow-xs'
                            : 'bg-surface-container-highest text-on-surface hover:bg-surface-dim'
                        }`}
                      >
                        {idx === 0 ? 'Restock' : 'Reorder'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('inventory')}
            className="mt-3 pt-2 text-center text-[12px] font-bold text-primary hover:underline flex items-center justify-center gap-1 cursor-pointer"
          >
            Manage Full Inventory ({metrics.totalCatalogSkuCount} items){' '}
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>

        {/* Card 2: Top Outstanding Udhaar */}
        <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-error-container flex items-center justify-center text-on-error-container">
                  <span className="material-symbols-outlined text-[18px]">menu_book</span>
                </div>
                <h3 className="text-[18px] font-semibold text-on-surface">
                  Credit Dues (Udhaar)
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-error-container text-on-error-container tabular-nums">
                {formatINR(metrics.totalOutstandingUdhaar)} due
              </span>
            </div>
            <p className="text-[14px] text-on-surface-variant mb-3">
              Pending balances requiring reminder.
            </p>

            <div className="space-y-2.5">
              {udhaarCustomers.length === 0 ? (
                <div className="p-4 rounded-xl bg-surface-container-low text-center text-[13px] text-on-surface-variant">
                  Zero pending Udhaar! All customer accounts are settled.
                </div>
              ) : (
                udhaarCustomers.map((cust, idx) =>
                  idx === 0 ? (
                    <div
                      key={cust.id}
                      className="p-3 rounded-xl bg-surface-container-low flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[14px] font-bold text-on-surface">{cust.name}</p>
                          <span className="text-[11px] font-medium text-error flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-error inline-block" />
                            {cust.overdueDays > 0
                              ? `${cust.overdueDays} days overdue`
                              : 'Due today'}
                          </span>
                        </div>
                        <div className="font-numeric text-[18px] font-bold text-error tabular-nums">
                          {formatINR(cust.udhaarBalance)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onOpenWhatsAppModal(cust)}
                          className="flex-1 py-1.5 px-2 rounded-lg bg-primary text-on-primary text-[11px] font-semibold flex items-center justify-center gap-1 hover:bg-primary-container transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[14px]">send</span>{' '}
                          WhatsApp
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenReceiveCashModal(cust)}
                          className="flex-1 py-1.5 px-2 rounded-lg bg-surface-container-highest text-on-surface text-[11px] font-semibold hover:bg-surface-dim transition-colors cursor-pointer"
                        >
                          Receive Cash
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      key={cust.id}
                      className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between"
                    >
                      <div>
                        <p className="text-[14px] font-bold text-on-surface">{cust.name}</p>
                        <span
                          className={`text-[11px] font-medium ${
                            cust.overdueDays >= 5
                              ? 'text-secondary'
                              : cust.overdueDays === 0
                                ? 'text-primary-container font-semibold'
                                : 'text-on-surface-variant'
                          }`}
                        >
                          {cust.overdueDays > 0
                            ? `${cust.overdueDays} days overdue`
                            : 'Due today'}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="font-numeric text-[16px] font-bold text-on-surface tabular-nums">
                          {formatINR(cust.udhaarBalance)}
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenReceiveCashModal(cust)}
                            className="text-on-surface-variant hover:text-on-surface text-[11px] font-semibold cursor-pointer"
                          >
                            Settle
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenWhatsAppModal(cust)}
                            className="text-primary hover:underline text-[11px] font-bold flex items-center gap-0.5 cursor-pointer"
                          >
                            Remind <span className="material-symbols-outlined text-[12px]">chat</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ),
                )
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('udhaar')}
            className="mt-3 pt-2 text-center text-[12px] font-bold text-primary hover:underline flex items-center justify-center gap-1 cursor-pointer"
          >
            Open Bahi-Khata Ledger{' '}
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>

        {/* Card 3: AI Kirana Business Insight */}
        <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs flex flex-col justify-between relative overflow-hidden">
          <div className="flex flex-col">
            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
                  <span className="material-symbols-outlined text-[18px]">neurology</span>
                </div>
                <h3 className="text-[18px] font-semibold text-on-surface">AI Kirana Insight</h3>
              </div>
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-on-primary">
                <span className="material-symbols-outlined text-[12px]">auto_awesome</span> Smart Alert
              </span>
            </div>

            <div className="p-4 rounded-xl bg-gradient-to-br from-surface-container-low via-surface-container to-surface-container-high relative overflow-hidden">
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined material-symbols-filled text-primary text-[24px] shrink-0 mt-0.5">
                  lightbulb
                </span>
                <div className="space-y-2">
                  <p className="text-[14px] text-on-surface leading-relaxed">
                    Your rice sales are{' '}
                    <strong className="text-primary font-bold">23% higher this week</strong>{' '}
                    compared to last month. Rice stock is critically low (
                    <span className="text-error font-bold tabular-nums">
                      {riceProduct ? `${riceProduct.stock} ${riceProduct.unit}` : '4 kg'} left
                    </span>
                    ).
                  </p>
                  <p className="text-[13px] text-on-surface-variant font-medium">
                    Recommendation: Order at least 25 kg today before the 6 PM evening rush to avoid
                    stockout.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-primary-fixed/60 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-primary text-[20px] shrink-0">
                  mic
                </span>
                <span className="text-[13px] text-on-primary-fixed font-semibold truncate">
                  &ldquo;Order 25kg Rice from Supplier&rdquo;
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenStockModal(riceProduct, 25)}
                className="shrink-0 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-[12px] font-bold hover:bg-primary-container shadow-xs transition-all cursor-pointer"
              >
                Order Now
              </button>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-surface-container-low flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-on-surface-variant uppercase">
                  Estimated Lost Revenue if Not Restocked
                </span>
                <span className="font-numeric text-[18px] text-error font-bold tabular-nums">
                  ₹1,850 tonight
                </span>
              </div>
              <div className="text-right shrink-0">
                <span className="inline-block px-2 py-0.5 rounded bg-error-container text-on-error-container text-[11px] font-bold">
                  High Impact
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-between text-on-surface-variant text-[12px] font-medium">
            <span>Supplier: M/s Gupta Wholesalers</span>
            <span className="text-primary font-bold">Est. Delivery: 45 min</span>
          </div>
        </div>
      </section>

      {/* Live Counter Transactions Feed */}
      <section className="mt-3 p-6 rounded-2xl bg-surface-container-lowest shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 gap-2">
          <div>
            <h3 className="text-[18px] font-semibold text-on-surface flex items-center gap-2">
              <span>Live Counter Transactions</span>
              <span className="inline-block w-2 h-2 rounded-full bg-primary animate-ping" />
            </h3>
            <p className="text-[14px] text-on-surface-variant">
              Real-time point of sale recordings from today
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(
              [
                { key: 'ALL', label: 'All Modes' },
                { key: 'UPI', label: 'UPI Only' },
                { key: 'UDHAAR', label: 'Udhaar Only' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setTxFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  txFilter === tab.key
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead>
              <tr className="text-on-surface-variant font-bold text-[11px] uppercase bg-surface-container-low/50">
                <th className="py-3 px-4 rounded-l-xl">Time &amp; ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Items Summary</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-center rounded-r-xl">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-low">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-on-surface-variant">
                    No matching transactions found for this filter.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-surface-container-low/60 transition-colors group"
                  >
                    <td className="py-3 px-4 tabular-nums">
                      <div className="font-semibold text-on-surface">{tx.time}</div>
                      <div className="text-[11px] text-on-surface-variant font-mono">{tx.id}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-on-surface block">{tx.customerName}</span>
                      <span className="block text-[11px] text-on-surface-variant">
                        {tx.customerSubtext}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-on-surface-variant max-w-xs truncate">
                      {tx.itemsSummary}
                    </td>
                    <td className="py-3 px-4">
                      {tx.paymentMethod === 'UPI' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-primary-fixed text-on-primary-fixed whitespace-nowrap">
                          <span className="material-symbols-outlined text-[13px]">
                            qr_code_scanner
                          </span>
                          UPI ({tx.upiProvider || 'QR'})
                        </span>
                      )}
                      {tx.paymentMethod === 'Udhaar' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-error-container text-on-error-container whitespace-nowrap">
                          <span className="material-symbols-outlined text-[13px]">menu_book</span>
                          Udhaar Added
                        </span>
                      )}
                      {tx.paymentMethod === 'Cash' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-secondary-fixed text-on-secondary-fixed-variant whitespace-nowrap">
                          <span className="material-symbols-outlined text-[13px]">payments</span>
                          Cash
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`font-numeric text-[18px] font-bold tabular-nums ${
                          tx.paymentMethod === 'Udhaar' ? 'text-error' : 'text-on-surface'
                        }`}
                      >
                        {formatINR(tx.amount)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => onOpenReceiptModal(tx)}
                        title="Print / WhatsApp Receipt"
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          {tx.paymentMethod === 'Udhaar' ? 'send_to_mobile' : 'receipt'}
                        </span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 pt-3 border-t border-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-on-surface-variant text-[14px]">
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span>
              Showing last {filteredTransactions.length} of {metrics.totalOrdersCount} orders
            </span>
            <span className="text-outline-variant">•</span>
            <span className="text-primary font-semibold">
              Average order value: {formatINRDecimal(avgOrderValue)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sales')}
            className="text-[12px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
          >
            View All {metrics.totalOrdersCount} Sales Records{' '}
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
        </div>
      </section>
    </div>
  );
};
