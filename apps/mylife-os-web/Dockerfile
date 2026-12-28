# syntax=docker/dockerfile:1
#
# myLifeOS web app (Next.js), production image.
# Build from the monorepo root:
#   docker build -f apps/mylife-os-web/Dockerfile \
#     --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.example.com \
#     --build-arg NEXT_PUBLIC_SITE_URL=https://example.com \
#     -t mylife-os-web .
#
# NEXT_PUBLIC_* values are inlined into the bundle by `next build`, and the
# tRPC rewrite in next.config.js is fixed at build time too. Changing them
# means rebuilding the image.

ARG BUN_VERSION=1.4.4
ARG NODE_VERSION=22

FROM oven/bun:${BUN_VERSION} AS bun

# Next.js runs on Node; Bun is only used to install from bun.lock.
FROM node:${NODE_VERSION}-bookworm-slim AS base
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
RUN ln -s bun /usr/local/bin/bunx
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

# ---------------------------------------------------------------------------
# deps: install every workspace dependency (dev included) from bun.lock
# ---------------------------------------------------------------------------
FROM base AS deps
COPY package.json bun.lock ./
COPY apps/mylife-os-server/package.json apps/mylife-os-server/
COPY apps/mylife-os-web/package.json apps/mylife-os-web/
COPY packages/shared/package.json packages/shared/
COPY packages/ui/package.json packages/ui/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/typescript-config/package.json packages/typescript-config/

RUN bun install --frozen-lockfile --ignore-scripts

# ---------------------------------------------------------------------------
# builder: the web app imports types and shared code from the server and
# packages/shared (@/server/*, @workspace/shared/*), so the whole repo is needed.
# ---------------------------------------------------------------------------
FROM deps AS builder

ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_API_PREFIX
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL} \
    NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
    NEXT_PUBLIC_API_PREFIX=${NEXT_PUBLIC_API_PREFIX} \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}

COPY . .

# Same Prisma client the server uses (its types flow into the tRPC router types).
# prisma.config.ts requires DATABASE_URL, but `generate` never connects.
RUN cd apps/mylife-os-server \
    && DATABASE_URL="postgresql://build:build@localhost:5432/build" bunx prisma generate

# next.config.js loads ../../packages/.env (non-secret shared settings) here.
RUN cd apps/mylife-os-web \
    && bun run build \
    && rm -rf .next/cache

# ---------------------------------------------------------------------------
# prod-deps: runtime dependencies only
# ---------------------------------------------------------------------------
FROM base AS prod-deps
COPY package.json bun.lock ./
COPY apps/mylife-os-server/package.json apps/mylife-os-server/
COPY apps/mylife-os-web/package.json apps/mylife-os-web/
COPY packages/shared/package.json packages/shared/
COPY packages/ui/package.json packages/ui/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/typescript-config/package.json packages/typescript-config/

RUN bun install --frozen-lockfile --production --ignore-scripts \
    && mkdir -p apps/mylife-os-web/node_modules

# ---------------------------------------------------------------------------
# runner: non-root `next start`
# ---------------------------------------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

COPY --from=prod-deps /app/package.json ./package.json
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=prod-deps /app/apps/mylife-os-web/node_modules ./apps/mylife-os-web/node_modules

# `next start` needs the build output plus next.config.js and the helpers it imports.
COPY --from=builder /app/apps/mylife-os-web/package.json ./apps/mylife-os-web/package.json
COPY --from=builder /app/apps/mylife-os-web/next.config.js ./apps/mylife-os-web/next.config.js
COPY --from=builder /app/apps/mylife-os-web/lib/api-url ./apps/mylife-os-web/lib/api-url
COPY --from=builder /app/apps/mylife-os-web/lib/security-headers ./apps/mylife-os-web/lib/security-headers
COPY --from=builder --chown=node:node /app/apps/mylife-os-web/.next ./apps/mylife-os-web/.next

WORKDIR /app/apps/mylife-os-web
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/', { redirect: 'manual' }).then(r => process.exit(r.status < 500 ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "/app/node_modules/next/dist/bin/next", "start"]
