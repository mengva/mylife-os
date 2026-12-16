import { Hono } from 'hono';
import { trpcServer } from '@hono/trpc-server';
import { logger } from 'hono/logger';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import type { Context as HonoContext } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { createNodeWebSocket } from '@hono/node-ws';
import { appRouter } from './trpc/trpc.router';
import { type AppEnv, createdTRPCContext, requestContextMiddleware } from './trpc/trpc.context';
import { RateLimiterMiddleware } from '@/server/middleware/middleware.rateLimiter';
import { env } from '../config/config.env';
import { SecurityHeaders } from '@/server/config/config.secureHeader';
import { getAllowedOrigins } from '@/server/config/config.origins';
import { DeviceCryptoHelper } from '@/server/utils/util.deviceCrypto';
import { consumeWsTicket, type WsIdentity } from '@/server/utils/util.wsTicket';
import { createDemoSuperAdmin } from '@/server/script/user';
import { createRestRouter } from './rest/rest.router';

const app = new Hono<AppEnv>();

export const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });

const isProd = env('NODE_ENV') === 'production';
const isDev = env('NODE_ENV') === 'development';

const TRPC_MAX_BODY_BYTES = 1 * 1024 * 1024; // 1MB
const REST_MAX_BODY_BYTES = 1 * 1024 * 1024; // 1MB (REST API, same reason as tRPC)
const GLOBAL_MAX_BODY_BYTES = 50 * 1024 * 1024; // 50MB (routes outside /trpc and /api only)
const WS_MAX_MESSAGE_CHARS = 64 * 1024;

// 1. Logging
app.use('/*', logger());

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
// are rejected before any body is read.
app.use('/*', async (c, next) => {
    await RateLimiterMiddleware.rateLimitAuthAndApi(c);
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

    console.error('Global Error:', err);

    const rawStatus = Number((err as any).statusCode ?? (err as any).status);
    const status = (
        Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599
            ? rawStatus
            : 500
    ) as ContentfulStatusCode;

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

// 7. Health check
app.get('/health', (c) => {
    return c.json({
        success: true,
        message: 'OK',
        timestamp: new Date().toISOString(),
    });
});

// Dev-only helper.
// POST instead of GET: a GET that creates a super admin can be triggered by any web page
// the developer visits (an <img src="http://localhost:8001/generate-user"> is enough, and
// CORS does not stop simple GET requests). Better still: run this as a CLI script
// (e.g. `bun run src/script/create-demo-admin.ts`) and delete the route.
if (isDev) {
    app.post('/generate-user', async (c) => {
        await createDemoSuperAdmin();
        return c.json({ message: 'Demo super admin created' });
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

        return {
            onOpen(_evt, ws) {
                console.log(`Client connected: ${identity.userId}`);
                ws.send(JSON.stringify({ event: 'connected' }));
            },
            onMessage(evt, ws) {
                // Text frames only, with a size cap.
                if (typeof evt.data !== 'string') {
                    ws.close(1003, 'Text frames only');
                    return;
                }
                if (evt.data.length > WS_MAX_MESSAGE_CHARS) {
                    ws.close(1009, 'Message too big');
                    return;
                }

                let message: { type?: string } | null = null;
                try {
                    message = JSON.parse(evt.data);
                } catch {
                    ws.send(JSON.stringify({ event: 'error', message: 'Invalid JSON' }));
                    return;
                }

                // Add your real events here. Client messages are untrusted input.
                if (message?.type === 'ping') {
                    ws.send(JSON.stringify({ event: 'pong' }));
                }
            },
            onClose() {
                console.log(`Client disconnected: ${identity.userId}`);
            },
            onError(evt) {
                console.error('WS Error:', evt);
            },
        };
    })
);

export default app;