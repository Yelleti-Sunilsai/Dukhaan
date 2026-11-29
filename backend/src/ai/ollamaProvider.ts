import { AIInterpretationResult } from './intentSchema.js';

export interface OllamaOptions {
  host?: string;
  model?: string;
}

export async function interpretWithOllama(
  transcript: string,
  catalogProducts: Array<{ productId: string; name: string; sellingPrice: number; unit: string }>,
  customers: Array<{ customerId: string; name: string }>,
  options?: OllamaOptions
): Promise<AIInterpretationResult> {
  const host = options?.host || process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
  const model = options?.model || process.env.OLLAMA_MODEL || 'llama3.2';

  const systemPrompt = `You are DukaanOS AI, an intelligent assistant for Indian shopkeepers and kirana stores.
Analyze the voice/text command from the shopkeeper and extract the transaction intent and entities into structured JSON.
Current Product Catalog: ${JSON.stringify(catalogProducts)}
Current Customers: ${JSON.stringify(customers)}

Supported Intents:
- RECORD_SALE (e.g., sold rice, given udhaar)
- RECORD_PAYMENT (e.g., received payment/cash from customer)
- RECORD_EXPENSE (e.g., paid electricity bill)
- ADD_INVENTORY (e.g., added stock)

Respond ONLY with valid JSON in this schema:
{
  "intent": "RECORD_SALE" | "RECORD_PAYMENT" | "RECORD_EXPENSE" | "ADD_INVENTORY" | "UNKNOWN",
  "confidence": number between 0 and 1,
  "requiresConfirmation": boolean,
  "entities": {
    "customer": string or null,
    "product": string or null,
    "productId": string or null,
    "quantity": number or null,
    "unit": string or null,
    "amount": number or null,
    "unitPrice": number or null,
    "paymentMethod": "CASH" | "UPI" | "CREDIT",
    "expenseCategory": string or null,
    "notes": string or null
  },
  "missingFields": string[],
  "message": "Friendly confirmation message in English or Hinglish"
}`;

  const response = await fetch(`${host}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      system: systemPrompt,
      prompt: transcript,
      format: 'json',
      stream: false,
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama request failed with status: ${response.status}`);
  }

  const data = await response.json();
  const rawResponse = data.response;
  const parsed = JSON.parse(rawResponse);

  return {
    ...parsed,
    provider: `local-ollama (${model})`,
  };
}
