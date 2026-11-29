import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'dukaanos-server' });
});

app.post('/api/voice-parse', async (req, res) => {
  try {
    const { transcript, inventory, customers } = req.body as {
      transcript?: string;
      inventory?: Array<{ id: string; name: string; unit: string; price: number; stock: number }>;
      customers?: Array<{ id: string; name: string; udhaarBalance: number }>;
    };

    if (!transcript || typeof transcript !== 'string' || !transcript.trim()) {
      res.status(400).json({ error: 'Transcript is required.' });
      return;
    }

    const ai = getGeminiClient();

    const inventoryList = (inventory ?? [])
      .map((item) => `- id:${item.id} | ${item.name} | ₹${item.price}/${item.unit} | stock:${item.stock}`)
      .join('\n');

    const customerList = (customers ?? [])
      .map((c) => `- id:${c.id} | ${c.name} | udhaar:₹${c.udhaarBalance}`)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are DukaanOS Voice Bahi-Khata AI for Ravi General Store (an Indian Kirana shop).
Parse the shopkeeper's voice/text command in Hindi, Hinglish, Bhojpuri, Punjabi, Gujarati, or English into a structured store action.

Store Inventory:
${inventoryList}

Store Customers:
${customerList}

Shopkeeper Command: "${transcript.trim()}"

Rules:
1. Match mentioned products to the closest inventory item ID and price when available. If an item is not in the catalog, set productId to "" and estimate a realistic Indian Kirana price in INR.
2. Match customer names fuzzily (e.g. "Ramesh" -> "Ramesh (Plumber)", "Sunita" -> "Sunita Devi", "Kishan" -> "Kishan Tea Stall"). If no customer is mentioned for a sale, use "Walk-in Customer".
3. Determine intent carefully:
   - "udhaar_add": customer taking goods on credit (words like udhaar, khata, baaki, likh do, credit).
   - "udhaar_payment": customer paying back old udhaar/dues (words like jama, wapas diye, vasool, received, paid back, settled).
   - "sale": cash or UPI counter sale (words like becha, bill, UPI, PhonePe, GPay, cash, liya, paid).
   - "expense": shop expense (words like kharch, chai, bijli, auto, kiraya, delivery charge, tea).
   - "stock_add": inward stock / supplier restock (words like stock aaya, inward, order, mangwa lo, restock, added stock).
   - "query": asking a question about sales, stock, or dues.
4. For paymentMethod, return "UPI", "Cash", or "Udhaar".
5. Compute lineTotal = quantity * unitPrice and totalAmount = sum of lineTotals (or stated amount for payment/expense).
6. Write replyText as a concise, natural Hinglish/English confirmation summary (e.g., "₹142 added to Ramesh's Khata (2 pkts Amul Taaza Milk + 1 kg Sugar)").`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            intent: {
              type: Type.STRING,
              description: 'One of: sale, udhaar_add, udhaar_payment, expense, stock_add, query',
            },
            customerName: {
              type: Type.STRING,
              description: 'Matched customer name or Walk-in Customer',
            },
            paymentMethod: {
              type: Type.STRING,
              description: 'One of: UPI, Cash, Udhaar',
            },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  productId: { type: Type.STRING },
                  name: { type: Type.STRING },
                  quantity: { type: Type.NUMBER },
                  unit: { type: Type.STRING },
                  unitPrice: { type: Type.NUMBER },
                  lineTotal: { type: Type.NUMBER },
                },
                required: ['name', 'quantity', 'unit', 'unitPrice', 'lineTotal'],
              },
            },
            totalAmount: { type: Type.NUMBER },
            expenseCategory: { type: Type.STRING },
            expenseNote: { type: Type.STRING },
            replyText: { type: Type.STRING },
          },
          required: ['intent', 'customerName', 'paymentMethod', 'items', 'totalAmount', 'replyText'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Empty response from AI parser.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Voice parsing failed.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/business-memory/ask', async (req, res) => {
  try {
    const { question, storeContext } = req.body as {
      question?: string;
      storeContext?: Record<string, unknown>;
    };

    if (!question || typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ error: 'Question is required.' });
      return;
    }

    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are DukaanOS Business Memory AI for Ravi General Store (Gandhi Road).
Answer the shopkeeper's question concisely using the live store snapshot below. Use exact INR (₹) amounts, product names, and practical Kirana store recommendations. Keep it under 110 words in clear, warm Hinglish-friendly English.

Store Snapshot:
${JSON.stringify(storeContext ?? {}, null, 2)}

Shopkeeper Question: "${question.trim()}"`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const answer = (response.text ?? '').trim();
    if (!answer) {
      res.status(502).json({ error: 'No response generated.' });
      return;
    }

    res.json({ answer });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to query Business Memory.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DukaanOS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
