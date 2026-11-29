import { request } from './api';

export interface VoiceProcessResult {
  status: 'CONFIRMATION_REQUIRED' | 'PROCESSED';
  sessionId: string;
  storeId: string;
  transcript: string;
  requiresConfirmation: boolean;
  interpretation: {
    intent: string;
    confidence: number;
    requiresConfirmation: boolean;
    entities: {
      customer?: string;
      product?: string;
      productId?: string;
      quantity?: number;
      unit?: string;
      amount?: number;
      unitPrice?: number;
      paymentMethod?: 'CASH' | 'UPI' | 'CREDIT';
      expenseCategory?: string;
      notes?: string;
    };
    missingFields: string[];
    message: string;
    provider?: string;
  };
  readyTransactionPayload: {
    transactionId: string;
    storeId: string;
    transactionType: any;
    source: 'VOICE';
    transactionData: Record<string, any>;
    timestamp: string;
  };
}

export async function processVoiceTranscript(
  transcript?: string,
  storeId: string = 'store-main',
  audioBase64?: string
): Promise<VoiceProcessResult> {
  return request<VoiceProcessResult>('/dukaan/voice', {
    method: 'POST',
    body: JSON.stringify({ transcript, storeId, audioBase64 }),
  });
}
