import { afterAll, beforeEach, describe, expect, it } from "bun:test";
import { errorOf } from "@/server/utils/util.testHelpers";

const { askAgainWhenSlow, createRedisClient, REDIS_REQUEST_TIMEOUT_MS } = await import("./redis");

/** A local stand-in for the Upstash REST API, so no test reaches the real Redis. */
let stalled = false;
let requests = 0;
const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: () => {
        requests++;
        // The client sends even a single command as a pipeline, which answers with a list.
        return stalled ? new Promise<Response>(() => undefined) : Response.json([{ result: "PONG" }]);
    },
});

afterAll(() => server.stop(true));

beforeEach(() => {
    stalled = false;
    requests = 0;
});

const client = (timeoutMs?: number) =>
    createRedisClient({ url: `http://127.0.0.1:${server.port}`, token: "test-token" }, timeoutMs);

describe("createRedisClient", () => {
    it("limits a request to 3 seconds by default", () => {
        expect(REDIS_REQUEST_TIMEOUT_MS).toBe(3_000);
    });

    it("returns the result when Redis answers in time", async () => {
        expect(await client().ping()).toBe("PONG");
    });

    it("rejects a stalled command at the limit, without retrying", async () => {
        stalled = true;
        const startedAt = performance.now();
        const error = await errorOf(client(100).set("key", "1", { ex: 30, nx: true }));
        expect(error).toMatchObject({ name: "TimeoutError" });
        expect(performance.now() - startedAt).toBeLessThan(1_000);
        expect(requests).toBe(1);
    });

    it("rejects a stalled pipeline at the limit", async () => {
        stalled = true;
        const error = await errorOf(client(100).pipeline().incr("key").expire("key", 900, "NX").exec());
        expect(error).toMatchObject({ name: "TimeoutError" });
    });

    it("gives every request a new limit, so the client works again after a timeout", async () => {
        const redis = client(100);
        stalled = true;
        expect(await errorOf(redis.ping())).not.toBeNull();
        stalled = false;
        expect(await redis.ping()).toBe("PONG");
    });
});

describe("askAgainWhenSlow", () => {
    it("asks once when the answer comes in time", async () => {
        let asked = 0;
        expect(await askAgainWhenSlow(async () => ++asked, 20, 60)).toBe(1);
        await Bun.sleep(80);
        expect(asked).toBe(1);
    });

    it("still takes the first answer when it is only slow", async () => {
        let asked = 0;
        const answer = await askAgainWhenSlow(async () => {
            const nth = ++asked;
            await Bun.sleep(nth === 1 ? 50 : 500);
            return nth;
        }, 20, 40);
        expect(answer).toBe(1);
        expect(asked).toBe(2);
    });
});
