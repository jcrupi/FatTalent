# Dockerfile for Geni Assessment service (separate Fly app)
# Pure Elysia service + hosted /widget page. Follows BREEZ/Fly.io patterns.

FROM oven/bun:1-slim

WORKDIR /app

COPY package.json bun.lockb* ./
COPY packages ./packages
COPY apps/geni-assessment ./apps/geni-assessment

RUN bun install --frozen-lockfile --production

WORKDIR /app/apps/geni-assessment

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["bun", "run", "src/index.ts"]
