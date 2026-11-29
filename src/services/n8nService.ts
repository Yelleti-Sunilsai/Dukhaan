import { request } from './api';

export interface TransactionPayload {
  transactionId: string;
  storeId?: string;
  transactionType:
    | 'RECORD_SALE'
    | 'ADD_INVENTORY'
    | 'RECORD_CREDIT'
    | 'RECORD_PAYMENT'
    | 'RECORD_EXPENSE'
    | 'CREATE_CUSTOMER'
    | 'CREATE_PRODUCT'
    | 'ADJUST_INVENTORY';
  source: 'MANUAL' | 'VOICE';
  transactionData: Record<string, any>;
  timestamp?: string;
}

export interface TransactionResult {
  status: 'SUCCESS' | 'DUPLICATE_IGNORED' | 'FAILED';
  transactionId: string;
  transactionType?: string;
  message: string;
  details?: any;
}

export async function sendN8nTransaction(payload: TransactionPayload): Promise<TransactionResult> {
  return request<TransactionResult>('/dukaan/transaction', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      timestamp: payload.timestamp || new Date().toISOString(),
    }),
  });
}

export async function sendN8nManualEntry(data: Record<string, any>): Promise<TransactionResult> {
  return request<TransactionResult>('/dukaan/manual', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
