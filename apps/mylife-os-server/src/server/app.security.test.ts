import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher } from "@/server/utils/util.testHelpers";

// Requests go through the real app (limiter, tRPC, REST); only the outside services are replaced.
await import("@/server/config/config.env");

const [
    { default: app },
    { RateLimiterMiddleware },
    { tRPCAuthRepository: repo },
    { tRPCAuthServices },
    { SessionHelper },
    { AUTH_TOKEN_NAME },
    { getAuthMiddlewareMessage },
    { TRPC_MAX_BATCH_SIZE },
] = await Promise.all([
    import("./app"),
    import("@/server/middleware/middleware.http.rateLimit"),
    import("@/server/modules/auth/auth.repository"),
    import("@/server/modules/auth/auth.services"),
    import("@/server/utils/util.session"),
    import("@/server/utils/util.variable"),
    import("@/server/locales/auth/locale.auth.middleware"),
    import("@workspace/shared/schema/common"),
]);

const { patch, restore } = createPatcher();
const SECRET = "Can't reach database server at `db.internal.example:5432`";
const databaseDown = async () => { throw new Error(SECRET); };
let log: ReturnType<typeof mock<(...args: unknown[]) => void>>;

beforeEach(() => {
    patch(RateLimiterMiddleware, "store", {
        pipeline: () => ({ pttl: () => 0, expire: () => 0, incrby: () => 0, exec: async () => [0, 1, 0] }),
        set: async () => "OK",
    });
    log = mock<(...args: unknown[]) => void>(() => undefined);
    patch(console, "error", log);
    patch(console, "log", () => undefined);
});
afterEach(restore);

const request = (path: string, body?: unknown, headers: Record<string, string> = {}) =>
    app.request(`https://api.mylifeos.test${path}`, {
        method: body === undefined ? "GET" : "POST",
        headers: { "content-type": "application/json", "user-agent": "test", "x-device-fingerprint": "a".repeat(64), ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
    });

/** Everything written to the server log, including the cause of each error. */
const logged = () => log.mock.calls.flat().map((entry) => Bun.inspect(entry)).join("\n");

describe("size of a tRPC batch", () => {
    const batch = async (size: number) => {
        const signOut = mock(async () => ({ response: { success: true }, cookies: [] }));
        patch(tRPCAuthServices, "signOut", signOut);
        const path = Array(size).fill("app.auth.signOut").join(",");
        const body = Object.fromEntries(Array.from({ length: size }, (_, i) => [i, { json: null }]));
        const response = await request(`/trpc/${path}?batch=1`, body);
        return { status: response.status, ran: signOut.mock.calls.length };
    };

    it("runs a batch up to the shared limit", async () => {
        expect(await batch(TRPC_MAX_BATCH_SIZE)).toEqual({ status: 200, ran: TRPC_MAX_BATCH_SIZE });
    });

    it("refuses a bigger batch before any procedure runs", async () => {
        expect(await batch(TRPC_MAX_BATCH_SIZE + 1)).toEqual({ status: 400, ran: 0 });
        expect(await batch(200)).toEqual({ status: 400, ran: 0 });
    });
});

describe("server errors", () => {
    const input = { email: "user@example.test", password: "a-long-password" };

    for (const locale of ["en", "lo"] as const) {
        const generic = getAuthMiddlewareMessage(locale, "internalError");

        it(`hides the reason of a failed sign-in from the client (${locale}, tRPC and REST)`, async () => {
            patch(repo, "incrementWithTtl", async () => 1);
            patch(repo, "findActiveUserWithCredentialsByEmail", databaseDown);

            for (const [path, body] of [["/trpc/app.auth.signIn", { json: input }], ["/api/auth/signIn", input]] as const) {
                log.mockClear();
                const response = await request(path, body, { "x-locale": locale });
                const text = await response.text();

                expect(response.status).toBe(500);
                expect(text).toContain(generic);
                expect(text).not.toContain("db.internal.example");
                expect(logged()).toContain("db.internal.example"); // still in the server log
            }
        });

        it(`hides the reason of a failed session check from the client (${locale})`, async () => {
            patch(SessionHelper, "findActiveSessionByToken", databaseDown);
            const response = await request("/trpc/app.auth.getSession", undefined, {
                cookie: `${AUTH_TOKEN_NAME}=any`, "x-locale": locale, "x-device-id": crypto.randomUUID(),
                "x-request-id": crypto.randomUUID(), "x-timestamp": String(Date.now()), "x-signature": "any",
            });
            const text = await response.text();

            expect(response.status).toBe(500);
            expect(text).toContain(generic);
            expect(text).not.toContain("db.internal.example");
            expect(logged()).toContain("db.internal.example");
        });
    }

    it("keeps the message of an expected error", async () => {
        patch(repo, "incrementWithTtl", async () => 99);
        patch(repo, "findActiveUserWithCredentialsByEmail", async () => null);
        const response = await request("/api/auth/signIn", input);
        expect(response.status).toBe(429);
        expect(await response.text()).toContain("temporarily locked");
    });
});
