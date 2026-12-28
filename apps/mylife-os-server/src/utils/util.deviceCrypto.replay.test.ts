import { afterAll, afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createRedisClient, redis, REDIS_REQUEST_TIMEOUT_MS } from "@/server/lib/redis";
import { DeviceCryptoHelper } from "./util.deviceCrypto";
import { createPatcher, errorOf } from "./util.testHelpers";

const DEVICE = "550e8400-e29b-41d4-a716-446655440000";
const REQUEST = "660e8400-e29b-41d4-a716-446655440001";

/** A local stand-in for the Upstash REST API with SET NX and GET, so no test reaches the real Redis. */
const stored = new Map<string, string>();
let commands: string[][] = [];
let requests = 0;
/** What happens to the nth request: no answer, with or without its commands carried out. */
let trouble: (nth: number) => "lost" | "answerLost" | "refused" | undefined = () => undefined;

const run = ([name = "", key = "", value = ""]: string[]): string | null => {
    if (name.toLowerCase() === "get") return stored.get(key) ?? null;
    if (stored.has(key)) return null;
    stored.set(key, value);
    return "OK";
};
const never = () => new Promise<Response>(() => undefined);

const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: async (request) => {
        const problem = trouble(++requests);
        if (problem === "lost") return never();
        if (problem === "refused") return Response.json({ error: "WRONGPASS" }, { status: 401 });
        const body = (await request.json()) as unknown[][];
        const batch = body.map((command) => command.map(String));
        commands.push(...batch);
        const results = batch.map((command) => ({ result: run(command) }));
        return problem === "answerLost" ? never() : Response.json(results);
    },
});
const local = createRedisClient({ url: `http://127.0.0.1:${server.port}`, token: "test-token" });
const { patch, restore } = createPatcher();

beforeEach(() => {
    stored.clear();
    commands = [];
    requests = 0;
    trouble = () => undefined;
    patch(redis, "pipeline", () => local.pipeline());
});
afterEach(restore);
afterAll(() => server.stop(true));

const guards = [
    { name: "checkAndRecordReplay", claim: () => DeviceCryptoHelper.checkAndRecordReplay(DEVICE, REQUEST), key: `auth:replay:${DEVICE}:${REQUEST}` },
    { name: "checkAndRecordLoginNonce", claim: () => DeviceCryptoHelper.checkAndRecordLoginNonce(DEVICE, REQUEST), key: `auth:login-replay:${DEVICE}:${REQUEST}` },
];

for (const { name, claim, key } of guards) {
    describe(name, () => {
        it("accepts an id once and refuses it when it is sent again", async () => {
            expect(await claim()).toBe(true);
            expect(await claim()).toBe(false);
            expect([...stored.keys()]).toEqual([key]);
        });

        it("accepts only one of several at the same time", async () => {
            const answers = await Promise.all(Array.from({ length: 8 }, claim));
            expect(answers.filter(Boolean)).toHaveLength(1);
        });

        it("records the id for two minutes, and only when it is free", async () => {
            await claim();
            const set = commands.find(([command]) => command?.toLowerCase() === "set")!.map((part) => part.toLowerCase());
            expect(set).toContain("nx");
            expect(set[set.indexOf("ex") + 1]).toBe("120");
        });
    });
}

describe("a stalled connection to Redis", () => {
    const claim = guards[0]!.claim;

    it("is passed by asking again, well before the limit", async () => {
        trouble = (nth) => (nth === 1 ? "lost" : undefined);
        const startedAt = performance.now();
        expect(await claim()).toBe(true);
        expect(performance.now() - startedAt).toBeLessThan(2_000);
        expect(requests).toBe(2);
    });

    it("does not make a request look like a replay of itself when only the answer was lost", async () => {
        trouble = (nth) => (nth === 1 ? "answerLost" : undefined);
        expect(await claim()).toBe(true);
        expect(requests).toBe(2);
    });

    it("still refuses a real replay when it has to ask again", async () => {
        expect(await claim()).toBe(true);
        trouble = (nth) => (nth === 2 ? "lost" : undefined);
        expect(await claim()).toBe(false);
        expect(requests).toBe(3);
    });

    it("that never ends lets nothing through, and takes no longer than before", async () => {
        trouble = () => "lost";
        const startedAt = performance.now();
        expect(await errorOf(claim())).toMatchObject({ name: "TimeoutError" });
        expect(performance.now() - startedAt).toBeLessThan(REDIS_REQUEST_TIMEOUT_MS + 1_000);
        expect(requests).toBe(3);
    });

    it("is not asked again when Redis answers with an error", async () => {
        trouble = () => "refused";
        expect(await errorOf(claim())).not.toBeNull();
        expect(requests).toBe(1);
    });
});
