import { AIInterpretationResult, AIInterpretationResultSchema } from './intentSchema.js';

export async function interpretWithOpenRouter(
  transcript: string,
  catalogProducts: Array<{ productId: string; name: string; sellingPrice: number; unit: string }>,
  customers: Array<{ customerId: string; name: string }>,
  apiKey?: string,
  modelName?: string
): Promise<AIInterpretationResult> {
  const key = apiKey || process.env.OPENROUTER_API_KEY;
  const model = modelName || process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-lite-001';
  if (!key) {
    throw new Error('OPENROUTER_API_KEY_NOT_CONFIGURED');
  }

  const prompt = `You are DukaanOS AI Voice Interpreter for Indian Kirana stores.
Parse this voice command into structured JSON:
Inventory:
${catalogProducts.map(p => `- ${p.productId}: ${p.name} (₹${p.sellingPrice})`).join('\n')}
Customers:
${customers.map(c => `- ${c.customerId}: ${c.name}`).join('\n')}

Transcript: "${transcript}"

Return JSON matching:
{
  "intent": "RECORD_SALE",
  "confidence": 0.95,
  "requiresConfirmation": true,
  "entities": {
    "customer": "Customer Name",
    "product": "Product Name",
    "productId": "matched productId if found or empty string",
    "quantity": 1,
    "unit": "unit",
    "amount": 100,
    "unitPrice": 100,
    "paymentMethod": "CREDIT"
  },
  "missingFields": [],
  "message": "Human friendly summary of the transaction"
}`;

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      'HTTP-Referer': 'https://dukaanos.app',
      'X-Title': 'DukaanOS',
    },
    body: JSON.stringify({
      model: model,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OPENROUTER_ERROR: ${response.status} ${errText}`);
  }

  const data: any = await response.json();
  const content = data?.choices?.[0]?.message?.content || '{}';
  const parsed = JSON.parse(content);
  parsed.provider = 'openrouter';
  return AIInterpretationResultSchema.parse(parsed);
}
