import { request } from './api';

export interface DashboardData {
  todaySales: number;
  cashReceived: number;
  udhaarOutstanding: number;
  estimatedProfit: number;
  totalProductsCount: number;
  lowStockCount: number;
  lowStockProducts: any[];
  recentTransactions: any[];
  outstandingCustomers: any[];
  products: any[];
  customers: any[];
  expenses: any[];
  recentMemory: any[];
  notifications: any[];
  lastSyncTimestamp: string;
}

export interface IntegrationsStatus {
  ai: {
    provider: string;
    status: 'Connected' | 'Rate limited' | 'Offline fallback' | 'Unavailable';
    details: any;
  };
  automation: {
    provider: string;
    status: 'n8n Connected' | 'Disconnected';
    processedCount: number;
  };
  excel: {
    file: string;
    status: 'Connected' | 'Sync error';
    lastSync: string;
  };
  timestamp: string;
}

export async function fetchDashboardData(): Promise<DashboardData> {
  return request<DashboardData>('/dukaan/dashboard');
}

export async function fetchIntegrationsStatus(): Promise<IntegrationsStatus> {
  return request<IntegrationsStatus>('/api/integrations/status');
}

export async function queryBusinessMemory(question: string): Promise<{ question: string; answer: string; retrievedRecordsCount: number }> {
  return request('/dukaan/memory/query', {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
}

export async function setSimulation(params: { rateLimit?: boolean; excelFailure?: boolean }): Promise<any> {
  return request('/api/integrations/simulate', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}
