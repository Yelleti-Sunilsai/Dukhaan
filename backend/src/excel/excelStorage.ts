import ExcelJS from 'exceljs';
import path from 'path';
import fs from 'fs';

export interface ProductRow {
  productId: string;
  storeId: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  lowStockThreshold: number;
  supplier: string;
  updatedAt: string;
}

export interface CustomerRow {
  customerId: string;
  storeId: string;
  name: string;
  phone: string;
  address: string;
  totalPurchases: number;
  totalPaid: number;
  outstanding: number;
  createdAt: string;
}

export interface SaleRow {
  saleId: string;
  storeId: string;
  customerId: string;
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

export interface SaleItemRow {
  saleItemId: string;
  saleId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface InventoryTransactionRow {
  transactionId: string;
  storeId: string;
  productId: string;
  type: string; // INWARD, SALE, ADJUSTMENT, RETURN
  quantity: number;
  referenceId: string;
  reason: string;
  createdAt: string;
}

export interface CreditTransactionRow {
  creditId: string;
  storeId: string;
  customerId: string;
  type: string; // CREDIT_GIVEN, PAYMENT_RECEIVED
  amount: number;
  referenceId: string;
  description: string;
  createdAt: string;
}

export interface ExpenseRow {
  expenseId: string;
  storeId: string;
  category: string;
  amount: number;
  description: string;
  paymentMethod: string;
  createdAt: string;
}

export interface BusinessMemoryRow {
  memoryId: string;
  storeId: string;
  eventType: string;
  title: string;
  description: string;
  metadata: string;
  createdAt: string;
}

export interface NotificationRow {
  notificationId: string;
  storeId: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface StoreRow {
  storeId: string;
  storeName: string;
  ownerName: string;
  phone: string;
  address: string;
  currency: string;
  language: string;
}

export class ExcelStorage {
  private filePath: string;
  private writeLock: Promise<void> = Promise.resolve();
  public simulateFailure: boolean = false;
  public lastSyncTime: string = new Date().toISOString();

  constructor(filePath?: string) {
    this.filePath = filePath || process.env.EXCEL_FILE_PATH || path.resolve(process.cwd(), 'DukaanOS_Business_Data.xlsx');
  }

  public getFilePath(): string {
    return this.filePath;
  }

  private async acquireLock<T>(action: () => Promise<T>): Promise<T> {
    let release: () => void;
    const waitPromise = new Promise<void>((resolve) => {
      release = resolve;
    });
    const previousLock = this.writeLock;
    this.writeLock = (async () => {
      try {
        await previousLock;
      } catch {
        // ignore previous error to avoid permanent lockup
      }
      await waitPromise;
    })();

    try {
      await previousLock;
      if (this.simulateFailure) {
        throw new Error('SIMULATED_EXCEL_WRITE_FAILURE: Locked by external process or filesystem fault');
      }
      const result = await action();
      this.lastSyncTime = new Date().toISOString();
      return result;
    } finally {
      release!();
    }
  }

  public async initWorkbook(): Promise<void> {
    if (!fs.existsSync(this.filePath)) {
      await this.createNewWorkbook();
    } else {
      // Verify existing sheets
      try {
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.readFile(this.filePath);
        const requiredSheets = [
          'Products',
          'Customers',
          'Sales',
          'SaleItems',
          'InventoryTransactions',
          'CreditTransactions',
          'Expenses',
          'BusinessMemory',
          'Notifications',
          'Stores',
        ];
        let missing = false;
        for (const sheetName of requiredSheets) {
          if (!wb.getWorksheet(sheetName)) {
            missing = true;
            break;
          }
        }
        if (missing) {
          await this.createNewWorkbook();
        }
      } catch (err) {
        console.error('Error opening existing workbook, reinitializing:', err);
        await this.createNewWorkbook();
      }
    }
  }

  private async createNewWorkbook(): Promise<void> {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'DukaanOS Engine';
    wb.created = new Date();

    // 1. Products
    const productsSheet = wb.addWorksheet('Products');
    productsSheet.columns = [
      { header: 'productId', key: 'productId', width: 16 },
      { header: 'storeId', key: 'storeId', width: 12 },
      { header: 'name', key: 'name', width: 30 },
      { header: 'category', key: 'category', width: 20 },
      { header: 'unit', key: 'unit', width: 10 },
      { header: 'quantity', key: 'quantity', width: 12 },
      { header: 'purchasePrice', key: 'purchasePrice', width: 14 },
      { header: 'sellingPrice', key: 'sellingPrice', width: 14 },
      { header: 'lowStockThreshold', key: 'lowStockThreshold', width: 18 },
      { header: 'supplier', key: 'supplier', width: 25 },
      { header: 'updatedAt', key: 'updatedAt', width: 24 },
    ];

    // 2. Customers
    const customersSheet = wb.addWorksheet('Customers');
    customersSheet.columns = [
      { header: 'customerId', key: 'customerId', width: 16 },
      { header: 'storeId', key: 'storeId', width: 12 },
      { header: 'name', key: 'name', width: 25 },
      { header: 'phone', key: 'phone', width: 18 },
      { header: 'address', key: 'address', width: 30 },
      { header: 'totalPurchases', key: 'totalPurchases', width: 16 },
      { header: 'totalPaid', key: 'totalPaid', width: 14 },
      { header: 'outstanding', key: 'outstanding', width: 14 },
      { header: 'createdAt', key: 'createdAt', width: 24 },
    ];

    // 3. Sales
    const salesSheet = wb.addWorksheet('Sales');
    salesSheet.columns = [
      { header: 'saleId', key: 'saleId', width: 20 },
      { header: 'storeId', key: 'storeId', width: 12 },
      { header: 'customerId', key: 'customerId', width: 16 },
      { header: 'subtotal', key: 'subtotal', width: 12 },
      { header: 'discount', key: 'discount', width: 12 },
      { header: 'total', key: 'total', width: 12 },
      { header: 'paymentMethod', key: 'paymentMethod', width: 16 },
      { header: 'status', key: 'status', width: 14 },
      { header: 'createdAt', key: 'createdAt', width: 24 },
    ];

    // 4. SaleItems
    const saleItemsSheet = wb.addWorksheet('SaleItems');
    saleItemsSheet.columns = [
      { header: 'saleItemId', key: 'saleItemId', width: 20 },
      { header: 'saleId', key: 'saleId', width: 20 },
      { header: 'productId', key: 'productId', width: 16 },
      { header: 'productName', key: 'productName', width: 30 },
      { header: 'quantity', key: 'quantity', width: 12 },
      { header: 'unitPrice', key: 'unitPrice', width: 14 },
      { header: 'total', key: 'total', width: 14 },
    ];

    // 5. InventoryTransactions
    const invSheet = wb.addWorksheet('InventoryTransactions');
    invSheet.columns = [
      { header: 'transactionId', key: 'transactionId', width: 22 },
      { header: 'storeId', key: 'storeId', width: 12 },
      { header: 'productId', key: 'productId', width: 16 },
      { header: 'type', key: 'type', width: 14 },
      { header: 'quantity', key: 'quantity', width: 12 },
      { header: 'referenceId', key: 'referenceId', width: 22 },
      { header: 'reason', key: 'reason', width: 30 },
      { header: 'createdAt', key: 'createdAt', width: 24 },
    ];

    // 6. CreditTransactions
    const creditSheet = wb.addWorksheet('CreditTransactions');
    creditSheet.columns = [
      { header: 'creditId', key: 'creditId', width: 22 },
      { header: 'storeId', key: 'storeId', width: 12 },
      { header: 'customerId', key: 'customerId', width: 16 },
      { header: 'type', key: 'type', width: 18 },
      { header: 'amount', key: 'amount', width: 14 },
      { header: 'referenceId', key: 'referenceId', width: 22 },
      { header: 'description', key: 'description', width: 30 },
      { header: 'createdAt', key: 'createdAt', width: 24 },
    ];

    // 7. Expenses
    const expensesSheet = wb.addWorksheet('Expenses');
    expensesSheet.columns = [
      { header: 'expenseId', key: 'expenseId', width: 20 },
      { header: 'storeId', key: 'storeId', width: 12 },
      { header: 'category', key: 'category', width: 18 },
      { header: 'amount', key: 'amount', width: 14 },
      { header: 'description', key: 'description', width: 30 },
      { header: 'paymentMethod', key: 'paymentMethod', width: 16 },
      { header: 'createdAt', key: 'createdAt', width: 24 },
    ];

    // 8. BusinessMemory
    const memorySheet = wb.addWorksheet('BusinessMemory');
    memorySheet.columns = [
      { header: 'memoryId', key: 'memoryId', width: 22 },
      { header: 'storeId', key: 'storeId', width: 12 },
      { header: 'eventType', key: 'eventType', width: 20 },
      { header: 'title', key: 'title', width: 30 },
      { header: 'description', key: 'description', width: 45 },
      { header: 'metadata', key: 'metadata', width: 35 },
      { header: 'createdAt', key: 'createdAt', width: 24 },
    ];

    // 9. Notifications
    const notifSheet = wb.addWorksheet('Notifications');
    notifSheet.columns = [
      { header: 'notificationId', key: 'notificationId', width: 22 },
      { header: 'storeId', key: 'storeId', width: 12 },
      { header: 'type', key: 'type', width: 16 },
      { header: 'title', key: 'title', width: 28 },
      { header: 'message', key: 'message', width: 45 },
      { header: 'read', key: 'read', width: 10 },
      { header: 'createdAt', key: 'createdAt', width: 24 },
    ];

    // 10. Stores
    const storesSheet = wb.addWorksheet('Stores');
    storesSheet.columns = [
      { header: 'storeId', key: 'storeId', width: 14 },
      { header: 'storeName', key: 'storeName', width: 28 },
      { header: 'ownerName', key: 'ownerName', width: 20 },
      { header: 'phone', key: 'phone', width: 18 },
      { header: 'address', key: 'address', width: 35 },
      { header: 'currency', key: 'currency', width: 10 },
      { header: 'language', key: 'language', width: 14 },
    ];

    // Seed Store info
    const defaultStoreId = 'store-main';
    storesSheet.addRow({
      storeId: defaultStoreId,
      storeName: 'Ravi General Store',
      ownerName: 'Ravi Kumar',
      phone: '+91 98112 45090',
      address: 'Shop 4, Gandhi Road Market, New Delhi',
      currency: 'INR',
      language: 'Hinglish',
    });

    // Seed initial products
    const initialProducts: ProductRow[] = [
      { productId: 'prod-rice', storeId: defaultStoreId, name: 'Rice (Sona Masoori)', category: 'Grains & Pulses', unit: 'kg', quantity: 45, purchasePrice: 54, sellingPrice: 68, lowStockThreshold: 15, supplier: 'M/s Gupta Wholesalers', updatedAt: new Date().toISOString() },
      { productId: 'prod-milk', storeId: defaultStoreId, name: 'Milk (Amul Taaza 500ml)', category: 'Dairy & Bakery', unit: 'pkts', quantity: 28, purchasePrice: 24, sellingPrice: 27, lowStockThreshold: 10, supplier: 'Amul Local Dairy Depot', updatedAt: new Date().toISOString() },
      { productId: 'prod-sugar', storeId: defaultStoreId, name: 'Sugar (Madhur Pure)', category: 'Grains & Pulses', unit: 'kg', quantity: 35, purchasePrice: 39, sellingPrice: 46, lowStockThreshold: 12, supplier: 'M/s Gupta Wholesalers', updatedAt: new Date().toISOString() },
      { productId: 'prod-oil', storeId: defaultStoreId, name: 'Cooking Oil (Fortune)', category: 'Oils & Spices', unit: 'L', quantity: 22, purchasePrice: 122, sellingPrice: 145, lowStockThreshold: 8, supplier: 'Shree Traders', updatedAt: new Date().toISOString() },
      { productId: 'prod-salt', storeId: defaultStoreId, name: 'Tata Salt (1kg)', category: 'Oils & Spices', unit: 'pkts', quantity: 40, purchasePrice: 22, sellingPrice: 28, lowStockThreshold: 15, supplier: 'M/s Gupta Wholesalers', updatedAt: new Date().toISOString() },
      { productId: 'prod-dal', storeId: defaultStoreId, name: 'Toor Dal (Premium)', category: 'Grains & Pulses', unit: 'kg', quantity: 18, purchasePrice: 132, sellingPrice: 165, lowStockThreshold: 10, supplier: 'M/s Gupta Wholesalers', updatedAt: new Date().toISOString() },
      { productId: 'prod-atta', storeId: defaultStoreId, name: 'Aashirvaad Atta (5kg)', category: 'Grains & Pulses', unit: 'bags', quantity: 25, purchasePrice: 205, sellingPrice: 245, lowStockThreshold: 8, supplier: 'ITC Direct Wholesale', updatedAt: new Date().toISOString() },
      { productId: 'prod-tea', storeId: defaultStoreId, name: 'Red Label Tea (1kg)', category: 'Beverages & Snacks', unit: 'pkts', quantity: 15, purchasePrice: 460, sellingPrice: 580, lowStockThreshold: 5, supplier: 'HUL Distributor', updatedAt: new Date().toISOString() },
      { productId: 'prod-masala', storeId: defaultStoreId, name: 'MDH Garam Masala (100g)', category: 'Oils & Spices', unit: 'boxes', quantity: 30, purchasePrice: 66, sellingPrice: 88, lowStockThreshold: 8, supplier: 'Shree Traders', updatedAt: new Date().toISOString() },
      { productId: 'prod-parleg', storeId: defaultStoreId, name: 'Parle-G Gold Biscuit', category: 'Beverages & Snacks', unit: 'pkts', quantity: 60, purchasePrice: 16, sellingPrice: 20, lowStockThreshold: 15, supplier: 'Parle Agency', updatedAt: new Date().toISOString() },
      { productId: 'prod-soap', storeId: defaultStoreId, name: 'Lux Soap (Pack of 3)', category: 'Household', unit: 'pkts', quantity: 25, purchasePrice: 88, sellingPrice: 112, lowStockThreshold: 8, supplier: 'HUL Distributor', updatedAt: new Date().toISOString() },
      { productId: 'prod-maggi', storeId: defaultStoreId, name: 'Maggi 2-Min Noodles (70g)', category: 'Beverages & Snacks', unit: 'pkts', quantity: 80, purchasePrice: 11, sellingPrice: 14, lowStockThreshold: 20, supplier: 'Nestle Wholesale', updatedAt: new Date().toISOString() },
      { productId: 'prod-butter', storeId: defaultStoreId, name: 'Amul Butter (100g)', category: 'Dairy & Bakery', unit: 'pkts', quantity: 20, purchasePrice: 49, sellingPrice: 58, lowStockThreshold: 8, supplier: 'Amul Local Dairy Depot', updatedAt: new Date().toISOString() },
      { productId: 'prod-surf', storeId: defaultStoreId, name: 'Surf Excel Easy Wash (1kg)', category: 'Household', unit: 'pkts', quantity: 18, purchasePrice: 112, sellingPrice: 138, lowStockThreshold: 6, supplier: 'HUL Distributor', updatedAt: new Date().toISOString() },
      { productId: 'prod-colgate', storeId: defaultStoreId, name: 'Colgate Strong Teeth (200g)', category: 'Household', unit: 'tubes', quantity: 22, purchasePrice: 89, sellingPrice: 115, lowStockThreshold: 6, supplier: 'Shree Traders', updatedAt: new Date().toISOString() },
      { productId: 'prod-besan', storeId: defaultStoreId, name: 'Fortune Besan (500g)', category: 'Grains & Pulses', unit: 'pkts', quantity: 24, purchasePrice: 48, sellingPrice: 62, lowStockThreshold: 8, supplier: 'M/s Gupta Wholesalers', updatedAt: new Date().toISOString() },
    ];
    initialProducts.forEach(p => productsSheet.addRow(p));

    // Seed initial customers
    const initialCustomers: CustomerRow[] = [
      { customerId: 'cust-ramesh', storeId: defaultStoreId, name: 'Ramesh', phone: '+91 98765 43210', address: 'Plot 12, Main Bazar', totalPurchases: 14820, totalPaid: 13580, outstanding: 1240, createdAt: new Date(Date.now() - 30 * 86400000).toISOString() },
      { customerId: 'cust-suresh', storeId: defaultStoreId, name: 'Suresh Sharma', phone: '+91 98230 11224', address: 'Flat 102, Shanti Apts', totalPurchases: 9450, totalPaid: 8670, outstanding: 780, createdAt: new Date(Date.now() - 25 * 86400000).toISOString() },
      { customerId: 'cust-priya', storeId: defaultStoreId, name: 'Priya Verma', phone: '+91 99104 55312', address: 'House 56, Sector 4', totalPurchases: 18300, totalPaid: 17680, outstanding: 620, createdAt: new Date(Date.now() - 20 * 86400000).toISOString() },
      { customerId: 'cust-anil', storeId: defaultStoreId, name: 'Anil Kumar', phone: '+91 97112 88401', address: 'Gali 3, Subhash Chowk', totalPurchases: 6720, totalPaid: 6240, outstanding: 480, createdAt: new Date(Date.now() - 15 * 86400000).toISOString() },
      { customerId: 'cust-sunita', storeId: defaultStoreId, name: 'Sunita Devi', phone: '+91 98452 77190', address: 'C-88, Railway Colony', totalPurchases: 11200, totalPaid: 10850, outstanding: 350, createdAt: new Date(Date.now() - 10 * 86400000).toISOString() },
      { customerId: 'cust-walkin', storeId: defaultStoreId, name: 'Walk-in Customer', phone: '', address: 'Counter', totalPurchases: 34200, totalPaid: 34200, outstanding: 0, createdAt: new Date(Date.now() - 40 * 86400000).toISOString() },
    ];
    initialCustomers.forEach(c => customersSheet.addRow(c));

    // Seed initial expense
    expensesSheet.addRow({
      expenseId: 'exp-seed-1',
      storeId: defaultStoreId,
      category: 'Shop Maintenance',
      amount: 150,
      description: 'Morning tea and cleaning supplies',
      paymentMethod: 'CASH',
      createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    });

    // Seed initial business memory
    memorySheet.addRow({
      memoryId: 'mem-seed-1',
      storeId: defaultStoreId,
      eventType: 'STORE_INITIALIZATION',
      title: 'Store System Launched',
      description: 'DukaanOS Excel business data initialized with 16 products and 6 customers.',
      metadata: JSON.stringify({ initialProductsCount: 16 }),
      createdAt: new Date().toISOString(),
    });

    // Seed initial notification
    notifSheet.addRow({
      notificationId: 'notif-seed-1',
      storeId: defaultStoreId,
      type: 'INFO',
      title: 'Welcome to DukaanOS',
      message: 'Microsoft Excel business record storage connected and synced.',
      read: false,
      createdAt: new Date().toISOString(),
    });

    await wb.xlsx.writeFile(this.filePath);
    console.log(`Initialized Excel business records at: ${this.filePath}`);
  }

  public async readWorkbook(): Promise<ExcelJS.Workbook> {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(this.filePath);
    return wb;
  }

  // Helper to append a row by matching header keys
  public static addRowByHeader(sheet: ExcelJS.Worksheet, data: Record<string, any>) {
    const headerRow = sheet.getRow(1);
    const headers: { [key: string]: number } = {};
    headerRow.eachCell((cell, colNumber) => {
      const val = cell.value?.toString() || '';
      if (val) headers[val] = colNumber;
    });

    const newRow = sheet.addRow([]);
    for (const [key, val] of Object.entries(data)) {
      const col = headers[key];
      if (col) {
        newRow.getCell(col).value = val as any;
      }
    }
    newRow.commit();
    return newRow;
  }

  // --- CRUD HELPERS WITH STRICT LOCKING ---

  public async getTableRecords<T>(sheetName: string): Promise<T[]> {
    return this.acquireLock(async () => {
      const wb = await this.readWorkbook();
      const sheet = wb.getWorksheet(sheetName);
      if (!sheet) return [];
      const records: T[] = [];
      const headers: string[] = [];
      sheet.getRow(1).eachCell((cell, colNumber) => {
        headers[colNumber] = cell.value?.toString() || '';
      });

      sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const obj: any = {};
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          const key = headers[colNumber];
          if (key) {
            let val = cell.value;
            if (val && typeof val === 'object' && 'text' in val) {
              val = (val as any).text;
            }
            obj[key] = val;
          }
        });
        if (Object.keys(obj).length > 0) {
          records.push(obj as T);
        }
      });
      return records;
    });
  }

  public async appendRecord<T extends Record<string, any>>(sheetName: string, record: T): Promise<void> {
    return this.acquireLock(async () => {
      const wb = await this.readWorkbook();
      const sheet = wb.getWorksheet(sheetName);
      if (!sheet) throw new Error(`Worksheet ${sheetName} not found`);
      ExcelStorage.addRowByHeader(sheet, record);
      await wb.xlsx.writeFile(this.filePath);
    });
  }

  public async updateRecord<T extends Record<string, any>>(
    sheetName: string,
    idKey: string,
    idValue: string,
    updates: Partial<T>
  ): Promise<boolean> {
    return this.acquireLock(async () => {
      const wb = await this.readWorkbook();
      const sheet = wb.getWorksheet(sheetName);
      if (!sheet) throw new Error(`Worksheet ${sheetName} not found`);

      const headers: { [key: string]: number } = {};
      sheet.getRow(1).eachCell((cell, colNumber) => {
        headers[cell.value?.toString() || ''] = colNumber;
      });

      const idCol = headers[idKey];
      if (!idCol) throw new Error(`Column ${idKey} not found in sheet ${sheetName}`);

      let found = false;
      sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1 || found) return;
        const cellValue = row.getCell(idCol).value?.toString();
        if (cellValue === idValue) {
          found = true;
          for (const [key, val] of Object.entries(updates)) {
            const col = headers[key];
            if (col) {
              row.getCell(col).value = val as any;
            }
          }
        }
      });

      if (found) {
        await wb.xlsx.writeFile(this.filePath);
      }
      return found;
    });
  }

  // Atomic batch write for a complete transaction
  public async executeAtomicTransaction(callback: (wb: ExcelJS.Workbook) => Promise<any>): Promise<any> {
    return this.acquireLock(async () => {
      const wb = await this.readWorkbook();
      const result = await callback(wb);
      await wb.xlsx.writeFile(this.filePath);
      return result;
    });
  }
}

export const excelStorage = new ExcelStorage();
