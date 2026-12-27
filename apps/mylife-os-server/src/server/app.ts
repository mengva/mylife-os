import { Hono } from 'hono';
import { trpcServer } from '@hono/trpc-server';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import type { Context as HonoContext } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { createNodeWebSocket } from '@hono/node-ws';
import { TRPCError, getTRPCErrorShape, transformTRPCResponse } from '@trpc/server';
import { appRouter } from './trpc/trpc.router';
import { type AppEnv, createdTRPCContext, getLocale, requestContextMiddleware } from './trpc/trpc.context';
import { RateLimiterMiddleware, decodePath } from '@/server/middleware/middleware.http.rateLimit';
import { SecurityHeaders } from '@/server/config/config.secureHeader';
import { getAllowedOrigins } from '@/server/config/config.origins';
import { DeviceCryptoHelper } from '@/server/utils/util.deviceCrypto';
import { TRPC_MAX_BATCH_SIZE } from '@workspace/shared/schema/common';
import { consumeWsTicket, type WsIdentity } from '@/server/utils/util.wsTicket';
import { WS_CLOSE, MAX_SOCKETS_PER_USER, countUserSockets, isUserOnline, registerSocket, unregisterSocket } from '@/server/utils/util.wsRegistry';
import { shareResult } from '@/server/utils/util.sharedResult';
import { broadcastPresence, handleChatSocketMessage } from '@/server/modules/chat/conversations/conversations.realtime';
import { prisma } from '@/server/config/config.db';
import { redis } from '@/server/lib/redis';
import { createDemoAccounts } from '@/server/script/user';
import { createRestRouter } from './rest/rest.router';
import mediaRouter from '@/server/modules/media/rest/media.router';
import { isDev, isProd } from '../config/config.env';
import { requestLogger } from './server.requestLogger';

const app = new Hono<AppEnv>();

export const { injectWebSocket, upgradeWebSocket, wss } = createNodeWebSocket({ app });

/**
 * Set by server.ts when a graceful shutdown starts: /health and /ready then answer 503
 * so the load balancer stops sending new traffic here.
 */
export const appLifecycle = { shuttingDown: false };

const TRPC_MAX_BODY_BYTES = 1 * 1024 * 1024; // 1MB
const REST_MAX_BODY_BYTES = 1 * 1024 * 1024; // 1MB (REST API, same reason as tRPC)
const GLOBAL_MAX_BODY_BYTES = 50 * 1024 * 1024; // 50MB (routes outside /trpc and /api only)
const WS_MAX_MESSAGE_CHARS = 64 * 1024;
const WS_MAX_PAYLOAD_BYTES = 256 * 1024; // hard cap enforced by `ws` before a frame is buffered
const WS_MAX_MESSAGES_PER_SECOND = 20;
const READY_CHECK_TIMEOUT_MS = 2_000;
const READY_RESULT_TTL_MS = 2_000;

// `ws` defaults to a 100MB maxPayload. The option is read on every upgrade, so setting it
// here (before any connection) applies to all sockets. The char check in onMessage stays
// as the application-level limit.
wss.options.maxPayload = WS_MAX_PAYLOAD_BYTES;

/**
 * A 429 for /trpc in tRPC's own error format (serialized with the router's transformer,
 * one entry per procedure for a batch), so the tRPC client shows the message instead of
 * failing to parse a plain JSON body.
 */
const trpcTooManyRequests = (c: HonoContext, message: string) => {
    const config = appRouter._def._config;
    const procedurePaths = decodePath(c.req.path).slice('/trpc/'.length).split(',');
    const error = new TRPCError({ code: 'TOO_MANY_REQUESTS', message });
    const type = c.req.method === 'GET' ? 'query' : 'mutation';

    const items = procedurePaths.map((path) => ({
        error: getTRPCErrorShape({ config, error, type, path, input: undefined, ctx: undefined }),
    }));

    const body = transformTRPCResponse(config, c.req.query('batch') ? items : items[0]!);
    return c.json(body as object, 429);
};

// 1. Logging
app.use('/*', requestLogger());

// 2. Security headers + CORS (must be early)
SecurityHeaders.setupSecurityHeaders(app);
SecurityHeaders.setupCORS(app);

// 3. Force HTTPS in production.
// Keeps the query string (tRPC GET queries carry their input there) and uses 308
// so POST requests keep their method and body. /health is excluded so platform
// health checks that use plain http do not get redirected.
app.use('/*', async (c, next) => {
    if (
        isProd &&
        c.req.path !== '/health' &&
        c.req.header('x-forwarded-proto') === 'http'
    ) {
        const url = new URL(c.req.url);
        url.protocol = 'https:';
        return c.redirect(url.toString(), 308);
    }
    await next();
});

// 4. Rate limiting (ALL methods). Runs before body limits so abusive clients
// are rejected before any body is read. /health, /ready and OPTIONS are exempt.
app.use('/*', async (c, next) => {
    const result = await RateLimiterMiddleware.check(c, getLocale(c));

    if (result.limited) {
        c.header('Retry-After', String(result.retryAfterSeconds));
        return c.req.path.startsWith('/trpc/')
            ? trpcTooManyRequests(c, result.message)
            : c.json({ success: false, message: result.message }, 429);
    }

    await next();
});

// 5. Body limits.
// /trpc and /api are capped at 1MB. Both read and hash the whole body of every request
// (for the device signature) BEFORE authentication, so a 50MB limit there would let an
// anonymous client make the server buffer and hash 50MB per request.
// Stacked limits cannot loosen each other: the strictest one wins. If you add upload
// routes later, mount them outside /trpc and /api (e.g. /upload/*) so only the global
// 50MB limit applies.
app.use('/trpc/*', bodyLimit({
    maxSize: TRPC_MAX_BODY_BYTES,
    onError: (c) => c.json({
        success: false,
        message: 'Request body is too large',
    }, 413),
}));

app.use('/api/*', bodyLimit({
    maxSize: REST_MAX_BODY_BYTES,
    onError: (c) => c.json({
        success: false,
        message: 'Request body is too large',
    }, 413),
}));

app.use('/*', bodyLimit({
    maxSize: GLOBAL_MAX_BODY_BYTES,
    onError: (c) => c.json({
        success: false,
        message: 'File or request body is too large (maximum 50MB)',
    }, 413),
}));

// Populates c.get('ip' | 'userAgent' | 'deviceFingerprint' | 'locale' | 'userInfo')
// for REST handlers and auth middleware. tRPC builds its own context in createdTRPCContext.
app.use('*', requestContextMiddleware);

// 6. tRPC
app.use(
    '/trpc/*',
    trpcServer({
        router: appRouter,
        maxBatchSize: TRPC_MAX_BATCH_SIZE,
        createContext: async (_opts, c) => {
            return createdTRPCContext(c as HonoContext);
        },
        onError: ({ error, path, type }) => {
            // Log server faults only; UNAUTHORIZED / BAD_REQUEST etc. are normal traffic.
            if (error.code === 'INTERNAL_SERVER_ERROR') {
                console.error(`tRPC ${type} ${path ?? '<no-path>'} failed:`, error);
            }
        },
    })
);

// 404 handler
app.notFound((c) => {
    return c.json(
        {
            success: false,
            message: `Route ${c.req.path} not found`,
        },
        404
    );
});

// Global error handler (also used by the REST sub-router).
// In production, 5xx errors do not leak err.message (Prisma / driver errors can contain
// table names, queries or hosts). HTTPException is honoured, and the status is validated
// so a bad err.status cannot produce an invalid response.
app.onError((err, c) => {
    if (err instanceof HTTPException) {
        return c.json(
            { success: false, message: err.message },
            err.status as ContentfulStatusCode
        );
    }

    const rawStatus = Number((err as any).statusCode ?? (err as any).status);
    const status = (
        Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599
            ? rawStatus
            : 500
    ) as ContentfulStatusCode;

    // Only server faults are logged; 4xx (validation, 401, 429, ...) is normal traffic.
    if (status >= 500) {
        console.error('Global Error:', err);
    }

    const message =
        status >= 500 && isProd
            ? 'Internal Server Error'
            : err.message || 'Internal Server Error';

    return c.json(
        {
            success: false,
            message,
            ...(isDev && { stack: err.stack }),
        },
        status
    );
});

// 6.5 REST routes.
// Shares the global middleware above (logger, security headers, CORS, rate limit, body
// limits, onError). Per-request context comes from requestContextMiddleware; auth comes
// from the REST procedures (guestProcedure / protectedProcedure).
app.route('/api', createRestRouter());
app.route('/media', mediaRouter);

// 7. Health check (liveness): is the process up and accepting traffic.
app.get('/health', (c) => {
    if (appLifecycle.shuttingDown) {
        return c.json({ success: false, message: 'Shutting down' }, 503);
    }

    return c.json({
        success: true,
        message: 'OK',
        timestamp: new Date().toISOString(),
    });
});

// 7.1 Readiness: can this instance serve requests (database and Redis reachable).
const checkDependency = async (probe: () => Promise<unknown>): Promise<boolean> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        await Promise.race([
            probe(),
            new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error('timeout')), READY_CHECK_TIMEOUT_MS);
            }),
        ]);
        return true;
    } catch {
        return false;
    } finally {
        clearTimeout(timer);
    }
};

// Anyone can call /ready and it has no rate limit (that could stop the platform's own checks),
// so many calls share one round trip to the database and Redis.
const checkDependencies = shareResult(
    () => Promise.all([
        checkDependency(() => prisma.$queryRaw`SELECT 1`),
        checkDependency(() => redis.ping()),
    ]),
    READY_RESULT_TTL_MS
);

app.get('/ready', async (c) => {
    if (appLifecycle.shuttingDown) {
        return c.json({ success: false, message: 'Shutting down' }, 503);
    }

    const [database, cache] = await checkDependencies();
    const ready = database && cache;

    return c.json(
        {
            success: ready,
            message: ready ? 'Ready' : 'Not ready',
            checks: { database, redis: cache },
            timestamp: new Date().toISOString(),
        },
        ready ? 200 : 503
    );
});

// Dev-only helper.
// POST instead of GET: a GET that creates a super admin can be triggered by any web page
// the developer visits (an <img src="http://localhost:8001/generate-user"> is enough, and
// CORS does not stop simple GET requests). Better still: run this as a CLI script
// (e.g. `bun run src/script/create-demo-admin.ts`) and delete the route.
if (isDev) {
    app.post('/generate-user', async (c) => {
        const { superAdmin, admin, user } = await createDemoAccounts();
        return c.json({
            message: 'Demo accounts ready (SUPER_ADMIN, ADMIN, USER)',
            accounts: [superAdmin, admin, user].map((account) =>
                account ? { email: account.email, role: account.role } : null
            ),
        });
    });
}

// 8. WebSocket (authenticated)
// The route does not trust ?userId=... from the URL (spoofable). CORS does not apply to
// WebSockets, so we (a) check the Origin ourselves and (b) require a one-time ticket that
// a logged-in client gets from a protected tRPC procedure.
const wsIdentities = new WeakMap<Request, WsIdentity>();

app.get(
    '/ws',
    async (c, next) => {
        const origin = c.req.header('origin');
        if (!DeviceCryptoHelper.isAllowedOrigin(origin, getAllowedOrigins())) {
            return c.json({ success: false, message: 'Origin not allowed' }, 403);
        }

        const identity = await consumeWsTicket(c.req.query('ticket') ?? '');
        if (!identity) {
            return c.json({ success: false, message: 'Invalid or expired ticket' }, 401);
        }

        if (countUserSockets(identity.userId) >= MAX_SOCKETS_PER_USER) {
            return c.json({ success: false, message: 'Too many WebSocket connections' }, 429);
        }

        wsIdentities.set(c.req.raw, identity);
        await next();
    },
    upgradeWebSocket((c) => {
        const identity = wsIdentities.get(c.req.raw);

        if (!identity) {
            return {
                onOpen(_evt, ws) {
                    ws.close(1008, 'Unauthorized');
                },
            };
        }

        // Per-connection message rate (fixed one-second window).
        let windowStartedAt = Date.now();
        let messagesInWindow = 0;

        return {
            onOpen(_evt, ws) {
                const cameOnline = !isUserOnline(identity.userId);
                registerSocket(ws, identity);
                if (cameOnline) {
                    broadcastPresence(identity.userId, true).catch((error) => console.error('[chat] presence', error));
                }
                console.log(`Client connected: ${identity.userId}`);
                ws.send(JSON.stringify({ event: 'connected' }));
            },
            onMessage(evt, ws) {
                const now = Date.now();
                if (now - windowStartedAt >= 1_000) {
                    windowStartedAt = now;
                    messagesInWindow = 0;
                }
                if (++messagesInWindow > WS_MAX_MESSAGES_PER_SECOND) {
                    ws.close(WS_CLOSE.POLICY_VIOLATION, 'Too many messages');
                    return;
                }

                // Text frames only, with a size cap.
                if (typeof evt.data !== 'string') {
                    ws.close(1003, 'Text frames only');
                    return;
                }
                if (evt.data.length > WS_MAX_MESSAGE_CHARS) {
                    ws.close(1009, 'Message too big');
                    return;
                }

                let message: { type?: string; data?: unknown } | null;
                try {
                    message = JSON.parse(evt.data);
                } catch {
                    ws.send(JSON.stringify({ event: 'error', message: 'Invalid JSON' }));
                    return;
                }

                // Add your real events here. Client messages are untrusted input.
                if (message?.type === 'ping') {
                    ws.send(JSON.stringify({ event: 'pong' }));
                    return;
                }

                if (message && typeof message === 'object') {
                    handleChatSocketMessage(identity, message).catch((error) => console.error('[chat] socket message', error));
                }
            },
            onClose(_evt, ws) {
                unregisterSocket(ws);
                broadcastPresence(identity.userId, false).catch((error) => console.error('[chat] presence', error));
                console.log(`Client disconnected: ${identity.userId}`);
            },
            onError(evt) {
                console.error('WS Error:', evt);
            },
        };
    })
);

export default app;
