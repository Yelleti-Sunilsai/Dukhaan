import React, { useEffect, useMemo, useState } from 'react';
import {
  AddCustomerModal,
  AddExpenseModal,
  AddStockModal,
  ModalShell,
  OwnerProfileModal,
  ReceiptModal,
  ReceiveCashModal,
  RecordSaleModal,
  WhatsAppModal,
} from './components/ActionModals';
import { CustomersAndUdhaarView } from './components/CustomersAndUdhaarView';
import { DashboardView } from './components/DashboardView';
import { AnalyticsView, ExpensesView } from './components/ExpensesAndAnalyticsView';
import { Header } from './components/Header';
import { InventoryView } from './components/InventoryView';
import { BusinessMemoryView, StoreSettingsView } from './components/MemoryAndSettingsView';
import { SalesView } from './components/SalesView';
import { Sidebar } from './components/Sidebar';
import { VoiceAssistantView } from './components/VoiceAssistantView';
import {
  INITIAL_BASELINE_METRICS,
  INITIAL_CUSTOMERS,
  INITIAL_EXPENSES,
  INITIAL_MEMORY_FACTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_TRANSACTIONS,
  INITIAL_VOICE_HISTORY,
} from './data/initialStoreData';
import {
  CustomerRecord,
  ExpenseRecord,
  NavPath,
  NotificationItem,
  ParsedVoiceAction,
  PaymentMethod,
  ProductItem,
  SaleTransaction,
  StoreSettingsState,
  TransactionLineItem,
  VoiceHistoryEntry,
} from './types';
import { formatINR, getCurrentTimeLabel } from './utils/format';
import { sendN8nTransaction } from './services/n8nService';
import { fetchDashboardData, fetchIntegrationsStatus } from './services/dashboardService';

const STORAGE_KEY = 'dukaanos_store_state_v1';

interface PersistedState {
  products: ProductItem[];
  customers: CustomerRecord[];
  transactions: SaleTransaction[];
  expenses: ExpenseRecord[];
  voiceHistory: VoiceHistoryEntry[];
  settings: StoreSettingsState;
  notifications: NotificationItem[];
  settledCashToday: number;
  settledUpiToday: number;
}

function getDefaultState(): PersistedState {
  return {
    products: INITIAL_PRODUCTS,
    customers: INITIAL_CUSTOMERS,
    transactions: INITIAL_TRANSACTIONS,
    expenses: INITIAL_EXPENSES,
    voiceHistory: INITIAL_VOICE_HISTORY,
    settings: INITIAL_SETTINGS,
    notifications: INITIAL_NOTIFICATIONS,
    settledCashToday: 0,
    settledUpiToday: 0,
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const def = getDefaultState();
    return {
      products: parsed.products?.length ? parsed.products : def.products,
      customers: parsed.customers?.length ? parsed.customers : def.customers,
      transactions: parsed.transactions?.length ? parsed.transactions : def.transactions,
      expenses: parsed.expenses?.length ? parsed.expenses : def.expenses,
      voiceHistory: parsed.voiceHistory?.length ? parsed.voiceHistory : def.voiceHistory,
      settings: parsed.settings ?? def.settings,
      notifications: parsed.notifications ?? def.notifications,
      settledCashToday: parsed.settledCashToday ?? 0,
      settledUpiToday: parsed.settledUpiToday ?? 0,
    };
  } catch {
    return getDefaultState();
  }
}

export default function App() {
  const [store, setStore] = useState<PersistedState>(loadInitialState);
  const [activePath, setActivePath] = useState<NavPath>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal States
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [voicePresetPrompt, setVoicePresetPrompt] = useState<string | undefined>(undefined);
  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [stockModalState, setStockModalState] = useState<{
    open: boolean;
    product?: ProductItem;
    qty?: number;
  }>({ open: false });
  const [whatsAppCustomer, setWhatsAppCustomer] = useState<CustomerRecord | null>(null);
  const [receiveCashCustomer, setReceiveCashCustomer] = useState<CustomerRecord | null>(null);
  const [receiptTx, setReceiptTx] = useState<SaleTransaction | null>(null);
  const [ownerProfileOpen, setOwnerProfileOpen] = useState(false);

  // Load Live Data from Excel Backend & n8n Engine
  useEffect(() => {
    let mounted = true;
    const loadFromExcel = async () => {
      try {
        const dashboard = await fetchDashboardData();
        if (!mounted || !dashboard) return;

        setStore((prev) => {
          const excelProducts: ProductItem[] = (dashboard.products || []).map((p: any) => ({
            id: p.productId,
            name: p.name,
            category: p.category || 'Grains & Pulses',
            unit: p.unit || 'kg',
            price: Number(p.sellingPrice) || 0,
            costPrice: Number(p.purchasePrice) || 0,
            stock: Number(p.quantity) || 0,
            threshold: Number(p.lowStockThreshold) || 10,
            supplier: p.supplier || 'Direct Wholesaler',
          }));

          const excelCustomers: CustomerRecord[] = (dashboard.customers || []).map((c: any) => ({
            id: c.customerId,
            name: c.name,
            phone: c.phone || '',
            segment: Number(c.outstanding) > 0 ? 'Credit Regular' : 'Regular Household',
            udhaarBalance: Number(c.outstanding) || 0,
            overdueDays: Number(c.outstanding) > 0 ? 3 : 0,
            lastPurchase: 'Today',
            totalSpent: Number(c.totalPurchases) || 0,
          }));

          const excelTransactions: SaleTransaction[] = (dashboard.recentTransactions || []).map((s: any) => {
            const matchedCust = excelCustomers.find((c) => c.id === s.customerId);
            return {
              id: s.saleId,
              time: s.createdAt ? new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Today',
              customerId: s.customerId,
              customerName: matchedCust ? matchedCust.name : (s.customerId === 'cust-walkin' ? 'Walk-in Customer' : 'Counter Sale'),
              customerSubtext: s.paymentMethod,
              itemsSummary: 'Store Items',
              paymentMethod: s.paymentMethod === 'CREDIT' ? 'Udhaar' : s.paymentMethod === 'UPI' ? 'UPI' : 'Cash',
              amount: Number(s.total) || 0,
              costAmount: Math.round((Number(s.total) || 0) * 0.75),
            };
          });

          return {
            ...prev,
            products: excelProducts.length ? excelProducts : prev.products,
            customers: excelCustomers.length ? excelCustomers : prev.customers,
            transactions: excelTransactions.length ? excelTransactions : prev.transactions,
          };
        });
      } catch (e) {
        console.warn('Excel live sync notice:', e);
      }
    };

    void loadFromExcel();
    const interval = setInterval(loadFromExcel, 6000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Derived Store Metrics calculated directly from real store transactions & customer records
  const metrics = useMemo(() => {
    const txUpi = store.transactions
      .filter((t) => t.paymentMethod === 'UPI')
      .reduce((s, t) => s + t.amount, 0);
    const txCash = store.transactions
      .filter((t) => t.paymentMethod === 'Cash')
      .reduce((s, t) => s + t.amount, 0);
    const txUdhaar = store.transactions
      .filter((t) => t.paymentMethod === 'Udhaar')
      .reduce((s, t) => s + t.amount, 0);
    const txCost = store.transactions.reduce((s, t) => s + t.costAmount, 0);

    const upiSales = txUpi + store.settledUpiToday;
    const cashSales = txCash + store.settledCashToday;
    const udhaarToday = txUdhaar;
    const cashReceivedTotal = upiSales + cashSales;
    const todaySales = upiSales + cashSales + udhaarToday;

    const totalOrdersCount = store.transactions.length;
    const costOfGoods = txCost;
    const estimatedProfit = Math.max(0, todaySales - costOfGoods);
    const profitMarginPct = todaySales > 0 ? Math.round((estimatedProfit / todaySales) * 100) : 0;

    const cashReceivedPct =
      todaySales > 0 ? Math.min(100, Math.round((cashReceivedTotal / todaySales) * 100)) : 0;
    const upiSharePct =
      cashReceivedTotal > 0 ? Math.round((upiSales / cashReceivedTotal) * 100) : 0;
    const cashSharePct = Math.max(0, 100 - upiSharePct);
    const udhaarSharePct =
      todaySales > 0 ? Math.round((udhaarToday / todaySales) * 100) : 0;

    const udhaarCustomersToday = store.customers.filter((c) => c.udhaarBalance > 0).length;
    const totalOutstandingUdhaar = store.customers.reduce((s, c) => s + c.udhaarBalance, 0);
    const lowStockCount = store.products.filter((p) => p.stock <= p.threshold).length;
    const totalCatalogSkuCount = store.products.length;

    return {
      todaySales,
      totalOrdersCount,
      upiSales,
      cashSales,
      cashReceivedTotal,
      udhaarToday,
      udhaarCustomersToday,
      estimatedProfit,
      costOfGoods,
      profitMarginPct,
      cashReceivedPct,
      upiSharePct,
      cashSharePct,
      udhaarSharePct,
      yesterdaySales: Math.round(todaySales * 0.88),
      totalCatalogSkuCount,
      totalOutstandingUdhaar,
      lowStockCount,
    };
  }, [store]);

  const recordSale = (payload: {
    customerId?: string;
    customerName: string;
    customerSubtext: string;
    items: TransactionLineItem[];
    paymentMethod: PaymentMethod;
    upiProvider?: string;
    overrideTotal?: number;
    skipExcelSync?: boolean;
  }) => {
    const computedTotal =
      payload.overrideTotal ?? payload.items.reduce((sum, i) => sum + i.lineTotal, 0);
    const costAmount = payload.items.reduce((sum, item) => {
      const matched = store.products.find((p) => p.id === item.productId);
      const unitCost = matched ? matched.costPrice : Math.round(item.unitPrice * 0.78);
      return sum + unitCost * item.quantity;
    }, 0);

    const nextOrdNum = 9818 + store.transactions.length;
    const newTx: SaleTransaction = {
      id: `#ORD-${nextOrdNum}`,
      time: getCurrentTimeLabel(),
      customerId: payload.customerId,
      customerName: payload.customerName,
      customerSubtext: payload.customerSubtext,
      itemsSummary:
        payload.items.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(', ') ||
        'Counter Items',
      items: payload.items,
      paymentMethod: payload.paymentMethod,
      upiProvider: payload.upiProvider,
      amount: computedTotal,
      costAmount: costAmount || Math.round(computedTotal * 0.74),
    };

    setStore((prev) => {
      // Deduct stock
      const updatedProducts = prev.products.map((prod) => {
        const bought = payload.items.find(
          (i) =>
            i.productId === prod.id ||
            i.name.toLowerCase() === prod.name.toLowerCase(),
        );
        if (!bought) return prod;
        return { ...prod, stock: Math.max(0, prod.stock - bought.quantity) };
      });

      // Update customer spend & udhaar balance
      let updatedCustomers = prev.customers.map((cust) => {
        const isMatch =
          (payload.customerId && cust.id === payload.customerId) ||
          cust.name.toLowerCase() === payload.customerName.toLowerCase();
        if (!isMatch) return cust;
        return {
          ...cust,
          lastPurchase: 'Just now',
          totalSpent: cust.totalSpent + computedTotal,
          udhaarBalance:
            payload.paymentMethod === 'Udhaar'
              ? cust.udhaarBalance + computedTotal
              : cust.udhaarBalance,
        };
      });

      // Create customer if Udhaar for someone new
      if (
        payload.paymentMethod === 'Udhaar' &&
        payload.customerName !== 'Walk-in Customer' &&
        !updatedCustomers.some(
          (c) =>
            c.id === payload.customerId ||
            c.name.toLowerCase() === payload.customerName.toLowerCase(),
        )
      ) {
        updatedCustomers = [
          {
            id: `cust-${Date.now()}`,
            name: payload.customerName,
            phone: '+91 98000 00000',
            segment: 'Credit Regular',
            udhaarBalance: computedTotal,
            overdueDays: 0,
            lastPurchase: 'Just now',
            totalSpent: computedTotal,
          },
          ...updatedCustomers,
        ];
      }

      return {
        ...prev,
        products: updatedProducts,
        customers: updatedCustomers,
        transactions: [newTx, ...prev.transactions],
      };
    });

    // Synchronize to n8n Master Transaction Processor & Microsoft Excel (unless already synced)
    if (!payload.skipExcelSync) {
      void sendN8nTransaction({
        transactionId: newTx.id,
        storeId: 'store-main',
        transactionType: 'RECORD_SALE',
        source: 'MANUAL',
        transactionData: {
          customerName: payload.customerName,
          customerId: payload.customerId,
          productName: payload.items[0]?.name || 'Kirana items',
          productId: payload.items[0]?.productId,
          quantity: payload.items[0]?.quantity || 1,
          unitPrice: payload.items[0]?.unitPrice || computedTotal,
          total: computedTotal,
          paymentMethod: payload.paymentMethod === 'Udhaar' ? 'CREDIT' : payload.paymentMethod === 'UPI' ? 'UPI' : 'CASH',
        },
        timestamp: new Date().toISOString(),
      }).then(() => {
        showToast(`✓ Excel synchronized via n8n for ${newTx.id}`);
      }).catch((err) => {
        showToast(`⚠ Excel write error: ${err.message}`);
      });
    }

    showToast(
      `Bill ${newTx.id} (${formatINR(computedTotal)} via ${payload.paymentMethod}) recorded`,
    );
  };

  const addExpense = (payload: Omit<ExpenseRecord, 'id' | 'time'> & { skipExcelSync?: boolean }) => {
    const newExp: ExpenseRecord = {
      ...payload,
      id: `EXP-${202 + store.expenses.length}`,
      time: getCurrentTimeLabel(),
    };
    setStore((prev) => ({
      ...prev,
      expenses: [newExp, ...prev.expenses],
    }));
    if (!payload.skipExcelSync) {
      void sendN8nTransaction({
        transactionId: newExp.id,
        storeId: 'store-main',
        transactionType: 'RECORD_EXPENSE',
        source: 'MANUAL',
        transactionData: {
          category: payload.category,
          amount: payload.amount,
          description: payload.title,
          paymentMethod: payload.paymentMode.toUpperCase(),
        },
      }).catch(err => console.warn('Expense sync error:', err));
    }
    showToast(`Expense logged: ${newExp.title} (${formatINR(newExp.amount)})`);
  };

  const addCustomer = (payload: {
    name: string;
    phone: string;
    segment: CustomerRecord['segment'];
    udhaarBalance: number;
  }) => {
    const newCust: CustomerRecord = {
      id: `cust-${Date.now()}`,
      name: payload.name,
      phone: payload.phone,
      segment: payload.segment,
      udhaarBalance: payload.udhaarBalance,
      overdueDays: 0,
      lastPurchase: 'New customer',
      totalSpent: payload.udhaarBalance,
    };
    setStore((prev) => ({
      ...prev,
      customers: [newCust, ...prev.customers],
    }));
    showToast(`Customer ${newCust.name} added to directory`);
  };

  const restockProduct = (productId: string, quantity: number, supplier: string) => {
    const target = store.products.find((p) => p.id === productId);
    setStore((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, stock: p.stock + quantity, supplier } : p,
      ),
    }));
    showToast(
      `Restocked +${quantity} ${target?.unit ?? 'units'} of ${target?.name ?? 'item'} from ${supplier}`,
    );
  };

  const addNewSku = (sku: Omit<ProductItem, 'id'>) => {
    const created: ProductItem = { ...sku, id: `sku-${Date.now()}` };
    setStore((prev) => ({
      ...prev,
      products: [created, ...prev.products],
    }));
    showToast(`Added ${created.name} to inventory`);
  };

  const settleUdhaar = (customerId: string, amount: number, mode: 'Cash' | 'UPI', skipExcelSync?: boolean) => {
    const cust = store.customers.find((c) => c.id === customerId);
    setStore((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => {
        if (c.id !== customerId) return c;
        const remaining = Math.max(0, c.udhaarBalance - amount);
        return {
          ...c,
          udhaarBalance: remaining,
          overdueDays: remaining === 0 ? 0 : c.overdueDays,
        };
      }),
      settledCashToday: mode === 'Cash' ? prev.settledCashToday + amount : prev.settledCashToday,
      settledUpiToday: mode === 'UPI' ? prev.settledUpiToday + amount : prev.settledUpiToday,
    }));
    if (!skipExcelSync) {
      void sendN8nTransaction({
        transactionId: `tx-pay-${Date.now()}`,
        storeId: 'store-main',
        transactionType: 'RECORD_PAYMENT',
        source: 'MANUAL',
        transactionData: {
          customerId,
          customerName: cust?.name,
          amount,
          paymentMethod: mode.toUpperCase(),
        },
      }).catch(err => console.warn('Payment sync error:', err));
    }
    showToast(`Received ${formatINR(amount)} (${mode}) from ${cust?.name ?? 'customer'}`);
  };

  const markReminderSent = (customerId: string) => {
    const cust = store.customers.find((c) => c.id === customerId);
    setStore((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId ? { ...c, reminderSent: true } : c,
      ),
    }));
    showToast(`WhatsApp reminder marked sent for ${cust?.name ?? 'customer'}`);
  };

  const applyParsedVoiceAction = (transcript: string, action: ParsedVoiceAction) => {
    const matchedCustomer = store.customers.find(
      (c) =>
        c.name.toLowerCase() === action.customerName.toLowerCase() ||
        c.name.toLowerCase().includes(action.customerName.toLowerCase().split(' ')[0]) ||
        action.customerName.toLowerCase().includes(c.name.toLowerCase().split(' ')[0]),
    );

    if (action.intent === 'sale' || action.intent === 'udhaar_add') {
      const mode: PaymentMethod =
        action.intent === 'udhaar_add' ? 'Udhaar' : action.paymentMethod || 'Cash';
      recordSale({
        customerId: matchedCustomer?.id,
        customerName: matchedCustomer?.name || action.customerName || 'Walk-in Customer',
        customerSubtext: matchedCustomer?.phone || 'Voice Billing',
        items: action.items.length
          ? action.items
          : [
              {
                name: 'Counter Items',
                quantity: 1,
                unit: 'bill',
                unitPrice: action.totalAmount,
                lineTotal: action.totalAmount,
              },
            ],
        paymentMethod: mode,
        upiProvider: mode === 'UPI' ? 'PhonePe' : undefined,
        overrideTotal: action.totalAmount,
        skipExcelSync: true, // Already committed to Excel in VoiceAssistantView
      });
    } else if (action.intent === 'udhaar_payment') {
      const custId = matchedCustomer?.id;
      if (custId) {
        settleUdhaar(custId, action.totalAmount || 0, action.paymentMethod === 'UPI' ? 'UPI' : 'Cash', true);
      } else {
        setStore((prev) => ({
          ...prev,
          settledCashToday: action.paymentMethod === 'Cash' ? prev.settledCashToday + action.totalAmount : prev.settledCashToday,
          settledUpiToday: action.paymentMethod === 'UPI' ? prev.settledUpiToday + action.totalAmount : prev.settledUpiToday,
        }));
      }
    } else if (action.intent === 'expense') {
      addExpense({
        title: action.expenseNote || transcript,
        category: (action.expenseCategory === 'Refreshments' || action.expenseCategory === 'Tea & Staff'
          ? 'Tea & Staff'
          : action.expenseCategory === 'Utilities'
          ? 'Utilities'
          : action.expenseCategory === 'Logistics'
          ? 'Logistics'
          : action.expenseCategory === 'Supplier Purchase'
          ? 'Supplier Purchase'
          : 'Misc'),
        amount: action.totalAmount || 0,
        paymentMode: action.paymentMethod === 'UPI' ? 'UPI' : 'Cash',
        note: 'Logged via Voice Bahi-Khata',
        skipExcelSync: true, // Already committed to Excel in VoiceAssistantView
      });
    } else if (action.intent === 'stock_add') {
      action.items.forEach((it) => {
        const matchedProd = store.products.find(
          (p) =>
            p.id === it.productId ||
            p.name.toLowerCase().includes(it.name.toLowerCase().split(' ')[0]) ||
            it.name.toLowerCase().includes(p.name.toLowerCase().split(' ')[0]),
        );
        if (matchedProd) {
          restockProduct(matchedProd.id, Math.max(1, it.quantity), matchedProd.supplier);
        }
      });
    }

    const logEntry: VoiceHistoryEntry = {
      id: `VH-${Date.now()}`,
      timestamp: getCurrentTimeLabel(),
      transcript,
      intent: action.intent,
      summary: action.replyText,
      amount: action.totalAmount,
      applied: true,
    };

    setStore((prev) => ({
      ...prev,
      voiceHistory: [logEntry, ...prev.voiceHistory],
    }));
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <Sidebar
        activePath={activePath}
        onNavigate={(path) => setActivePath(path)}
        lowStockCount={metrics.lowStockCount}
        totalUdhaarDue={metrics.totalOutstandingUdhaar}
        settings={store.settings}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenOwnerProfile={() => setOwnerProfileOpen(true)}
      />

      <div className="lg:pl-72">
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenVoiceModal={() => {
            setVoicePresetPrompt(undefined);
            setVoiceModalOpen(true);
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenOwnerProfile={() => setOwnerProfileOpen(true)}
          notifications={store.notifications}
          onMarkAllNotificationsRead={() =>
            setStore((prev) => ({
              ...prev,
              notifications: prev.notifications.map((n) => ({ ...n, read: true })),
            }))
          }
          settings={store.settings}
        />

        <main className="w-full pt-16 bg-surface px-4 lg:px-6 min-h-screen">
          {activePath === 'dashboard' && (
            <DashboardView
              settings={store.settings}
              onToggleStoreOpen={() => {
                setStore((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, isOpen: !prev.settings.isOpen },
                }));
                showToast(
                  store.settings.isOpen
                    ? 'Store status updated to Closed'
                    : 'Store status updated to Open',
                );
              }}
              onNavigate={setActivePath}
              onOpenVoiceModal={(preset) => {
                setVoicePresetPrompt(preset);
                setVoiceModalOpen(true);
              }}
              onOpenSaleModal={() => setSaleModalOpen(true)}
              onOpenExpenseModal={() => setExpenseModalOpen(true)}
              onOpenCustomerModal={() => setCustomerModalOpen(true)}
              onOpenStockModal={(product, qty) =>
                setStockModalState({ open: true, product, qty })
              }
              onOpenWhatsAppModal={(c) => setWhatsAppCustomer(c)}
              onOpenReceiveCashModal={(c) => setReceiveCashCustomer(c)}
              onOpenReceiptModal={(tx) => setReceiptTx(tx)}
              transactions={store.transactions}
              products={store.products}
              customers={store.customers}
              searchQuery={searchQuery}
              metrics={metrics}
            />
          )}

          {activePath === 'voice-assistant' && (
            <VoiceAssistantView
              products={store.products}
              customers={store.customers}
              settings={store.settings}
              voiceHistory={store.voiceHistory}
              onApplyParsedAction={applyParsedVoiceAction}
            />
          )}

          {activePath === 'sales' && (
            <SalesView
              transactions={store.transactions}
              totalOrdersCount={metrics.totalOrdersCount}
              todaySales={metrics.todaySales}
              upiSales={metrics.upiSales}
              cashSales={metrics.cashSales}
              udhaarToday={metrics.udhaarToday}
              searchQuery={searchQuery}
              onOpenSaleModal={() => setSaleModalOpen(true)}
              onOpenReceiptModal={(tx) => setReceiptTx(tx)}
            />
          )}

          {activePath === 'inventory' && (
            <InventoryView
              products={store.products}
              totalCatalogSkuCount={metrics.totalCatalogSkuCount}
              searchQuery={searchQuery}
              onOpenStockModal={(product, qty) =>
                setStockModalState({ open: true, product, qty })
              }
              onAddNewSku={addNewSku}
            />
          )}

          {(activePath === 'customers' || activePath === 'udhaar') && (
            <CustomersAndUdhaarView
              mode={activePath}
              customers={store.customers}
              searchQuery={searchQuery}
              onOpenCustomerModal={() => setCustomerModalOpen(true)}
              onOpenWhatsAppModal={(c) => setWhatsAppCustomer(c)}
              onOpenReceiveCashModal={(c) => setReceiveCashCustomer(c)}
              onOpenSaleModal={() => setSaleModalOpen(true)}
            />
          )}

          {activePath === 'expenses' && (
            <ExpensesView
              expenses={store.expenses}
              onOpenExpenseModal={() => setExpenseModalOpen(true)}
              searchQuery={searchQuery}
            />
          )}

          {activePath === 'analytics' && (
            <AnalyticsView
              products={store.products}
              transactions={store.transactions}
              metrics={metrics}
            />
          )}

          {activePath === 'business-memory' && (
            <BusinessMemoryView
              facts={INITIAL_MEMORY_FACTS}
              products={store.products}
              customers={store.customers}
              expenses={store.expenses}
              todaySales={metrics.todaySales}
              estimatedProfit={metrics.estimatedProfit}
            />
          )}

          {activePath === 'settings' && (
            <StoreSettingsView
              settings={store.settings}
              onUpdateSettings={(next) => {
                setStore((prev) => ({ ...prev, settings: next }));
                showToast('Store settings saved');
              }}
              onResetDemoData={() => {
                localStorage.removeItem(STORAGE_KEY);
                setStore(getDefaultState());
                showToast('Demo store data reset to initial state');
              }}
              todaySales={metrics.todaySales}
            />
          )}
        </main>
      </div>

      {/* Floating Voice Assistant Action Button (matches Stitch HTML) */}
      <div className="fixed bottom-6 right-6 z-40 flex items-center">
        <button
          type="button"
          aria-label="Voice Assistant Action"
          onClick={() => {
            setVoicePresetPrompt(undefined);
            setVoiceModalOpen(true);
          }}
          className="h-16 w-16 rounded-full bg-primary-container text-on-primary flex items-center justify-center shadow-[0_12px_28px_rgba(13,92,58,0.25)] hover:scale-105 active:scale-95 transition-all group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[32px] group-hover:scale-110 transition-transform">
            mic
          </span>
        </button>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl bg-inverse-surface text-inverse-on-surface text-[13px] font-semibold shadow-xl flex items-center gap-2">
          <span className="material-symbols-outlined text-primary-fixed text-[18px]">
            check_circle
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Modals */}
      {voiceModalOpen && (
        <ModalShell
          title="Talk to DukaanOS — Voice Bahi-Khata"
          subtitle="Speak or type in Hindi, Hinglish, Bhojpuri, Punjabi, Gujarati, or English"
          onClose={() => setVoiceModalOpen(false)}
          maxWidth="max-w-3xl"
        >
          <VoiceAssistantView
            compact
            products={store.products}
            customers={store.customers}
            settings={store.settings}
            voiceHistory={store.voiceHistory}
            initialPrompt={voicePresetPrompt}
            onApplyParsedAction={applyParsedVoiceAction}
            onClose={() => setVoiceModalOpen(false)}
          />
        </ModalShell>
      )}

      {saleModalOpen && (
        <RecordSaleModal
          products={store.products}
          customers={store.customers}
          onClose={() => setSaleModalOpen(false)}
          onSubmitSale={recordSale}
        />
      )}

      {expenseModalOpen && (
        <AddExpenseModal
          onClose={() => setExpenseModalOpen(false)}
          onAddExpense={addExpense}
        />
      )}

      {customerModalOpen && (
        <AddCustomerModal
          onClose={() => setCustomerModalOpen(false)}
          onAddCustomer={addCustomer}
        />
      )}

      {stockModalState.open && (
        <AddStockModal
          products={store.products}
          initialProduct={stockModalState.product}
          initialQty={stockModalState.qty}
          onClose={() => setStockModalState({ open: false })}
          onRestock={restockProduct}
        />
      )}

      {whatsAppCustomer && (
        <WhatsAppModal
          customer={whatsAppCustomer}
          settings={store.settings}
          onClose={() => setWhatsAppCustomer(null)}
          onMarkSent={markReminderSent}
        />
      )}

      {receiveCashCustomer && (
        <ReceiveCashModal
          customer={receiveCashCustomer}
          onClose={() => setReceiveCashCustomer(null)}
          onSettle={settleUdhaar}
        />
      )}

      {receiptTx && (
        <ReceiptModal
          transaction={receiptTx}
          settings={store.settings}
          onClose={() => setReceiptTx(null)}
        />
      )}

      {ownerProfileOpen && (
        <OwnerProfileModal
          settings={store.settings}
          onClose={() => setOwnerProfileOpen(false)}
          onOpenSettings={() => setActivePath('settings')}
        />
      )}
    </div>
  );
}
