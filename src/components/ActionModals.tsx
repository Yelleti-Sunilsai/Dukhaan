import React, { useEffect, useState } from 'react';
import { OWNER_AVATAR_URL } from '../data/initialStoreData';
import {
  CustomerRecord,
  ExpenseRecord,
  PaymentMethod,
  ProductItem,
  SaleTransaction,
  StoreSettingsState,
  TransactionLineItem,
} from '../types';
import { formatINR } from '../utils/format';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/45 backdrop-blur-xs">
    <div
      className={`w-full ${maxWidth} rounded-2xl bg-surface-container-lowest shadow-2xl border border-outline-variant/30 overflow-hidden max-h-[90vh] flex flex-col`}
    >
      <div className="px-6 py-4 bg-surface-container-low flex items-center justify-between gap-4 border-b border-surface-container">
        <div className="min-w-0">
          <h2 className="text-[18px] font-bold text-on-surface truncate">{title}</h2>
          {subtitle && (
            <p className="text-[12px] text-on-surface-variant truncate">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>
      <div className="p-6 overflow-y-auto">{children}</div>
    </div>
  </div>
);

/* 1. Quick POS Sale Modal */
interface RecordSaleModalProps {
  products: ProductItem[];
  customers: CustomerRecord[];
  onClose: () => void;
  onSubmitSale: (payload: {
    customerId?: string;
    customerName: string;
    customerSubtext: string;
    items: TransactionLineItem[];
    paymentMethod: PaymentMethod;
    upiProvider?: string;
  }) => void;
}

export const RecordSaleModal: React.FC<RecordSaleModalProps> = ({
  products,
  customers,
  onClose,
  onSubmitSale,
}) => {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('walk-in');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiProvider, setUpiProvider] = useState('PhonePe');
  const [skuSearch, setSkuSearch] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({
    'sku-milk': 2,
    'sku-salt': 1,
  });

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(skuSearch.trim().toLowerCase()),
  );

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = (prev[id] ?? 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const cartItems: TransactionLineItem[] = Object.entries(cart)
    .map(([id, qty]) => {
      const prod = products.find((p) => p.id === id);
      if (!prod) return null;
      return {
        productId: prod.id,
        name: prod.name,
        quantity: qty,
        unit: prod.unit,
        unitPrice: prod.price,
        lineTotal: prod.price * qty,
      };
    })
    .filter(Boolean) as TransactionLineItem[];

  const totalAmount = cartItems.reduce((sum, it) => sum + it.lineTotal, 0);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) return;
    const customer = customers.find((c) => c.id === selectedCustomerId);
    onSubmitSale({
      customerId: customer?.id,
      customerName: customer ? customer.name : 'Walk-in Customer',
      customerSubtext: customer ? customer.phone : 'Counter Sale',
      items: cartItems,
      paymentMethod,
      upiProvider: paymentMethod === 'UPI' ? upiProvider : undefined,
    });
    onClose();
  };

  return (
    <ModalShell
      title="Record Sale (Quick POS Bill)"
      subtitle="Select Kirana items, payment mode & generate instant bill"
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleConfirm} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Customer
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="walk-in">Walk-in Customer (Counter)</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.udhaarBalance > 0 ? `Udhaar ${formatINR(c.udhaarBalance)}` : c.segment})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Payment Mode
            </label>
            <div className="flex gap-1.5">
              {(['UPI', 'Cash', 'Udhaar'] as PaymentMethod[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentMethod(mode)}
                  className={`flex-1 h-10 rounded-xl text-[13px] font-bold transition-colors cursor-pointer ${
                    paymentMethod === mode
                      ? mode === 'Udhaar'
                        ? 'bg-error text-on-error'
                        : 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        {paymentMethod === 'UPI' && (
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-semibold text-on-surface-variant">UPI App:</span>
            {['PhonePe', 'GooglePay', 'Paytm'].map((app) => (
              <button
                key={app}
                type="button"
                onClick={() => setUpiProvider(app)}
                className={`px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer ${
                  upiProvider === app
                    ? 'bg-primary-fixed text-on-primary-fixed'
                    : 'bg-surface-container-low text-on-surface-variant'
                }`}
              >
                {app}
              </button>
            ))}
          </div>
        )}

        <div>
          <input
            type="text"
            value={skuSearch}
            onChange={(e) => setSkuSearch(e.target.value)}
            placeholder="Filter items (e.g. Rice, Milk, Salt, Atta)..."
            className="w-full h-10 px-3.5 rounded-xl bg-surface-container-low text-[13px] mb-2 focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
            {filteredProducts.map((p) => {
              const qty = cart[p.id] ?? 0;
              return (
                <div
                  key={p.id}
                  className={`p-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors ${
                    qty > 0 ? 'bg-primary-fixed/40 ring-1 ring-primary/30' : 'bg-surface-container-low'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-on-surface truncate">{p.name}</p>
                    <p className="text-[11px] text-on-surface-variant tabular-nums">
                      {formatINR(p.price)}/{p.unit} · {p.stock} left
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(p.id, -1)}
                      className="w-7 h-7 rounded-lg bg-surface-container-lowest text-on-surface font-bold hover:bg-surface-container cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-5 text-center font-numeric text-[13px] font-bold tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(p.id, 1)}
                      className="w-7 h-7 rounded-lg bg-primary text-on-primary font-bold hover:bg-primary-container cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-low flex items-center justify-between">
          <div>
            <span className="text-[12px] text-on-surface-variant block">
              {cartItems.length} line items selected
            </span>
            <span className="font-numeric text-[24px] font-bold text-primary tabular-nums">
              Total: {formatINR(totalAmount)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-surface-container-highest text-on-surface text-[13px] font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={cartItems.length === 0}
              className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container disabled:opacity-50 cursor-pointer"
            >
              Complete Bill
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};

/* 2. Add Expense Modal */
interface AddExpenseModalProps {
  onClose: () => void;
  onAddExpense: (payload: Omit<ExpenseRecord, 'id' | 'time'>) => void;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({ onClose, onAddExpense }) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseRecord['category']>('Tea & Staff');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI'>('Cash');
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!title.trim() || !numeric || numeric <= 0) return;
    onAddExpense({
      title: title.trim(),
      category,
      amount: numeric,
      paymentMode,
      note: note.trim() || 'Counter expense',
    });
    onClose();
  };

  return (
    <ModalShell
      title="Add Store Expense"
      subtitle="Log tea, cartage, supplier payouts, or utility bills"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
            Expense Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Afternoon Staff Chai & Samosa"
            className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[14px] focus:outline-none focus:ring-2 focus:ring-primary/25"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseRecord['category'])}
              className="w-full h-11 px-3 rounded-xl bg-surface-container-low text-[14px]"
            >
              <option value="Tea & Staff">Tea &amp; Staff</option>
              <option value="Supplier Purchase">Supplier Purchase</option>
              <option value="Logistics">Logistics</option>
              <option value="Utilities">Utilities</option>
              <option value="Misc">Misc</option>
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Amount (₹)
            </label>
            <input
              type="number"
              min="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="150"
              className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[14px] font-numeric tabular-nums"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[12px] font-bold text-on-surface-variant">Paid via:</span>
          {(['Cash', 'UPI'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setPaymentMode(m)}
              className={`px-4 py-1.5 rounded-lg text-[13px] font-bold cursor-pointer ${
                paymentMode === m
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div>
          <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
            Note (Optional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Vendor or bill reference"
            className="w-full h-10 px-3.5 rounded-xl bg-surface-container-low text-[13px]"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-surface-container-highest text-on-surface text-[13px] font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container cursor-pointer"
          >
            Save Expense
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* 3. Add Customer Modal */
interface AddCustomerModalProps {
  onClose: () => void;
  onAddCustomer: (payload: {
    name: string;
    phone: string;
    segment: CustomerRecord['segment'];
    udhaarBalance: number;
  }) => void;
}

export const AddCustomerModal: React.FC<AddCustomerModalProps> = ({
  onClose,
  onAddCustomer,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [segment, setSegment] = useState<CustomerRecord['segment']>('Regular Household');
  const [udhaarBalance, setUdhaarBalance] = useState('0');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddCustomer({
      name: name.trim(),
      phone: phone.trim(),
      segment,
      udhaarBalance: Math.max(0, Number(udhaarBalance) || 0),
    });
    onClose();
  };

  return (
    <ModalShell
      title="Add Customer & Bahi-Khata"
      subtitle="Save customer phone number for WhatsApp receipts & Udhaar"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
            Customer Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Rajesh Gupta (Flat 102)"
            className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[14px]"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Mobile Number
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[14px] font-numeric"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Opening Udhaar (₹)
            </label>
            <input
              type="number"
              min="0"
              value={udhaarBalance}
              onChange={(e) => setUdhaarBalance(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[14px] font-numeric tabular-nums"
            />
          </div>
        </div>
        <div>
          <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
            Customer Type
          </label>
          <select
            value={segment}
            onChange={(e) => setSegment(e.target.value as CustomerRecord['segment'])}
            className="w-full h-11 px-3 rounded-xl bg-surface-container-low text-[14px]"
          >
            <option value="Regular Household">Regular Household</option>
            <option value="Credit Regular">Credit Regular</option>
            <option value="Commercial Buyer">Commercial Buyer</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-surface-container-highest text-on-surface text-[13px] font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container cursor-pointer"
          >
            Add Customer
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* 4. Add Stock / Supplier Order Modal */
interface AddStockModalProps {
  products: ProductItem[];
  initialProduct?: ProductItem;
  initialQty?: number;
  onClose: () => void;
  onRestock: (productId: string, quantity: number, supplier: string) => void;
}

export const AddStockModal: React.FC<AddStockModalProps> = ({
  products,
  initialProduct,
  initialQty = 25,
  onClose,
  onRestock,
}) => {
  const [selectedId, setSelectedId] = useState(initialProduct?.id ?? products[0]?.id ?? '');
  const [qty, setQty] = useState(String(initialQty));
  const selectedProd = products.find((p) => p.id === selectedId);
  const [supplier, setSupplier] = useState(selectedProd?.supplier ?? 'M/s Gupta Wholesalers');

  useEffect(() => {
    if (selectedProd) setSupplier(selectedProd.supplier);
  }, [selectedId, selectedProd]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericQty = Number(qty);
    if (!selectedId || !numericQty || numericQty <= 0) return;
    onRestock(selectedId, numericQty, supplier);
    onClose();
  };

  return (
    <ModalShell
      title="Inward Stock / Supplier Order"
      subtitle="Add delivered stock or place express supplier restock"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
            Product SKU
          </label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full h-11 px-3 rounded-xl bg-surface-container-low text-[14px]"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Current: {p.stock} {p.unit})
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Quantity ({selectedProd?.unit ?? 'units'})
            </label>
            <input
              type="number"
              min="1"
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[14px] font-numeric tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
              Supplier
            </label>
            <input
              type="text"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[14px]"
            />
          </div>
        </div>
        {selectedProd && (
          <div className="p-3 rounded-xl bg-primary-fixed/40 text-[13px] flex items-center justify-between tabular-nums">
            <span className="text-on-primary-fixed font-medium">
              Est. Wholesale Cost ({qty || 0} × {formatINR(selectedProd.costPrice)})
            </span>
            <span className="font-numeric font-bold text-primary">
              {formatINR((Number(qty) || 0) * selectedProd.costPrice)}
            </span>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-surface-container-highest text-on-surface text-[13px] font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container cursor-pointer"
          >
            Confirm Stock Inward
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* 5. Receive Cash (Udhaar Settlement) Modal */
interface ReceiveCashModalProps {
  customer: CustomerRecord;
  onClose: () => void;
  onSettle: (customerId: string, amount: number, mode: 'Cash' | 'UPI') => void;
}

export const ReceiveCashModal: React.FC<ReceiveCashModalProps> = ({
  customer,
  onClose,
  onSettle,
}) => {
  const [amount, setAmount] = useState(String(customer.udhaarBalance));
  const [mode, setMode] = useState<'Cash' | 'UPI'>('Cash');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.min(customer.udhaarBalance, Math.max(1, Number(amount) || 0));
    if (num <= 0) return;
    onSettle(customer.id, num, mode);
    onClose();
  };

  return (
    <ModalShell
      title="Receive Udhaar Payment"
      subtitle={`Settle Khata balance for ${customer.name}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-4 rounded-xl bg-error-container/50 flex items-center justify-between">
          <span className="text-[13px] font-semibold text-on-error-container">
            Current Pending Udhaar
          </span>
          <span className="font-numeric text-[24px] font-bold text-error tabular-nums">
            {formatINR(customer.udhaarBalance)}
          </span>
        </div>

        <div>
          <label className="block text-[12px] font-bold text-on-surface-variant mb-1">
            Amount Received (₹)
          </label>
          <input
            type="number"
            min="1"
            max={customer.udhaarBalance}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low text-[16px] font-numeric font-bold tabular-nums"
          />
          <div className="flex gap-2 mt-2">
            <button
              type="button"
              onClick={() => setAmount(String(customer.udhaarBalance))}
              className="px-2.5 py-1 rounded-lg bg-surface-container text-[11px] font-bold text-on-surface cursor-pointer"
            >
              Full ({formatINR(customer.udhaarBalance)})
            </button>
            {customer.udhaarBalance >= 500 && (
              <button
                type="button"
                onClick={() => setAmount('500')}
                className="px-2.5 py-1 rounded-lg bg-surface-container text-[11px] font-bold text-on-surface cursor-pointer"
              >
                ₹500 Partial
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[12px] font-bold text-on-surface-variant">Received via:</span>
          {(['Cash', 'UPI'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-4 py-1.5 rounded-lg text-[13px] font-bold cursor-pointer ${
                mode === m
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-surface-container-highest text-on-surface text-[13px] font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container cursor-pointer"
          >
            Record Payment
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* 6. WhatsApp Udhaar Reminder Modal */
interface WhatsAppModalProps {
  customer: CustomerRecord;
  settings: StoreSettingsState;
  onClose: () => void;
  onMarkSent: (customerId: string) => void;
}

export const WhatsAppModal: React.FC<WhatsAppModalProps> = ({
  customer,
  settings,
  onClose,
  onMarkSent,
}) => {
  const [copied, setCopied] = useState(false);

  const message = `Namaste ${customer.name} ji 🙏\n\nAapka *${settings.storeName} (${settings.branchName})* ka Udhaar balance *${formatINR(customer.udhaarBalance)}* pending hai.\nKripya UPI (${settings.upiId}) ya dukan par cash jama karwa dein.\n\nDhanyawad! — ${settings.ownerName}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <ModalShell
      title="Send WhatsApp Khata Reminder"
      subtitle={`${customer.name} · ${customer.phone}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-primary-fixed/40 text-[13px] text-on-surface whitespace-pre-line leading-relaxed border border-primary/15">
          {message}
        </div>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="px-4 py-2 rounded-xl bg-surface-container-low text-on-surface text-[13px] font-semibold hover:bg-surface-container cursor-pointer flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">content_copy</span>
            <span>{copied ? 'Copied!' : 'Copy Message'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onMarkSent(customer.id);
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container cursor-pointer flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">send</span>
            <span>Mark Reminder Sent</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* 7. Receipt Preview Modal */
interface ReceiptModalProps {
  transaction: SaleTransaction;
  settings: StoreSettingsState;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  transaction,
  settings,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  const copyReceipt = async () => {
    const text = `${settings.storeName} (${settings.branchName})\nOrder ${transaction.id} · ${transaction.time}\nCustomer: ${transaction.customerName}\nItems: ${transaction.itemsSummary}\nMode: ${transaction.paymentMethod}\nTotal: ${formatINR(transaction.amount)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <ModalShell
      title={`Digital Bill ${transaction.id}`}
      subtitle={`${transaction.time} · ${transaction.customerName}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="p-5 rounded-xl bg-surface-container-low font-mono text-[13px] space-y-3 border border-outline-variant/40">
          <div className="text-center border-b border-dashed border-outline-variant pb-3">
            <div className="font-sans text-[16px] font-bold text-on-surface">
              {settings.storeName}
            </div>
            <div className="text-[11px] text-on-surface-variant">
              {settings.branchName} · {settings.phone}
            </div>
            <div className="text-[11px] text-on-surface-variant">
              GSTIN: {settings.gstNumber}
            </div>
          </div>

          <div className="flex justify-between text-[12px]">
            <span>Bill: {transaction.id}</span>
            <span>{transaction.time}</span>
          </div>
          <div className="text-[12px]">
            Customer: <strong>{transaction.customerName}</strong>
          </div>

          <div className="border-t border-b border-dashed border-outline-variant py-2.5 space-y-1.5">
            {transaction.items && transaction.items.length > 0 ? (
              transaction.items.map((item, idx) => (
                <div key={idx} className="flex justify-between tabular-nums">
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span>{formatINR(item.lineTotal)}</span>
                </div>
              ))
            ) : (
              <div className="text-[12px]">{transaction.itemsSummary}</div>
            )}
          </div>

          <div className="flex justify-between items-center text-[15px] font-bold tabular-nums">
            <span>TOTAL ({transaction.paymentMethod})</span>
            <span className="text-primary">{formatINR(transaction.amount)}</span>
          </div>

          <div className="text-center text-[11px] text-on-surface-variant pt-1">
            UPI ID: {settings.upiId} · Thank you for shopping!
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => void copyReceipt()}
            className="px-4 py-2 rounded-xl bg-surface-container-low text-on-surface text-[13px] font-semibold cursor-pointer"
          >
            {copied ? 'Copied Summary!' : 'Copy for WhatsApp'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold cursor-pointer flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">print</span>
            <span>Print Bill</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* 8. Owner Profile Modal */
interface OwnerProfileModalProps {
  settings: StoreSettingsState;
  onClose: () => void;
  onOpenSettings: () => void;
}

export const OwnerProfileModal: React.FC<OwnerProfileModalProps> = ({
  settings,
  onClose,
  onOpenSettings,
}) => {
  const [imgErr, setImgErr] = useState(false);

  return (
    <ModalShell title="Owner Profile" subtitle="Verified Kirana Account" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          {!imgErr ? (
            <img
              src={OWNER_AVATAR_URL}
              alt={settings.ownerName}
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="w-16 h-16 rounded-full object-cover"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-bold text-xl">
              RK
            </div>
          )}
          <div>
            <h3 className="text-[18px] font-bold text-on-surface">{settings.ownerName}</h3>
            <p className="text-[13px] text-on-surface-variant">{settings.ownerRole}</p>
            <p className="text-[12px] font-semibold text-primary mt-0.5">
              {settings.storeName} ({settings.branchName})
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-low space-y-2 text-[13px]">
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Mobile</span>
            <span className="font-semibold font-numeric">{settings.phone}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Merchant UPI</span>
            <span className="font-semibold">{settings.upiId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-on-surface-variant">GSTIN</span>
            <span className="font-mono text-[12px]">{settings.gstNumber}</span>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-surface-container-highest text-on-surface text-[13px] font-semibold cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
          >
            Edit Store Settings
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
