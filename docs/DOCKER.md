# Docker (production)

Two images, built from the monorepo root:

| Service | Dockerfile | Port | Runs |
|---|---|---|---|
| `server` | `apps/mylife-os-server/Dockerfile` | 8001 | `bun dist/server.js` (Hono + tRPC + WebSocket) |
| `web` | `apps/mylife-os-web/Dockerfile` | 3000 | `next start` |
| `migrate` (on demand) | server `builder` stage | – | `prisma migrate deploy` |

Not in Docker: PostgreSQL (the existing `DATABASE_URL`) and Redis (Upstash, over HTTP).

## 1. Env files

The images contain **no secrets**. Compose passes these files at runtime:

| Service | `env_file` (later overrides earlier) |
|---|---|
| `server`, `migrate` | `packages/.env`, `apps/mylife-os-server/.env` |
| `web` | `packages/.env`, `apps/mylife-os-web/.env` |

Compose always sets `NODE_ENV=production` and `PORT` itself.

Check `apps/mylife-os-server/.env` for production:

- `DATABASE_URL`: your existing database. It must be reachable from inside a
  container, so use the real host and not `localhost`.
- `CORS_ORIGIN` and `API_ORIGIN`: the public web and API origins.
- `TRUST_PROXY`: how the client IP is found, used by the rate limiter.
  - `false`: nothing sits in front; the connection address is the client.
  - `1`, `2`, ...: the number of proxies in front that add to `X-Forwarded-For`
    (nginx, a load balancer, Render, Railway). `true` means `1`. Count every hop:
    Cloudflare in front of Render is `2`. The client IP is read from the right of
    the header, because the left part is written by the client and can be faked.
  - `cloudflare`: use `CF-Connecting-IP`. Only when the server accepts traffic from
    Cloudflare alone.
  - Any other value stops the server at startup.

## 2. Build-time values for the web app

`NEXT_PUBLIC_*` values are inlined by `next build`, so changing them needs a
rebuild. Set them in a root `.env` file, which Compose reads automatically and
which is git-ignored and never copied into an image:

```env
# <repo root>/.env
NEXT_PUBLIC_API_BASE_URL=https://api.your-domain.com
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```

`NEXT_PUBLIC_API_BASE_URL` must be the API's **public** URL. The browser opens
WebSockets to it, and the web container uses it for the `/trpc` rewrite and
server-side tRPC calls. The default `http://localhost:8001` only works when the
browser and the API are on the same machine. Inside the web container,
`localhost` is the container itself, so server-side calls fail with that value.

## 3. Commands

```bash
# Build and start (detached)
docker compose up -d --build

# Apply database migrations (run when migrations change)
docker compose --profile tools run --rm migrate

# Status, health and logs
docker compose ps
docker compose logs -f server web

# Readiness (database + Redis)
curl http://localhost:8001/ready

# Stop
docker compose down
```

Migrations do **not** run on start. Run the `migrate` service on purpose.

Change the host ports with `SERVER_PORT` / `WEB_PORT` (e.g. `WEB_PORT=8080`).

## 4. Run on your own PC (http://localhost)

Add the local override file `docker-compose.local.yml`:

```bash
# Start (build when code changed)
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build

# Stop and remove the containers
docker compose -f docker-compose.yml -f docker-compose.local.yml down
```

Then open http://localhost:3000 (the API is at http://localhost:8001).

What the override changes:

- `web` shares the `server` container's network, so `localhost:8001` is the
  API for both the browser and the web container. Both ports are published
  on `server`.
- `server` runs with `NODE_ENV=development`. In production it redirects
  `x-forwarded-proto: http` requests to HTTPS, which does not exist on localhost.

Keep the default ports (8001 / 3000) in local mode. The web bundle is built
with `http://localhost:8001`, so a different API port also needs a rebuild
with a matching `NEXT_PUBLIC_API_BASE_URL`.

Stop `bun run start:server` / `next start` first: they use the same ports.

## 5. Notes

- Both containers run as non-root users (`bun` / `node`) and have a
  `HEALTHCHECK`. `web` starts only once `server` reports healthy (`/health`).
- `server` handles SIGTERM with a graceful shutdown. `stop_grace_period` is 30s.
- The web image uses `next start` with production `node_modules`. Adding
  `output: "standalone"` to `next.config.js` would shrink it, but that change
  has not been approved, so it isn't made.
