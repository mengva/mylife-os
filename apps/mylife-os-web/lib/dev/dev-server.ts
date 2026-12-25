import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import os from 'node:os';
import { resolve } from 'node:path';
import { config as loadEnv } from 'dotenv';
import { resolveApiBaseUrl } from '../api-url/api-url.js';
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

function stripAnsi(input: string): string {
    return input.replace(/\x1b\[[0-9;]*m/g, '');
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
}): void {
    const elapsedMs = Math.max(1, Math.round(performance.now() - options.startTimeMs));
    const version = (pkg as { version?: string }).version ?? '0.0.1';
    const nextVersion =
        (pkg as { dependencies?: Record<string, string> }).dependencies?.next ?? '16';
    const lanIp = options.host && options.host !== '0.0.0.0' ? options.host : getLanIp();
    const localUrl = options.localUrl ?? `http://localhost:${options.port}/`;
    const networkUrl =
        options.networkUrl ?? (lanIp ? `http://${lanIp}:${options.port}/` : null);
    const apiBaseUrl = resolveApiBaseUrl(
        process.env.NEXT_PUBLIC_API_URL,
        process.env.NEXT_PUBLIC_API_BASE_URL,
    ).replace(/\/$/, '');

    console.log('');
    console.log(
        `  ${ansi.green}●${ansi.reset} ${ansi.bold}MYLIFE-OS WEB${ansi.reset} ${ansi.dim}v${version}${ansi.reset}  ${ansi.dim}ready in ${ansi.reset}${ansi.bold}${elapsedMs} ms${ansi.reset}`
    );
    console.log('');

    const endpoints: Array<[string, string]> = [
        ['Local', localUrl],
        ...(networkUrl ? [['Network', networkUrl] as [string, string]] : []),
        ['tRPC Proxy', `/trpc -> ${apiBaseUrl}/trpc`],
    ];

    for (const [label, url] of endpoints) {
        console.log(
            `  ${ansi.green}➜${ansi.reset}  ${ansi.bold}${label.padEnd(11)}${ansi.reset} ${ansi.cyan}${url}${ansi.reset}`
        );
    }

    console.log('');

    const configRows: Array<[string, string]> = [
        ['NODE_ENV', process.env.NODE_ENV || 'development'],
        ['PORT', String(options.port)],
        ['NEXT_FRAMEWORK', `${nextVersion} (Turbopack)`],
        ['PROJECT_NAME', process.env.PROJECT_NAME || 'MyLife OS'],
        ['NEXT_PUBLIC_API_URL', apiBaseUrl],
        ['STORAGE_FOLDER', process.env.CLOUDINARY_FOLDER || 'unconfigured'],
        ['LOCALES', 'en, lo'],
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

    const localEnvPath = resolve(process.cwd(), '.env');
    const sharedEnvPath = resolve(process.cwd(), '../../packages/.env');

    if (existsSync(localEnvPath)) {
        loadEnv({ path: localEnvPath, quiet: true });
        logInfo('Loaded env from .env');
    }
    if (existsSync(sharedEnvPath)) {
        loadEnv({ path: sharedEnvPath, quiet: true });
        logInfo('Loaded shared env from ../../packages/.env');
    }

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
            const plain = stripAnsi(line).trim();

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
