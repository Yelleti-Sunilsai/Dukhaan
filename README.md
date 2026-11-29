# 🏪 DukaanOS: The Voice-First Operating System for Local Retail

> **Transforming everyday Indian Kirana stores and local merchants with an AI-powered, Voice-First Business Operating System backed by automated workflows and single-file Excel data persistence.**

---

## 💡 The Big Idea: Why DukaanOS?

Over **12+ million Kirana stores** form the backbone of India's retail economy. Yet, most shop owners still rely on physical paper khata (ledgers), manual chalk marks, or disjointed, complex POS software. 

### The Problem
- **Friction at the Counter:** Shopkeepers cannot type on keyboards or navigate nested menus while serving customers, weighing items, or handling cash.
- **Linguistic Barrier:** Kirana owners naturally communicate in colloquial Hindi, Hinglish, or regional dialects (e.g., *"Ramesh ko 2 kilo rice udhaar diya, 120 rupaye"*).
- **Udhaar (Credit) Leakage:** Forgetting to record informal customer credit accounts for up to 15-20% revenue leakage and disputes.
- **Complex Software:** Heavy ERPs and relational databases are intimidating, require cloud maintenance, and do not offer owners simple, tangible ownership over their records.

### The DukaanOS Solution
**DukaanOS** provides a high-speed, voice-native operating system designed specifically around the daily habits of shopkeepers:
1. **Natural Voice Input (Hinglish & Multi-dialects):** Speak naturally or type. DukaanOS parses intents accurately with structured extraction.
2. **Instant Multi-Table Sync:** A single utterance automatically updates the Sales ledger, deducts Inventory stock, and increments/decrements Udhaar (credit) ledgers.
3. **Failsafe AI Architecture:** A 4-tier waterfall fallback mechanism (Gemini 2.5 Flash $\rightarrow$ OpenRouter $\rightarrow$ Local Ollama $\rightarrow$ Deterministic Rule-Based Fallback) guarantees 100% uptime even during rate-limits or offline conditions.
4. **Excel as Single Source of Truth (`DukaanOS_Business_Data.xlsx`):** Zero vendor lock-in. Shop owners can open, inspect, audit, or share their business data via standard Microsoft Excel / Google Sheets at any time.
5. **n8n Orchestration Core:** Enterprise-grade webhook automation patterns managing transactions, voice parsing, dashboards, business memory, and end-of-day summaries with built-in idempotency.

---

## 🏗️ Architecture & How It Works

```
                        ┌─────────────────────────────────────────┐
                        │         Kirana Store Owner / User       │
                        │   (Voice via Web Speech API / UI / Mic) │
                        └────────────────────┬────────────────────┘
                                             │
                                             ▼
                        ┌─────────────────────────────────────────┐
                        │        Modern React 18 + Tailwind UI    │
                        │  • Voice Assistant (Hold-to-Talk)       │
                        │  • Real-time Live Dashboard & Analytics │
                        │  • Inventory & Stock Low-Alerts         │
                        │  • Customer Khata & Udhaar Tracking     │
                        │  • Business Memory Q&A ("Dukaan AI")   │
                        └────────────────────┬────────────────────┘
                                             │ HTTP / Webhooks
                                             ▼
                        ┌─────────────────────────────────────────┐
                        │      Express + TypeScript Middleware    │
                        │       (Backend Port: 3000 / 0.0.0.0)    │
                        └───────┬─────────────────────────┬───────┘
                                │                         │
            ┌───────────────────┴───────┐                 │
            ▼                           ▼                 ▼
 ┌──────────────────────┐    ┌─────────────────────┐  ┌───────────────────────────┐
 │   n8n Webhook Engine │    │  Multi-Tier AI LLM  │  │   Excel Data Storage Core │
 │ • Idempotency Check  │    │  Waterfall Pipeline │  │  (ExcelJS Atomic Engine)  │
 │ • Workflow 1: Tx     │    │  1. Gemini 2.5      │  ├───────────────────────────┤
 │ • Workflow 2: Voice  │◄──►│  2. OpenRouter      │  │ • Products Sheet          │
 │ • Workflow 3: Manual │    │  3. Ollama (Local)  │  │ • Sales Sheet             │
 │ • Workflow 4: Stats  │    │  4. Regex Fallback  │  │ • Customers Sheet         │
 │ • Workflow 5: Memory │    └─────────────────────┘  │ • Credit Transactions     │
 │ • Workflow 6: EOD    │                             │ • Inventory Transactions  │
 └──────────────────────┘                             │ • Expenses Sheet          │
                                                      │ • Daily Summaries Sheet   │
                                                      └───────────────────────────┘
```

---

## ✨ Key Features

| Feature | Description |
|---|---|
| 🎙️ **Voice-First Sales & Udhaar** | Speak phrases like *"Ramesh ko 2 kilo cheeni udhaar di 90 rupaye"* or *"Suresh ne 200 rupaye jama kiye"*. Extracted into strict JSON schemas with confidence ratings. |
| 🛡️ **Fault-Tolerant AI Engine** | Primary calls go through Google Gemini with immediate fallback to OpenRouter, Ollama, and an offline regex pattern matcher for zero-downtime counter operations. |
| 📊 **Real-Time Analytics Dashboard** | Today's revenue, net profit, outstanding udhaar balance, inventory stock levels, and low-stock warnings dynamically computed directly from Excel rows. |
| 📒 **Customer Khata (Udhaar Ledger)** | Complete ledger per customer showing transaction history, balance owing, repayment timeline, and phone contacts. |
| 📦 **Automated Inventory Control** | Automatic deductions upon sale; real-time alerts when items breach min-stock threshold (`low_stock`); full inventory transaction audit trail. |
| 🧠 **Business Memory Q&A** | Ask strategic questions about your store: *"Which item sold the most this week?"*, *"Who owes more than ₹500?"*, *"What was my total profit yesterday?"*. |
| 🔁 **Idempotent Webhook Processing** | All webhook payloads carry a deterministic idempotency key (`idempotencyKey`), preventing double-billing on retries. |
| 📑 **Excel File Portability** | All master data resides in `DukaanOS_Business_Data.xlsx` with clean cell styling, frozen header rows, and formatted currency. |

---

## 📁 Repository Structure

```
Dukhaan/
├── DukaanOS_Business_Data.xlsx       # Live Excel workbook (Single Source of Truth)
├── backend/
│   ├── server.ts                    # Unified Express API + Vite Middleware server
│   ├── .env                         # Backend environment variables
│   ├── prisma/
│   │   └── schema.prisma            # Reference relational schema mapping
│   └── src/
│       ├── ai/                      # Multi-provider AI system
│       │   ├── aiProvider.ts        # Waterfall coordinator (Gemini -> OpenRouter -> Ollama -> Fallback)
│       │   ├── geminiProvider.ts    # Google Gemini 2.5 Flash implementation
│       │   ├── openRouterProvider.ts# OpenRouter client
│       │   ├── ollamaProvider.ts    # Local Ollama client
│       │   ├── fallbackParser.ts    # Deterministic regex parser
│       │   └── intentSchema.ts      # Zod validation schemas for all intents
│       ├── excel/
│       │   └── excelStorage.ts      # ExcelJS engine with atomic disk writes & table synchronization
│       ├── n8n/
│       │   └── n8nEngine.ts         # In-memory implementation of the 6 n8n workflows
│       └── testAllRequirements.ts   # 10-requirement automated test suite
├── n8n-workflows/                   # Exportable n8n workflow JSON definitions
│   ├── dukaanos-workflows-manifest.json
│   ├── workflow-1-master-transaction-processor.json
│   ├── workflow-2-voice-processor.json
│   ├── workflow-3-manual-entry.json
│   ├── workflow-4-dashboard-data.json
│   ├── workflow-5-business-memory.json
│   └── workflow-6-daily-summary.json
├── src/                             # React 18 Frontend
│   ├── App.tsx                      # Root component & navigation tabs
│   ├── components/
│   │   ├── VoiceAssistantView.tsx   # Live speech recognition, AI intent preview & voice tester
│   │   ├── DashboardView.tsx        # High-level metrics, charts, & system status
│   │   ├── InventoryView.tsx        # Product catalog & stock manager
│   │   ├── SalesView.tsx            # Sales ledger & receipt records
│   │   ├── CustomersAndUdhaarView.tsx # Khata book with repayments
│   │   ├── ExpensesAndAnalyticsView.tsx # Expense tracker & financial stats
│   │   ├── MemoryAndSettingsView.tsx # Dukaan AI memory search & integration status
│   │   └── ActionModals.tsx         # Quick manual action dialogs
│   ├── main.tsx
│   └── index.css
├── package.json                     # Unified scripts & project dependencies
├── tsconfig.json
└── vite.config.ts
```

---

## 🚀 Quickstart & Setup Guide

### 1. Prerequisites
- **Node.js**: `v18.0.0` or higher
- **npm** or **pnpm**
- *(Optional)* Gemini API Key from [Google AI Studio](https://aistudio.google.com/) for cloud LLM reasoning.

### 2. Installation
Clone the repository and install all dependencies:
```bash
git clone https://github.com/your-username/dukaanos.git
cd Dukhaan
npm install
```

### 3. Configure Environment Variables
Create or edit your `.env` file in the root and in `backend/.env`:

```env
PORT=3000
NODE_ENV=development

# AI Provider Configurations
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# Optional Providers
OPENROUTER_API_KEY=your_openrouter_api_key_here
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3:8b
```

> **Note:** Even without API keys, DukaanOS will seamlessly use its **Rule-Based Fallback Parser**, so all features work out-of-the-box!

### 4. Running the Application
Start the integrated backend and frontend server:
```bash
npm run dev
```

Visit **`http://localhost:3000`** in your browser.

---

## 🧪 Running Automated Tests

DukaanOS comes with a comprehensive 10-point technical verification suite that exercises all core business workflows:

```bash
npm test
```

### Verified Test Cases:
1. **Manual Sale Recording**: Creates sale and updates Excel rows.
2. **Voice Intent Parsing & Execution**: Parses Hinglish voice utterance into structured transactions.
3. **Automated Inventory Reduction**: Verifies stock decreases and logs an `InventoryTransaction`.
4. **Customer Credit (Udhaar) Increment**: Automatically tracks outstanding balance for customers.
5. **Customer Repayment**: Decreases outstanding debt and logs a repayment entry.
6. **Expense Logging**: Records operational expenses and updates profit calculation.
7. **Webhook Idempotency**: Tests duplicate payloads with the same idempotency key to prevent double entries.
8. **AI Rate-Limit Fallback**: Simulates a 429 rate limit to ensure fallback to secondary providers.
9. **Excel Storage Error Handling**: Simulates storage write failures with graceful error codes.
10. **Live Dashboard Integrity**: Confirms real-time metrics match active Excel data rows.

---

## 🗣️ Voice Usage Guide (Sample Phrases)

DukaanOS supports colloquial Hinglish and English commands:

| Action | What to Say (Voice / Input) | What DukaanOS Does |
|---|---|---|
| **Cash Sale** | *"Sold 1 kg sugar for 45 rupees cash"* | Adds Sale, reduces Sugar stock by 1 kg, leaves customer balance untouched. |
| **Credit (Udhaar) Sale** | *"Ramesh ko 2 kilo rice udhaar diya, 120 rupaye"* | Adds Sale, reduces Rice stock by 2 kg, adds ₹120 to Ramesh's Udhaar. |
| **Debt Repayment** | *"Suresh ne 200 rupaye jama kiye"* | Logs payment, decreases Suresh's outstanding debt by ₹200. |
| **Record Expense** | *"Bijli ka bill bhara 450 rupaye"* | Categorizes expense under Utilities, updates profit analytics. |
| **Add / Restock Item** | *"Added 10 packets Tata Salt, cost 200 rupees"* | Increases Tata Salt inventory by 10 units, logs inventory transaction. |
| **Business Inquiry** | *"Who owes the most udhaar right now?"* | Analyzes customer sheets and responds with top debtor balances. |

---

## 🔌 API & Webhook Reference

All endpoints accept and return `application/json`:

### 1. `POST /dukaan/transaction`
Master idempotent endpoint for sales, credit, repayments, stock adjustments, and expenses.
```json
{
  "idempotencyKey": "tx-1738192000-abc",
  "type": "SALE",
  "amount": 120,
  "paymentMethod": "CREDIT",
  "customerId": "cust-1",
  "customerName": "Ramesh",
  "items": [
    { "productId": "prod-1", "name": "Rice (Sona Masoori)", "quantity": 2, "price": 60 }
  ]
}
```

### 2. `POST /dukaan/voice`
Processes natural language transcripts through the waterfall AI provider.
```json
{
  "transcript": "Ramesh ko 2 kilo rice udhaar diya, 120 rupaye",
  "storeId": "store-main-1"
}
```

### 3. `GET /dukaan/dashboard`
Returns live aggregates calculated directly from `DukaanOS_Business_Data.xlsx`.

### 4. `POST /dukaan/memory/query`
Natural language query against the store's current business state.
```json
{
  "question": "Kitna udhaar baaki hai market me?"
}
```

### 5. `GET /api/integrations/status`
Checks the live status of the AI Provider, n8n Automation Engine, and Excel Storage.

---

## 📊 Excel Sheet Schema Reference

The single workbook `DukaanOS_Business_Data.xlsx` contains the following structured sheets:
- **`Products`**: `Product ID`, `Name`, `Category`, `Price (Selling)`, `Cost (Purchase)`, `Stock`, `Unit`, `Low Stock Threshold`, `Last Updated`.
- **`Sales`**: `Transaction ID`, `Date & Time`, `Customer ID`, `Customer Name`, `Items Summary`, `Total Amount`, `Payment Method`, `Status`.
- **`Customers`**: `Customer ID`, `Name`, `Phone`, `Total Udhaar Outstanding`, `Last Transaction Date`, `Status`.
- **`CreditTransactions`**: `Credit Tx ID`, `Customer ID`, `Date`, `Type` (CREDIT / REPAYMENT), `Amount`, `Related Tx ID`, `Notes`.
- **`InventoryTransactions`**: `Tx ID`, `Product ID`, `Date`, `Quantity Change`, `Reason` (SALE / RESTOCK / DAMAGE), `Reference`.
- **`Expenses`**: `Expense ID`, `Date`, `Category`, `Amount`, `Description`, `Payment Method`.
- **`DailySummaries`**: `Date`, `Total Sales`, `Cash Collected`, `Credit Given`, `Expenses`, `Net Profit`, `Top Selling Item`.

---

## 🛠️ Production Build

To bundle the frontend for production:
```bash
npm run build
```
Run in production mode:
```bash
NODE_ENV=production npm start
```

---

## 📜 License
MIT © 2026 DukaanOS Team. Designed for the everyday heroes of local retail.
