import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher } from "@/server/utils/util.testHelpers";

await import("@/server/config/config.env");
const [{ default: app, appLifecycle }, { prisma }] = await Promise.all([
    import("./app"),
    import("@/server/config/config.db"),
]);

const { patch, restore } = createPatcher();
let database: ReturnType<typeof mock<() => Promise<unknown>>>;
let pings: number;
let redisIsUp: boolean;
let clock = 0;

/**
 * Stands in for the Redis REST API. The client is a Proxy that may send several commands in
 * one request, so its methods cannot be replaced and commands are counted, not requests.
 */
const fakeRedis = async (_url: unknown, init?: { body?: string }) => {
    const body = JSON.parse(init?.body ?? "[]") as string[] | string[][];
    const isPipeline = Array.isArray(body[0]);
    const commands = (isPipeline ? body : [body]) as string[][];
    pings += commands.filter(([name]) => name?.toLowerCase() === "ping").length;
    if (!redisIsUp) return Response.json({ error: "down" }, { status: 500 });
    const results = commands.map(() => ({ result: "PONG" }));
    return Response.json(isPipeline ? results : results[0]);
};

beforeEach(() => {
    // Far enough that the result of the test before is too old.
    clock += 60_000;
    patch(performance, "now", () => clock);
    patch(console, "log", () => undefined);
    database = mock(async () => [1]);
    pings = 0;
    redisIsUp = true;
    patch(prisma, "$queryRaw", database);
    patch(globalThis, "fetch", fakeRedis);
});
afterEach(() => {
    appLifecycle.shuttingDown = false;
    restore();
});

const ready = async () => {
    const response = await app.request("https://api.mylifeos.test/ready");
    return { status: response.status, body: (await response.json()) as Record<string, unknown> };
};

describe("GET /ready", () => {
    it("answers 200 when the database and Redis answer", async () => {
        expect(await ready()).toEqual({
            status: 200,
            body: { success: true, message: "Ready", checks: { database: true, redis: true }, timestamp: expect.any(String) },
        });
    });

    it("answers 503 and names what is down", async () => {
        redisIsUp = false;
        expect(await ready()).toMatchObject({
            status: 503,
            body: { success: false, message: "Not ready", checks: { database: true, redis: false } },
        });
    });

    it("asks the database and Redis once for 50 requests at the same time", async () => {
        const answers = await Promise.all(Array.from({ length: 50 }, ready));
        expect(answers.every(({ status }) => status === 200)).toBe(true);
        expect(database).toHaveBeenCalledTimes(1);
        expect(pings).toBe(1);
    });

    it("notices a failure and a recovery after 2 seconds", async () => {
        expect((await ready()).status).toBe(200);
        patch(prisma, "$queryRaw", async () => { throw new Error("down"); });
        clock += 1_999;
        expect((await ready()).status).toBe(200);
        clock += 1;
        expect((await ready()).status).toBe(503);
        patch(prisma, "$queryRaw", database);
        clock += 2_000;
        expect((await ready()).status).toBe(200);
    });

    it("answers 503 at once during a shutdown, without the kept result", async () => {
        expect((await ready()).status).toBe(200);
        appLifecycle.shuttingDown = true;
        expect(await ready()).toEqual({ status: 503, body: { success: false, message: "Shutting down" } });
    });
});
