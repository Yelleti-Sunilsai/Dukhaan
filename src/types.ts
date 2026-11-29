export type NavPath =
  | 'dashboard'
  | 'voice-assistant'
  | 'sales'
  | 'inventory'
  | 'customers'
  | 'udhaar'
  | 'expenses'
  | 'analytics'
  | 'business-memory'
  | 'settings';

export type PaymentMethod = 'UPI' | 'Cash' | 'Udhaar';

export interface ProductItem {
  id: string;
  name: string;
  category: 'Grains & Pulses' | 'Dairy & Bakery' | 'Oils & Spices' | 'Beverages & Snacks' | 'Household';
  unit: string;
  price: number;
  costPrice: number;
  stock: number;
  threshold: number;
  supplier: string;
  weeklyGrowth?: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  segment: 'Regular Household' | 'Commercial Buyer' | 'Credit Regular' | 'Walk-in';
  udhaarBalance: number;
  overdueDays: number; // 0 = due today or settled
  lastPurchase: string;
  totalSpent: number;
  reminderSent?: boolean;
}

export interface TransactionLineItem {
  productId?: string;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  lineTotal: number;
}

export interface SaleTransaction {
  id: string;
  time: string;
  customerId?: string;
  customerName: string;
  customerSubtext: string;
  itemsSummary: string;
  items?: TransactionLineItem[];
  paymentMethod: PaymentMethod;
  upiProvider?: string;
  amount: number;
  costAmount: number;
}

export interface ExpenseRecord {
  id: string;
  time: string;
  title: string;
  category: 'Supplier Purchase' | 'Utilities' | 'Tea & Staff' | 'Logistics' | 'Misc';
  amount: number;
  paymentMode: 'Cash' | 'UPI';
  note: string;
}

export interface VoiceHistoryEntry {
  id: string;
  timestamp: string;
  transcript: string;
  intent: string;
  summary: string;
  amount: number;
  applied: boolean;
}

export interface BusinessMemoryFact {
  id: string;
  category: 'Customer Habit' | 'Stock Velocity' | 'Supplier Timing' | 'Credit Pattern';
  title: string;
  detail: string;
  impactLabel: string;
}

export interface StoreSettingsState {
  storeName: string;
  branchName: string;
  ownerName: string;
  ownerRole: string;
  upiId: string;
  phone: string;
  gstNumber: string;
  isOpen: boolean;
  autoSmsUdhaar: boolean;
  voiceLanguage: 'Hindi / Hinglish' | 'Bhojpuri' | 'Punjabi' | 'Gujarati' | 'English';
}

export interface ParsedVoiceAction {
  intent: 'sale' | 'udhaar_add' | 'udhaar_payment' | 'expense' | 'stock_add' | 'query';
  customerName: string;
  paymentMethod: PaymentMethod;
  items: TransactionLineItem[];
  totalAmount: number;
  expenseCategory?: string;
  expenseNote?: string;
  replyText: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  time: string;
  type: 'alert' | 'udhaar' | 'ai';
  read: boolean;
}
