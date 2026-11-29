# Multi-stage production Dockerfile for DukaanOS
FROM node:20-alpine AS builder

WORKDIR /app

# Copy dependency manifests
COPY package.json package-lock.json ./

# Install all dependencies (including dev for building Vite frontend)
RUN npm ci

# Copy full source
COPY . .

# Build Vite frontend bundle
RUN npm run build

# Stage 2: Lean Production Runtime
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Install production tools if needed
RUN apk add --no-cache curl

# Copy dependencies and built assets
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm install -g tsx

# Copy built frontend from builder stage
COPY --from=builder /app/dist ./dist

# Copy backend source and seed business data
COPY backend ./backend
COPY DukaanOS_Business_Data.xlsx ./DukaanOS_Business_Data.xlsx

# Expose server port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

# Start DukaanOS production server
CMD ["tsx", "backend/server.ts"]
