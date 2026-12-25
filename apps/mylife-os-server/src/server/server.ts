import type { Server } from 'node:http';
import { serve } from '@hono/node-server';
// config.env must be imported first: it loads dotenv before anything else reads process.env.
import { env } from '../config/config.env';
import { SecureEnv } from '../config/config.secureEnv';
import { logError, logInfo, printStartupBanner } from './server.banner';

const PORT = Number(env('PORT')) || 8001;

async function startServer() {
  const startTimeMs = performance.now();

  // NEW: SecureEnv.validate() existed but was never called. It lists every missing variable
  // at once and rejects weak secrets, so misconfiguration fails here, loudly, at startup.
  SecureEnv.validate();

  // Imported after validation so a missing variable produces the full report above
  // instead of a single "Environment variable X is not set" thrown during module load.
  // config.db reads DATABASE_URL at module load, so it must be imported here too.
  const { connectPostgreSqlDB, prisma } = await import('../config/config.db');
  const { redis } = await import('../lib/redis');
  const { default: app, injectWebSocket, appLifecycle } = await import('./app');
  const { closeAllSockets } = await import('../utils/util.wsRegistry');
  const { TrashServices } = await import('../modules/settings/trash/trash.services');
  const { MediaServices } = await import('../modules/media/media.services');

  await connectPostgreSqlDB();

  // Redis holds OTP challenges, WebSocket tickets and the auth rate limit: without it
  // sign-in cannot work, so fail at startup instead of on the first login.
  try {
    await redis.ping();
    logInfo('Redis connected');
  } catch (error) {
    logError('Redis connection failed:', error);
    await prisma.$disconnect().catch(() => { });
    process.exit(1);
  }

  const server = serve(
    {
      fetch: app.fetch,
      port: PORT,
    },
    (info) => {
      printStartupBanner({ port: info.port, startTimeMs });
      logInfo('WebSocket server mounted');
      logInfo('Daily purge jobs started (trash, media)');
    }
  );

  injectWebSocket(server);

  // Removes trash items older than TRASH_RETENTION_DAYS once a day (and a minute after start).
  const stopTrashPurge = TrashServices.startDailyPurge();
  // Removes unconfirmed uploads (after a day) and released files (after 30 days) from storage.
  const stopMediaPurge = MediaServices.startDailyPurge();

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use.`);
    } else {
      console.error('Server failed to start:', err);
    }
    process.exit(1);
  });

  // Graceful shutdown. Container platforms (Docker, Render, Railway, k8s) send SIGTERM on redeploy.
  let shuttingDown = false;

  const shutdown = (signal: string, exitCode = 0) => {
    // A second Ctrl+C or a late signal must not start a second shutdown.
    if (shuttingDown) return;
    shuttingDown = true;

    console.log(`\n${signal} received. Shutting down gracefully...`);

    // /health and /ready answer 503 from now on, so the load balancer stops routing here.
    appLifecycle.shuttingDown = true;
    stopTrashPurge();
    stopMediaPurge();

    // The HTTP server does not track upgraded sockets: close them with 1001 (Going Away)
    // so clients reconnect to another instance instead of waiting for the forced exit.
    const closedSockets = closeAllSockets();
    if (closedSockets > 0) {
      console.log(`Closed ${closedSockets} WebSocket connection(s).`);
    }

    const httpServer = server as unknown as Server;

    httpServer.close(async () => {
      console.log('HTTP server closed.');
      try {
        await prisma.$disconnect();
        console.log('Prisma disconnected.');
      } catch (error) {
        console.error('Prisma disconnect failed:', error);
      }
      process.exit(exitCode);
    });

    // server.close() waits for keep-alive connections, which can hang until the forced exit.
    // Drop the idle ones now, and everything still open after 5 seconds.
    httpServer.closeIdleConnections?.();
    setTimeout(() => httpServer.closeAllConnections?.(), 5_000).unref();

    // Last resort, if a connection or the Prisma disconnect hangs.
    setTimeout(() => {
      console.error('Forced shutdown after timeout.');
      process.exit(1);
    }, 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));   // Ctrl + C
  process.on('SIGTERM', () => shutdown('SIGTERM')); // Docker / PM2 stop

  // A rejected promise nobody handled means some operation failed halfway; state is
  // unknown, as after an uncaught exception. Log it, shut down cleanly and exit with 1 so
  // the platform restarts a fresh process (Node's own default is to crash immediately).
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason);
    shutdown('unhandledRejection', 1);
  });

  process.on('uncaughtException', (error) => {
    console.error('Uncaught exception:', error);
    // State is undefined after an uncaught exception: finish shutting down and exit with an error code.
    shutdown('uncaughtException', 1);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});