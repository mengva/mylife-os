// Helpers for service tests (not a test file itself; app code never imports it).
// It imports nothing that reads env, so test files can import it before setting env.

import type { WSContext } from "hono/ws";
import { Prisma } from "@/server/generated/client";
import { registerSocket, unregisterSocket } from "./util.wsRegistry";

/**
 * Replaces properties (repository methods, prisma.$transaction, ...) for one test.
 * Call `restore()` in afterEach to put every original back, newest first.
 */
export const createPatcher = () => {
    const restores: Array<() => void> = [];

    const patch = <T extends object>(target: T, key: string, value: unknown) => {
        const mutable = target as Record<string, unknown>;
        const original = mutable[key];
        mutable[key] = value;
        restores.push(() => {
            mutable[key] = original;
        });
    };

    const restore = () => {
        while (restores.length) restores.pop()?.();
    };

    return { patch, restore };
};

/** The error a promise rejects with, or null when it resolves. */
export const errorOf = async (promise: Promise<unknown>) => {
    try {
        await promise;
        return null;
    } catch (error) {
        return error as { code?: string; message?: string };
    }
};

/**
 * Opens fake WebSocket connections in the real registry, so tests see exactly which
 * events each user receives. Call `close()` in afterEach.
 */
export const fakeSockets = () => {
    const opened: WSContext[] = [];
    const received: Array<{ userId: string; event: string; data: unknown }> = [];

    const connect = (userId: string) => {
        const ws = {
            raw: undefined,
            send: (frame: string) => {
                const { event, data } = JSON.parse(frame) as { event: string; data: unknown };
                received.push({ userId, event, data });
            },
            close: () => undefined,
        } as unknown as WSContext;
        registerSocket(ws, { userId, deviceId: `device-${userId}` });
        opened.push(ws);
    };

    const close = () => {
        for (const ws of opened.splice(0)) unregisterSocket(ws);
        received.length = 0;
    };

    /** The users who received an event, sorted. */
    const recipientsOf = (event: string) =>
        received.filter((r) => r.event === event).map((r) => r.userId).sort();

    return { connect, close, received, recipientsOf };
};

/** Replaces the timers with a list that a test starts by hand. Give it the `patch` of createPatcher, which puts them back. */
export const fakeTimers = (patch: ReturnType<typeof createPatcher>["patch"]) => {
    const timers: Array<{ kind: "once" | "repeat"; ms: number; run: () => void }> = [];
    const start = (kind: "once" | "repeat") => (run: () => void, ms: number) => {
        const timer = { kind, ms, run };
        timers.push(timer);
        return timer;
    };
    const stop = (timer: unknown) => void timers.splice(timers.findIndex((active) => active === timer), 1);
    patch(globalThis, "setTimeout", start("once"));
    patch(globalThis, "setInterval", start("repeat"));
    patch(globalThis, "clearTimeout", stop);
    patch(globalThis, "clearInterval", stop);
    return timers;
};

/** An amount as the database returns it. Compare with toEqual, not toBe. */
export const money = (value: number | string) => new Prisma.Decimal(value);
