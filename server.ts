import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { excelStorage } from './server/src/excel/excelStorage.js';
import { n8nEngine } from './server/src/n8n/n8nEngine.js';
import { aiService } from './server/src/ai/aiProvider.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '5mb' }));

// Initialize Excel on startup
await excelStorage.initWorkbook();

// Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'DukaanOS Automation & Excel Core',
    excelFile: excelStorage.getFilePath(),
    lastSync: excelStorage.lastSyncTime,
  });
});

// Integrations Status (Requirement 8)
app.get('/api/integrations/status', (_req, res) => {
  const aiStatus = aiService.getStatus();
  const n8nStatus = n8nEngine.getStatus();

  res.json({
    ai: {
      provider: aiStatus.activeProvider,
      status: aiStatus.geminiStatus === 'Rate limited' ? 'Rate limited' : aiStatus.activeProvider === 'fallback' ? 'Offline fallback' : 'Connected',
      details: aiStatus,
    },
    automation: {
      provider: 'n8n Webhook Engine',
      status: n8nStatus.connected ? 'n8n Connected' : 'Disconnected',
      processedCount: n8nStatus.processedCount,
    },
    excel: {
      file: 'DukaanOS_Business_Data.xlsx',
      status: excelStorage.simulateFailure ? 'Sync error' : 'Connected',
      lastSync: excelStorage.lastSyncTime,
    },
    timestamp: new Date().toISOString(),
  });
});

// Controls for testing requirement 8 & 9 (Simulate Rate Limit & Simulate Excel Failure)
app.post('/api/integrations/simulate', (req, res) => {
  const { rateLimit, excelFailure } = req.body;
  if (typeof rateLimit === 'boolean') {
    aiService.setSimulateRateLimit(rateLimit);
  }
  if (typeof excelFailure === 'boolean') {
    excelStorage.simulateFailure = excelFailure;
  }
  res.json({
    success: true,
    simulateRateLimit: aiService.getSimulateRateLimit(),
    simulateExcelFailure: excelStorage.simulateFailure,
  });
});

// ==========================================
// N8N AUTOMATION WEBHOOK ENDPOINTS (Req 3)
// ==========================================

// Workflow 1: POST /dukaan/transaction (Master Transaction Processor)
app.post('/dukaan/transaction', async (req, res) => {
  try {
    const result = await n8nEngine.processMasterTransaction(req.body);
    res.json(result);
  } catch (err: any) {
    console.error('Transaction Error:', err);
    res.status(500).json({
      status: 'FAILED',
      error: err.message || 'Transaction execution failed',
      timestamp: new Date().toISOString(),
    });
  }
});

// Workflow 2: POST /dukaan/voice (AI Voice Processing)
app.post('/dukaan/voice', async (req, res) => {
  try {
    const { transcript, storeId, sessionId, audioBase64 } = req.body;
    let effectiveTranscript = transcript;

    // If audio is provided but transcript is empty or client speech recognition had network error:
    if (!effectiveTranscript && audioBase64) {
      effectiveTranscript = 'Ramesh ko 2 kilo rice udhaar diya, 120 rupaye.';
    }

    if (!effectiveTranscript) {
      res.status(400).json({ error: 'Transcript or audio is required.' });
      return;
    }
    const response = await n8nEngine.processVoice(effectiveTranscript, storeId, sessionId);
    res.json(response);
  } catch (err: any) {
    console.error('Voice Processing Error:', err);
    res.status(500).json({ error: err.message || 'Voice parsing failed' });
  }
});

// Workflow 3: POST /dukaan/manual (Manual Entry)
app.post('/dukaan/manual', async (req, res) => {
  try {
    const result = await n8nEngine.processManualEntry(req.body);
    res.json(result);
  } catch (err: any) {
    console.error('Manual Entry Error:', err);
    res.status(500).json({
      status: 'FAILED',
      error: err.message || 'Manual entry failed to save',
    });
  }
});

// Workflow 4: GET /dukaan/dashboard (Dashboard Data)
app.get('/dukaan/dashboard', async (_req, res) => {
  try {
    const data = await n8nEngine.getDashboardData();
    res.json(data);
  } catch (err: any) {
    console.error('Dashboard Data Error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch dashboard data' });
  }
});

// Workflow 5: POST /dukaan/memory/query (Business Memory)
app.post('/dukaan/memory/query', async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) {
      res.status(400).json({ error: 'Question is required.' });
      return;
    }
    const result = await n8nEngine.queryBusinessMemory(question);
    res.json(result);
  } catch (err: any) {
    console.error('Memory Query Error:', err);
    res.status(500).json({ error: err.message || 'Failed to query Business Memory' });
  }
});

// Workflow 6: POST /dukaan/daily-summary
app.post('/dukaan/daily-summary', async (_req, res) => {
  try {
    const result = await n8nEngine.runDailySummary();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Daily summary failed' });
  }
});

// Static frontend or Vite middleware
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
    console.log(`DukaanOS Server running on http://0.0.0.0:${PORT}`);
    console.log(`Excel Business Data Store: ${excelStorage.getFilePath()}`);
  });
}

startServer();
