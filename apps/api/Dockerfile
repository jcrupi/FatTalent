# Multi-stage Dockerfile for FatTalent (FatApp) on Fly.io
# Produces a single image that runs the Elysia API + serves the built React SPA.
# This is the classic BREEZ / Fly.io UX pattern (one deploy, one app, API + UI together).

FROM oven/bun:1 AS builder

WORKDIR /app

# Copy workspace files for dependency resolution
COPY package.json bun.lockb* ./
COPY packages ./packages
COPY apps/api ./apps/api
COPY apps/ui ./apps/ui

# Install deps
RUN bun install --frozen-lockfile

# Build the UI (Vite produces static assets)
RUN bun run --cwd apps/ui build

# Build the API (TypeScript -> JS if needed, but we run with Bun directly)
RUN bun run --cwd apps/api build || echo "No build script, using source directly with Bun"

# ---- Runtime image ----
FROM oven/bun:1-slim AS runtime

WORKDIR /app

# Copy only what we need
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/api ./apps/api
COPY --from=builder /app/apps/ui/dist ./apps/api/public   # UI static assets next to the server

WORKDIR /app/apps/api

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

# Run the Elysia server (it will serve / for the SPA + /api/* routes)
CMD ["bun", "run", "src/index.ts"]
