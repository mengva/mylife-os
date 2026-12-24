# syntax=docker/dockerfile:1
#
# myLifeOS API server (Bun + Hono + tRPC + Prisma), production image.
# Build from the monorepo root:
#   docker build -f apps/mylife-os-server/Dockerfile -t mylife-os-server .
#
# Mirrors the root scripts:
#   build:server = prisma generate && bun build src/server/server.ts --outdir dist --target bun --packages external
#   start:server = bun dist/server.js

ARG BUN_VERSION=1.4.4

# ---------------------------------------------------------------------------
# deps: install every workspace dependency (dev included) from bun.lock
# ---------------------------------------------------------------------------
FROM oven/bun:${BUN_VERSION} AS deps
WORKDIR /app

COPY package.json bun.lock ./
COPY apps/mylife-os-server/package.json apps/mylife-os-server/
COPY apps/mylife-os-web/package.json apps/mylife-os-web/
COPY packages/shared/package.json packages/shared/
COPY packages/ui/package.json packages/ui/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/typescript-config/package.json packages/typescript-config/

RUN bun install --frozen-lockfile --ignore-scripts

# ---------------------------------------------------------------------------
# builder: generate the Prisma client and bundle the server.
# Also used by the `migrate` service in docker-compose.yml (it has the Prisma CLI).
# ---------------------------------------------------------------------------
FROM deps AS builder
WORKDIR /app
COPY . .

WORKDIR /app/apps/mylife-os-server
# prisma.config.ts requires DATABASE_URL to be set, but `generate` never connects.
# This placeholder exists only for this RUN step and is not stored in the image.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" bunx --bun prisma generate \
 && bun build src/server/server.ts --outdir dist --target bun --packages external

# ---------------------------------------------------------------------------
# prod-deps: runtime dependencies only (the bundle keeps npm packages external)
# ---------------------------------------------------------------------------
FROM oven/bun:${BUN_VERSION} AS prod-deps
WORKDIR /app

COPY package.json bun.lock ./
COPY apps/mylife-os-server/package.json apps/mylife-os-server/
COPY apps/mylife-os-web/package.json apps/mylife-os-web/
COPY packages/shared/package.json packages/shared/
COPY packages/ui/package.json packages/ui/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/typescript-config/package.json packages/typescript-config/

RUN bun install --frozen-lockfile --production --ignore-scripts

# ---------------------------------------------------------------------------
# runner: slim, non-root
# ---------------------------------------------------------------------------
FROM oven/bun:${BUN_VERSION}-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    PORT=8001

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/apps/mylife-os-server/package.json ./apps/mylife-os-server/package.json
COPY --from=builder /app/apps/mylife-os-server/dist ./apps/mylife-os-server/dist

WORKDIR /app/apps/mylife-os-server
USER bun

EXPOSE 8001

# /health is the liveness endpoint in src/server/app.ts (exempt from the HTTPS redirect).
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD ["bun", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 8001) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

# server.ts handles SIGTERM/SIGINT with a graceful shutdown.
CMD ["bun", "dist/server.js"]
