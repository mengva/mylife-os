# Docker (production)

**Status:** Mandatory. Variables and commands compared with the code on 2026-12-29. The images were not built then.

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
- `API_PREFIX`: the path of the API, `/api/v1`. The server does not start without it.
- `TRUST_PROXY`: how the client IP is found, used by the rate limiter. It counts the
  proxies in front of the **API** only; see "Client IP" below for visitors of the web app.
  - `false`: nothing sits in front; the connection address is the client.
  - `1`, `2`, ...: the number of proxies in front that add to `X-Forwarded-For`
    (nginx, a load balancer, Render, Railway). `true` means `1`. Count every hop:
    Cloudflare in front of Render is `2`. The client IP is read from the right of
    the header, because the left part is written by the client and can be faked.
  - `cloudflare`: use `CF-Connecting-IP`. Only when the server accepts traffic from
    Cloudflare alone.
  - Any other value stops the server at startup.

### Every variable

Names only. Never write a value in Git, a report or a chat. The server checks its list at the start (`REQUIRED_VARS` in
`apps/mylife-os-server/src/config/config.secureEnv.ts`) and stops with the names that are missing. In production it also
refuses a value that contains `CHANGE_ME`.

**`apps/mylife-os-server/.env`, all required:**

| Variables | For |
|---|---|
| `API_ORIGIN`, `CORS_ORIGIN`, `API_PREFIX`, `TRUST_PROXY` | See above. The first two must be `https://` in production |
| `DATABASE_URL` | **Secret.** PostgreSQL. Write `@` in the password as `%40` |
| `SESSION_SECRET` | **Secret.** Signs the links to private files. 32 characters or more |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | **Secret** (token). Limits, codes, protection against repeated requests |
| `EMAIL_ADDRESS`, `EMAIL_PASSWORD` | **Secret** (password). The account that sends the mails |
| `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET`, `CLOUDINARY_URL` | **Secret** (the last two). Files. Our code does not read `CLOUDINARY_URL`, but the package of Cloudinary can: all four must be of the same account |
| `EMAIL`, `PASSWORD` | **Secret.** Only for the demo accounts, never needed to run. Do not use a real password |
| `NODE_ENV`, `PORT` | Compose sets them |

**Required, but no code uses them** (Known Issue): `USER_SECRET`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRES_IN`, `SUPABASE_URL`,
`SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWKS_URL`, `UPLOADTHING_TOKEN`, `UPLOADTHING_SECRET`,
`UPLOADTHING_APP_ID`, `RESEND_API_KEY`. They only have to pass the check: `USER_SECRET` has 32 characters or more and differs
from `SESSION_SECRET`, `ACCESS_TOKEN_EXPIRES_IN` looks like `15m`, and the two Supabase addresses are URLs. Do not put a real
key there.

**Optional for the server:**

| Variable | When it is missing |
|---|---|
| `PUBLIC_REGISTRATION` | In production nobody can register; only an administrator adds people |
| `WEB_PROXY_SECRET` | Visitors of the web app share one limit: see "Client IP" |

**`packages/.env`, all required, nothing secret:** `PROJECT_NAME`, `VALIDATE_MAX_FILE_SIZE_STR`, `VALIDATE_MAX_FILE_SIZE_NUMBER`,
`MAX_FILE_SIZE`, `ALLOWED_IMAGE_FORMATS`, `ALLOWED_IMAGE_MIME_TYPES`, `ALLOWED_DOCUMENT_FORMATS`, `ALLOWED_DOCUMENT_MIME_TYPES`,
`ALLOWED_FILE_FORMATS`, `ALLOWED_FILE_MIME_TYPES`, `ALLOWED_FILE_TYPES`, `ALLOWED_FILE_SIGNATURES`, `CLOUDINARY_FOLDER`,
`CLOUDINARY_IMAGE_RESOURCE_TYPE`, `CLOUDINARY_DOCUMENT_RESOURCE_TYPE`. Values that work are in `.github/actions/setup/action.yml`.
The web app takes them in when it is **built**, so this file must exist before the build. **Never put a secret in it:** it is
copied into the build, and the values reach the browser.

**`apps/mylife-os-web/.env`, all optional:** `WEB_PROXY_SECRET` (**secret**), `WEB_TRUST_PROXY`, `WEB_CSP_REPORT_ONLY`. The
`NEXT_PUBLIC_*` values for Docker are in the root `.env`: section 2. `AUTH_SECRET` is not used.

**Root `.env`, all optional:** the `NEXT_PUBLIC_*` values, `BIND_ADDRESS`, `SERVER_PORT`, `WEB_PORT`.

A new required variable must be added to `REQUIRED_VARS`, to `config.testEnv.ts`, to `src/env.ts` of the browser tests and to
this list, and be set on the host **before** the new version is deployed. Otherwise the server does not start.

### Client IP

The browser calls `/api/v1/trpc` on the web server, which calls the API. Without the settings
below the API sees every visitor with the web server's IP, so they share one rate limit
and one visitor can block sign-in for all of them.

| Variable | File | Value |
|---|---|---|
| `WEB_PROXY_SECRET` | `apps/mylife-os-server/.env` and `apps/mylife-os-web/.env` | The same random value in both, at least 32 characters, not used for anything else. Create one with `openssl rand -hex 32`. |
| `WEB_TRUST_PROXY` | `apps/mylife-os-web/.env` | The proxies in front of the **web** server. Same values as `TRUST_PROXY`. |

| In front of the web app and the API | `WEB_TRUST_PROXY` | `TRUST_PROXY` |
|---|---|---|
| nginx or Caddy | `1` | `1` |
| Cloudflare, then nginx | `2` | `2` |
| Cloudflare only, or a Cloudflare Tunnel | `cloudflare` | `cloudflare` |

- Both are read at start, so a change needs a restart and not a rebuild.
- If one is missing or wrong, or `WEB_TRUST_PROXY` is `false`, the API uses the address it
  sees itself: visitors share a limit again, but nobody can choose their own IP.
- nginx must append the address it sees:
  `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`

**Nobody may reach the containers without passing the proxy.** A direct caller could write
`X-Forwarded-For` or `CF-Connecting-IP` themselves. Docker publishes ports 8001 and 3000 on
every address of the host, and that can bypass a host firewall such as ufw:

- Proxy on the same host: set `BIND_ADDRESS=127.0.0.1` in the root `.env`.
- Cloudflare: allow only Cloudflare's addresses in the provider's firewall, or use a Tunnel.

### Security headers of the web app

Every page has a Content-Security-Policy: the browser runs only our own scripts and loads
only from this site, the API and Cloudinary. A new outside service (a CDN, analytics, a
video player) must be added in `apps/mylife-os-web/lib/security-headers/content-security-policy.ts`.

If a page breaks after a deploy and the browser console says "Content Security Policy", set
`WEB_CSP_REPORT_ONLY=true` in `apps/mylife-os-web/.env` and restart: the browser then only
reports and blocks nothing. Remove it after the fix.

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
WebSockets to it, and the web container uses it for the `/api/v1/trpc` and `/media` rewrites and
server-side tRPC calls. `NEXT_PUBLIC_API_URL` is the same address and comes first
when both are set: leave it out. Without `NEXT_PUBLIC_SITE_URL` the sitemap and shared links lead to `localhost`. The build
then shows a warning that starts with `⚠ NEXT_PUBLIC_SITE_URL`, but does not stop. Docker hides most of the output of a build:
look with `docker compose --progress plain build web`. The default `http://localhost:8001` only works when the
browser and the API are on the same machine. Inside the web container,
`localhost` is the container itself, so server-side calls fail with that value.

The path of the API is `/api/v1`: `API_PREFIX` in `apps/mylife-os-server/.env`, and
`NEXT_PUBLIC_API_PREFIX` in the root `.env` for the web build. The server does not start
without `API_PREFIX`; `NEXT_PUBLIC_API_PREFIX` is `/api/v1` when left out. They must be the same, or
nobody can sign in. Deploy web and server together when the path changes; pages that
are already open must be loaded again.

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

The same from the repo root with Bun:

| Command | Does |
|---|---|
| `bun run docker:build` | Builds the images. Needed again after the code or a `NEXT_PUBLIC_*` value changes |
| `bun run docker:up` | Starts the containers. Does not rebuild images that exist |
| `bun run docker:logs` | Follows the logs of `server` and `web` |
| `bun run docker:migrate` | Applies the migrations to `DATABASE_URL` |
| `bun run docker:down` | Stops and removes the containers |
| `bun run docker:local:up` | Builds and starts on this computer, on `http://localhost:3000` |
| `bun run docker:local:down` | Stops what `docker:local:up` started |

On your own computer use `docker:local:up`, not `docker:up`: with `localhost` addresses the web
container cannot reach the API without `docker-compose.local.yml`. That file also lets the server
reach a PostgreSQL on this computer, so `localhost` in `DATABASE_URL` can stay. Only the server:
apply migrations to such a database with `bunx prisma migrate deploy` in `apps/mylife-os-server`,
not with `docker:migrate`.

### Migrations that add rules on values

A rule (CHECK) is refused when a saved row breaks it, and the migration stops. Back up the database,
then count such rows first. This only reads:

```bash
docker compose --profile tools run --rm --build migrate bun run db:check-rules
```

### Contact photos: make old ones private (once)

Contact photos are stored private and shown only to their owner, through `/media` on the
web app. Photos uploaded before that stay readable by their old link until this runs:

```bash
# Counts the photos that are still public, changes nothing
docker compose --profile tools run --rm --build migrate bun run media:private-contacts

# Makes them private in Cloudinary and in the database
docker compose --profile tools run --rm migrate bun run media:private-contacts --apply
```

Deploy the web app first, then the server, then run it. It can be run again at any time. Old
links can work a little longer, until Cloudinary's CDN has removed its copies.

Change the host ports with `SERVER_PORT` / `WEB_PORT` (e.g. `WEB_PORT=8080`), and the host
address they are published on with `BIND_ADDRESS` (default: every address).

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
- `server` must run all the time. It sends the codes for code sign-in and password reset after the answer, and has live
  connections and daily jobs. A serverless host can stop it after an answer, and slow emails would be lost.
- `server` handles SIGTERM with a graceful shutdown. `stop_grace_period` is 30s.
- The web image uses `next start` with production `node_modules`. Adding
  `output: "standalone"` to `next.config.js` would shrink it, but that change
  has not been approved, so it isn't made.
