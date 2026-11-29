# 🚀 DukaanOS Production Deployment Guide

This guide covers deploying DukaanOS to production using **Render**, **Railway**, **Fly.io**, **Docker**, or as a standalone Linux service.

---

## 📋 Architectural Overview

- **Frontend:** React 18, Tailwind CSS, Lucide icons, Vite. Precompiled into static assets (`dist/`).
- **Backend:** Node.js (v20+) Express with TypeScript runtime.
- **Persistence:** Standalone Excel Core (`DukaanOS_Business_Data.xlsx`) with zero cloud database dependency, atomic write locking, and full audit logs.
- **AI Engine:** Multi-tier waterfall (Gemini $\rightarrow$ OpenRouter $\rightarrow$ Ollama $\rightarrow$ Deterministic Offline Regex Fallback).

---

## 🌐 1. Deploying on Render (Recommended)

Render provides automatic Git deploys and persistent disk support.

### Option A: Using `render.yaml` (Blueprint)
1. Push your repository to GitHub:
   ```bash
   git push origin main
   ```
2. Go to [Render Dashboard](https://dashboard.render.com/) $\rightarrow$ **Blueprints** $\rightarrow$ **New Blueprint Instance**.
3. Select your `Dukhaan` repository. Render reads `render.yaml` automatically:
   - Sets up Node web service.
   - Attaches a persistent disk at `/data` (for your Excel file).
   - Configures build (`npm install && npm run build`) and start (`npm start`).
4. Click **Apply**.

### Option B: Manual Web Service
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Environment Variables:**
  - `NODE_ENV`: `production`
  - `PORT`: `10000`
  - `AI_PROVIDER`: `local` (or `gemini` if you add `GEMINI_API_KEY`)

---

## 🚂 2. Deploying on Railway

1. Install Railway CLI or connect via GitHub:
   ```bash
   railway login
   railway init
   railway up
   ```
2. Railway detects `Dockerfile` or `package.json` automatically.
3. In Railway settings, add a **Volume** mounted at `/app/data` (optional, to keep the `.xlsx` file across container redeploys) and set environment variable:
   - `EXCEL_FILE_PATH`: `/app/data/DukaanOS_Business_Data.xlsx`
4. Set **Port** to `3000`.

---

## 🪰 3. Deploying on Fly.io

1. Authenticate with Fly:
   ```bash
   fly auth login
   ```
2. Create volume for business data:
   ```bash
   fly volumes create dukaanos_data --region bom --size 1
   ```
3. Deploy using the provided `fly.toml`:
   ```bash
   fly deploy
   ```

---

## 🐳 4. Deploying with Docker / Docker Compose

### Using Docker Compose (Single Command)
```bash
docker compose up -d --build
```
- Access at: `http://localhost:3000`
- Check health: `curl http://localhost:3000/api/health`
- Business data stored safely in docker volume `dukaanos_data`.

### Manual Docker Build & Run
```bash
docker build -t dukaanos:latest .
docker run -d -p 3000:3000 --name dukaanos-app dukaanos:latest
```

---

## 💻 5. Local/VPS Linux Production Service (Systemd / PM2)

If running on a VPS (EC2, DigitalOcean droplet, or Kirana counter PC):

```bash
# 1. Install production dependencies and build assets
npm ci
npm run build

# 2. Run with PM2 for auto-restart and zero downtime
npm install -g pm2
NODE_ENV=production pm2 start backend/server.ts --name dukaanos --interpreter tsx

# 3. Configure startup on system reboot
pm2 startup
pm2 save
```

---

## 🧪 Production Verification

Verify the live deployment:

```bash
# Health check
curl -X GET http://localhost:3000/api/health

# Integrations status (AI, n8n, Excel)
curl -X GET http://localhost:3000/api/integrations/status

# Record test transaction
curl -X POST http://localhost:3000/dukaan/transaction \
  -H "Content-Type: application/json" \
  -d '{
    "storeId": "store-kirana-main",
    "customer": { "name": "Mohan" },
    "items": [{ "productName": "Sugar", "quantity": 1, "unitPrice": 45 }],
    "paymentMethod": "CASH"
  }'
```
