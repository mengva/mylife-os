import os from 'node:os';
import { env, fileConfig, isProd, isPublicRegistrationOpen } from '../config/config.env';
import { getAllowedOrigins } from '../config/config.origins';
import pkg from '../../package.json';
import { API_PREFIX, TRPC_PATH } from './api.constants';

const useColor = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;

const ansi = {
    reset: useColor ? '\x1b[0m' : '',
    bold: useColor ? '\x1b[1m' : '',
    dim: useColor ? '\x1b[2m' : '',
    green: useColor ? '\x1b[32m' : '',
    cyan: useColor ? '\x1b[36m' : '',
    red: useColor ? '\x1b[31m' : '',
};

/**
 * Formats the current local time as HH:mm:ss for startup and lifecycle logs.
 */
export function formatLogTime(date: Date = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/**
 * Prints a timestamped INFO log line.
 */
export function logInfo(message: string): void {
    const ts = `${ansi.dim}[${formatLogTime()}]${ansi.reset}`;
    const level = `${ansi.green}INFO:${ansi.reset}`;
    console.log(`${ts} ${level} ${message}`);
}

/**
 * Prints a timestamped ERROR log line.
 */
export function logError(message: string, error?: unknown): void {
    const ts = `${ansi.dim}[${formatLogTime()}]${ansi.reset}`;
    const level = `${ansi.red}ERROR:${ansi.reset}`;
    if (error !== undefined) {
        console.error(`${ts} ${level} ${message}`, error);
    } else {
        console.error(`${ts} ${level} ${message}`);
    }
}

/**
 * Returns the first non-internal IPv4 address on the host, if available.
 */
function getLanIp(): string | null {
    const interfaces = os.networkInterfaces();
    for (const entries of Object.values(interfaces)) {
        if (!entries) continue;
        for (const entry of entries) {
            if (entry.family === 'IPv4' && !entry.internal) {
                return entry.address;
            }
        }
    }
    return null;
}

const MASK = '••••';

/**
 * Masks the password in a PostgreSQL connection string before printing to logs.
 * With `hideHost` (production) the host and port are masked too.
 */
export function maskDatabaseUrl(rawUrl: string, hideHost: boolean = isProd): string {
    if (!rawUrl) return 'not set';
    try {
        const parsed = new URL(rawUrl);
        if (parsed.password) {
            parsed.password = MASK;
        }
        if (hideHost) {
            // Options are left out: "?host=" can name the host as well.
            const user = parsed.username ? `${parsed.username}${parsed.password ? `:${MASK}` : ''}@` : '';
            return `${parsed.protocol}//${user}${MASK}${parsed.pathname}`;
        }
        return decodeURIComponent(parsed.toString());
    } catch {
        // Not a readable URL: in production print none of it.
        return hideHost ? 'configured' : rawUrl.replace(/:([^:@/]+)@/, `:${MASK}@`);
    }
}

function getStorageSummary(): string {
    const cfg = fileConfig;
    if (env('CLOUDINARY_NAME') || env('CLOUDINARY_URL')) {
        return cfg.cloudinaryFolder
            ? `cloudinary (${cfg.cloudinaryFolder})`
            : 'cloudinary (configured)';
    }
    return 'unconfigured';
}

/** The sending address is shown in development only. */
export function getMailSummary(hideAddress: boolean = isProd): string {
    const address = env('EMAIL_ADDRESS') || env('EMAIL');
    const password = env('EMAIL_PASSWORD');
    if (address && password) {
        return hideAddress ? 'smtp (configured)' : `smtp (${address})`;
    }
    return 'disabled';
}

export interface StartupBannerOptions {
    port: number;
    startTimeMs: number;
}

/**
 * Prints the formatted server startup banner, endpoints, and masked environment summary.
 */
export function printStartupBanner({ port, startTimeMs }: StartupBannerOptions): void {
    const elapsedMs = Math.max(1, Math.round(performance.now() - startTimeMs));
    const version = (pkg as { version?: string }).version ?? '1.0.0';
    const lanIp = getLanIp();
    const localBase = `http://localhost:${port}`;

    console.log('');
    console.log(
        `  ${ansi.green}●${ansi.reset} ${ansi.bold}MYLIFE-OS API${ansi.reset} ${ansi.dim}v${version}${ansi.reset}  ${ansi.dim}ready in ${ansi.reset}${ansi.bold}${elapsedMs} ms${ansi.reset}`
    );
    console.log('');

    const endpoints: Array<[string, string]> = [
        ['Local', `${localBase}/`],
        ...(lanIp ? [['Network', `http://${lanIp}:${port}/`] as [string, string]] : []),
        ['tRPC', `${localBase}${TRPC_PATH}`],
        ['REST', `${localBase}${API_PREFIX}`],
        ['Health', `${localBase}/health`],
    ];

    for (const [label, url] of endpoints) {
        console.log(
            `  ${ansi.green}➜${ansi.reset}  ${ansi.bold}${label.padEnd(8)}${ansi.reset} ${ansi.cyan}${url}${ansi.reset}`
        );
    }

    console.log('');

    const nodeEnv = env('NODE_ENV') || 'development';
    const origins = getAllowedOrigins();
    const configRows: Array<[string, string]> = [
        ['NODE_ENV', nodeEnv],
        ['PORT', String(port)],
        ['PUBLIC_REGISTRATION', String(isPublicRegistrationOpen())],
        ['DATABASE_URL', maskDatabaseUrl(env('DATABASE_URL'))],
        ['REDIS', env('UPSTASH_REDIS_REST_URL') ? 'upstash (connected)' : 'unconfigured'],
        ['STORAGE', getStorageSummary()],
        ['MAIL', getMailSummary()],
    ];

    const keyWidth = 21;
    for (const [key, value] of configRows) {
        console.log(`  ${ansi.dim}${key.padEnd(keyWidth)}${ansi.reset}${value}`);
    }

    if (origins.length === 0) {
        console.log(`  ${ansi.dim}${'ALLOWED_ORIGINS'.padEnd(keyWidth)}${ansi.reset}(none)`);
    } else {
        origins.forEach((origin, index) => {
            const prefix = index === 0 ? 'ALLOWED_ORIGINS'.padEnd(keyWidth) : ' '.repeat(keyWidth);
            console.log(`  ${ansi.dim}${prefix}${ansi.reset}${origin}`);
        });
    }

    console.log('');
}
