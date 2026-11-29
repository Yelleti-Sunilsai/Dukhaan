import { GoogleGenAI } from '@google/genai';
import { AIInterpretationResult, AIInterpretationResultSchema } from './intentSchema.js';

export async function interpretWithGemini(
  transcript: string,
  catalogProducts: Array<{ productId: string; name: string; sellingPrice: number; unit: string }>,
  customers: Array<{ customerId: string; name: string }>,
  apiKey?: string,
  modelName: string = 'gemini-1.5-flash'
): Promise<AIInterpretationResult> {
  const key = apiKey || process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_NOT_CONFIGURED');
  }

  const ai = new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'dukaanos-voice-engine',
      },
    },
  });

  const prompt = `You are the DukaanOS Indian Kirana Voice Engine.
You must interpret the shopkeeper's voice command and extract structured JSON matching the exact schema.

Store Inventory Reference:
${catalogProducts.map(p => `- ID: ${p.productId} | ${p.name} | ₹${p.sellingPrice}/${p.unit}`).join('\n')}

Store Customers Reference:
${customers.map(c => `- ID: ${c.customerId} | ${c.name}`).join('\n')}

Shopkeeper Voice Transcript: "${transcript}"

Extract the following JSON fields:
{
  "intent": "RECORD_SALE" | "ADD_INVENTORY" | "RECORD_CREDIT" | "RECORD_PAYMENT" | "RECORD_EXPENSE" | "CREATE_CUSTOMER" | "CREATE_PRODUCT" | "ADJUST_INVENTORY" | "QUERY_MEMORY",
  "confidence": 0.95,
  "requiresConfirmation": true,
  "entities": {
    "customer": "Customer Name",
    "product": "Product Name",
    "productId": "matched productId or empty string",
    "quantity": 1,
    "unit": "kg/pkts/L/etc",
    "amount": 100,
    "unitPrice": 100,
    "paymentMethod": "CREDIT" | "CASH" | "UPI",
    "expenseCategory": "string",
    "notes": "string"
  },
  "missingFields": [],
  "message": "Human friendly summary of what was understood"
}
Output STRICT JSON only with no markdown backticks.`;

  const model = modelName.includes('hydrogen') ? 'gemini-2.5-flash' : modelName;

  const response = await ai.models.generateContent({
    model: model,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
    },
  });

  const text = (response.text || '').trim();
  const cleaned = text.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
  const rawObj = JSON.parse(cleaned);
  rawObj.provider = 'gemini';
  return AIInterpretationResultSchema.parse(rawObj);
}
