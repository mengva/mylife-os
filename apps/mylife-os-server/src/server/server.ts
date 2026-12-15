import type { Server } from 'node:http';
import { serve } from '@hono/node-server';
// config.env must be imported first: it loads dotenv before anything else reads process.env.
import { env } from '../config/config.env';
import { connectPostgreSqlDB, prisma } from '../config/config.db';
import { SecureEnv } from '../config/config.secureEnv';

const PORT = Number(env('PORT')) || 8001;

async function startServer() {
  // NEW: SecureEnv.validate() existed but was never called. It lists every missing variable
  // at once and rejects weak secrets, so misconfiguration fails here, loudly, at startup.
  SecureEnv.validate();

  // Imported after validation so a missing variable produces the full report above
  // instead of a single "Environment variable X is not set" thrown during module load.
  const { default: app, injectWebSocket } = await import('./trpc/trpc.app');

  await connectPostgreSqlDB();

  const server = serve(
    {
      fetch: app.fetch,
      port: PORT,
    },
    (info) => {
      console.log(`🚀 Server running at http://localhost:${info.port}`);
    }
  );

  injectWebSocket(server);

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`🔥 Port ${PORT} is already in use.`);
    } else {
      console.error('🔥 Server failed to start:', err);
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

    // Last resort. Open WebSocket connections are not tracked by the HTTP server,
    // so this is what ends them.
    setTimeout(() => {
      console.error('Forced shutdown after timeout.');
      process.exit(1);
    }, 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));   // Ctrl + C
  process.on('SIGTERM', () => shutdown('SIGTERM')); // Docker / PM2 stop

  // NEW: without these, a stray rejected promise is silent (or kills the process with no log).
  process.on('unhandledRejection', (reason) => {
    console.error('🔥 Unhandled promise rejection:', reason);
  });

  process.on('uncaughtException', (error) => {
    console.error('🔥 Uncaught exception:', error);
    // State is undefined after an uncaught exception: finish shutting down and exit with an error code.
    shutdown('uncaughtException', 1);
  });
}

startServer().catch((error) => {
  console.error('🔥 Failed to start server:', error);
  process.exit(1);
});