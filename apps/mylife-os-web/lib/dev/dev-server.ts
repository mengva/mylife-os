import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import os from 'node:os';
import { resolve } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { config as loadEnv } from 'dotenv';
import { resolveApiBaseUrl, resolveTrpcPath } from '../api-url/api-url.js';
import pkg from '../../package.json';

const useColor = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;

const ansi = {
    reset: useColor ? '\x1b[0m' : '',
    bold: useColor ? '\x1b[1m' : '',
    dim: useColor ? '\x1b[2m' : '',
    green: useColor ? '\x1b[32m' : '',
    cyan: useColor ? '\x1b[36m' : '',
    red: useColor ? '\x1b[31m' : '',
};

function formatLogTime(date: Date = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function logInfo(message: string): void {
    const ts = `${ansi.dim}[${formatLogTime()}]${ansi.reset}`;
    const level = `${ansi.green}INFO:${ansi.reset}`;
    console.log(`${ts} ${level} ${message}`);
}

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

// Next.js load order: the first file that sets a value wins, and the shell wins over every file.
const ENV_FILES = ['.env.development.local', '.env.local', '.env.development', '.env'];
const SHARED_ENV_FILE = '../../packages/.env';

/**
 * The settings Next.js will use, for the banner only. They are not written to process.env and not
 * passed to Next.js: it reads the files itself, so editing one while the server runs still works.
 * (The dev script starts Bun with --no-env-file for the same reason.)
 */
function readBannerEnv(): Record<string, string | undefined> {
    const values = Object.fromEntries(
        Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined)
    );
    for (const file of [...ENV_FILES, SHARED_ENV_FILE]) {
        const path = resolve(process.cwd(), file);
        if (!existsSync(path)) continue;
        loadEnv({ path, processEnv: values, quiet: true });
        logInfo(`Found env file ${file}`);
    }
    return values;
}

function parsePortAndHost(args: string[]): { port: number; host: string | null } {
    let port = Number(process.env.PORT) || 3000;
    let host: string | null = null;

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if ((arg === '-p' || arg === '--port') && args[i + 1]) {
            const parsed = Number(args[i + 1]);
            if (!Number.isNaN(parsed) && parsed > 0) port = parsed;
            i++;
        } else if (arg?.startsWith('--port=')) {
            const parsed = Number(arg.slice('--port='.length));
            if (!Number.isNaN(parsed) && parsed > 0) port = parsed;
        } else if ((arg === '-H' || arg === '--hostname') && args[i + 1]) {
            host = args[i + 1] ?? null;
            i++;
        } else if (arg?.startsWith('--hostname=')) {
            host = arg.slice('--hostname='.length) || null;
        }
    }

    return { port, host };
}

function printWebBanner(options: {
    port: number;
    host: string | null;
    startTimeMs: number;
    localUrl?: string;
    networkUrl?: string;
    settings: Record<string, string | undefined>;
}): void {
    const { settings } = options;
    const elapsedMs = Math.max(1, Math.round(performance.now() - options.startTimeMs));
    const version = (pkg as { version?: string }).version ?? '0.0.1';
    const nextVersion =
        (pkg as { dependencies?: Record<string, string> }).dependencies?.next ?? '16';
    const lanIp = options.host && options.host !== '0.0.0.0' ? options.host : getLanIp();
    const localUrl = options.localUrl ?? `http://localhost:${options.port}/`;
    const networkUrl =
        options.networkUrl ?? (lanIp ? `http://${lanIp}:${options.port}/` : null);
    const apiBaseUrl = resolveApiBaseUrl(
        settings.NEXT_PUBLIC_API_URL,
        settings.NEXT_PUBLIC_API_BASE_URL,
    ).replace(/\/$/, '');
    const trpcPath = resolveTrpcPath(settings.NEXT_PUBLIC_API_PREFIX);

    console.log('');
    console.log(
        `  ${ansi.green}●${ansi.reset} ${ansi.bold}MYLIFE-OS WEB${ansi.reset} ${ansi.dim}v${version}${ansi.reset}  ${ansi.dim}ready in ${ansi.reset}${ansi.bold}${elapsedMs} ms${ansi.reset}`
    );
    console.log('');

    const endpoints: Array<[string, string]> = [
        ['Local', localUrl],
        ...(networkUrl ? [['Network', networkUrl] as [string, string]] : []),
        ['tRPC Proxy', `${trpcPath} -> ${apiBaseUrl}${trpcPath}`],
    ];

    for (const [label, url] of endpoints) {
        console.log(
            `  ${ansi.green}➜${ansi.reset}  ${ansi.bold}${label.padEnd(11)}${ansi.reset} ${ansi.cyan}${url}${ansi.reset}`
        );
    }

    console.log('');

    const configRows: Array<[string, string]> = [
        ['NODE_ENV', settings.NODE_ENV || 'development'],
        ['PORT', String(options.port)],
        ['NEXT_FRAMEWORK', `${nextVersion} (Turbopack)`],
        ['PROJECT_NAME', settings.PROJECT_NAME || 'MyLife OS'],
        ['NEXT_PUBLIC_API_URL', apiBaseUrl],
        ['STORAGE_FOLDER', settings.CLOUDINARY_FOLDER || 'unconfigured'],
        ['LOCALES', 'lo, en, th, zh'],
    ];

    const keyWidth = 21;
    for (const [key, value] of configRows) {
        console.log(`  ${ansi.dim}${key.padEnd(keyWidth)}${ansi.reset}${value}`);
    }

    console.log('');
}

function isNextStartupLine(plainLine: string): boolean {
    const trimmed = plainLine.trim();
    if (!trimmed) return true;
    return (
        trimmed.startsWith('▲ Next.js') ||
        trimmed.startsWith('- Local:') ||
        trimmed.startsWith('- Network:') ||
        trimmed.startsWith('- Environments:') ||
        trimmed.startsWith('- Experiments') ||
        trimmed.startsWith('✓ Starting') ||
        trimmed.startsWith('Starting...') ||
        trimmed.includes('Ready in ')
    );
}

function main(): void {
    const startTimeMs = performance.now();
    const rawArgs = process.argv.slice(2);
    const forwardArgs = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs;

    const settings = readBannerEnv();
    const { port: initialPort, host } = parsePortAndHost(forwardArgs);
    let detectedPort = initialPort;
    let detectedLocalUrl: string | undefined;
    let detectedNetworkUrl: string | undefined;
    let ready = false;

    const child = spawn('bunx', ['next', 'dev', ...forwardArgs], {
        stdio: ['inherit', 'pipe', 'pipe'],
        env: {
            ...process.env,
            ...(useColor ? { FORCE_COLOR: '1' } : {}),
        },
    });

    let stdoutBuffer = '';
    child.stdout.on('data', (chunk: Buffer) => {
        const text = chunk.toString('utf8');
        if (ready) {
            process.stdout.write(text);
            return;
        }

        stdoutBuffer += text;
        const lines = stdoutBuffer.split(/\r?\n/);
        stdoutBuffer = lines.pop() ?? '';

        for (const line of lines) {
            const plain = stripVTControlCharacters(line).trim();

            if (plain.startsWith('- Local:')) {
                const url = plain.replace('- Local:', '').trim();
                detectedLocalUrl = url.endsWith('/') ? url : `${url}/`;
                try {
                    const parsedPort = Number(new URL(url).port);
                    if (parsedPort > 0) detectedPort = parsedPort;
                } catch {
                    // ignore malformed URL
                }
            } else if (plain.startsWith('- Network:')) {
                const url = plain.replace('- Network:', '').trim();
                detectedNetworkUrl = url.endsWith('/') ? url : `${url}/`;
            }

            if (plain.includes('Ready in ')) {
                ready = true;
                printWebBanner({
                    port: detectedPort,
                    host,
                    startTimeMs,
                    localUrl: detectedLocalUrl,
                    networkUrl: detectedNetworkUrl,
                    settings,
                });
                logInfo('Next.js dev server ready');
                if (stdoutBuffer) {
                    process.stdout.write(stdoutBuffer);
                    stdoutBuffer = '';
                }
                continue;
            }

            if (!isNextStartupLine(plain)) {
                console.log(line);
            }
        }
    });

    child.stderr.on('data', (chunk: Buffer) => {
        process.stderr.write(chunk);
    });

    const forwardSignal = (signal: NodeJS.Signals) => {
        if (!child.killed) {
            child.kill(signal);
        }
    };

    process.on('SIGINT', () => forwardSignal('SIGINT'));
    process.on('SIGTERM', () => forwardSignal('SIGTERM'));

    child.on('exit', (code, signal) => {
        if (signal) {
            process.exit(1);
        }
        process.exit(code ?? 0);
    });
}

main();
