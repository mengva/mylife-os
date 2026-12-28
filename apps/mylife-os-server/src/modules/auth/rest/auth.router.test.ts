import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher } from "@/server/utils/util.testHelpers";

// Requests go through the real app; only the auth service, the session check and Redis are replaced.
await import("@/server/config/config.env");
const [
    { default: app },
    { RateLimiterMiddleware },
    { tRPCAuthServices: Services },
    { UserAuthMiddlewareHelper },
    { AuthError },
    { default: authRouter },
    { getAuthMiddlewareMessage },
] = await Promise.all([
    import("@/server/server/app"),
    import("@/server/middleware/middleware.http.rateLimit"),
    import("../auth.services"),
    import("@/server/utils/util.authMiiddleware"),
    import("../core/error/auth.error"),
    import("./auth.router"),
    import("@/server/locales/auth/locale.auth.middleware"),
]);

const EMAIL = "noy@example.test";
const PASSWORD = "Correct-Horse-9!";
const CODE = "123456";
const DEVICE = { publicKey: "p".repeat(64), publicKeyAlgorithm: "ECDSA_P256_SHA256", deviceName: "Browser" };
const PERSON = { firstName: "Noy", lastName: "Tester", email: EMAIL, phone: "02055551234" };

interface Route {
    name: string;
    /** `signedIn`: needs a session. `guest`: refuses one. `anyone`: does not look. */
    who: "signedIn" | "guest" | "anyone";
    method?: "GET";
    body?: object;
}

const ROUTES: Route[] = [
    { name: "session", who: "signedIn", method: "GET" },
    { name: "revokeDevice", who: "signedIn", body: { deviceId: "11111111-1111-4111-8111-111111111111" } },
    { name: "signOut", who: "anyone" },
    { name: "registrationStatus", who: "anyone", method: "GET" },
    { name: "signIn", who: "guest", body: { email: EMAIL, password: PASSWORD } },
    { name: "verifyOtp", who: "guest", body: { otp: CODE, ...DEVICE } },
    { name: "resendOtp", who: "guest" },
    { name: "sendCodeSignInOTP", who: "guest", body: { email: EMAIL } },
    { name: "resendCodeSignInOTP", who: "guest" },
    { name: "signInOTP", who: "guest", body: { code: CODE } },
    { name: "sendResetPasswordOTP", who: "guest", body: { email: EMAIL } },
    { name: "resendResetPasswordOTP", who: "guest" },
    { name: "resetPassword", who: "guest", body: { code: CODE, password: PASSWORD } },
    { name: "register", who: "guest", body: { ...PERSON, password: PASSWORD, confirmPassword: PASSWORD } },
    { name: "resendRegisterCode", who: "guest" },
    { name: "verifyRegister", who: "guest", body: { code: CODE, ...DEVICE } },
];

const { patch, restore } = createPatcher();
let ran: string[];
/** Requests counted per limit ("auth", "api"). */
let counted: Record<string, number>;

const signedIn = () => patch(UserAuthMiddlewareHelper, "requireAuth", async () => ({
    userId: "user-1", role: "USER", deviceId: "device-1", sessionId: "session-1", deviceFingerprint: "fp",
}));

beforeEach(() => {
    ran = [];
    counted = {};
    patch(RateLimiterMiddleware, "store", {
        pipeline: () => {
            let limit = "";
            return {
                pttl: () => 0,
                expire: () => 0,
                incrby: (key: string, by: number) => {
                    limit = key.split(":")[1]!;
                    counted[limit] = (counted[limit] ?? 0) + by;
                },
                // The two limits read the count from another place of the answer.
                exec: async () => (limit === "auth" ? [0, counted.auth, 0] : [counted[limit], 1, 60_000]),
            };
        },
        set: async () => "OK",
    });
    for (const { name } of ROUTES) {
        patch(Services, name, mock(() => {
            ran.push(name);
            return name === "registrationStatus" ? { open: true } : Promise.resolve({ response: { success: true, from: name }, cookies: [] });
        }));
    }
    patch(UserAuthMiddlewareHelper, "requireAuth", async ({ locale }: { locale: "en" | "lo" }) => {
        throw new AuthError(getAuthMiddlewareMessage(locale, "tokenMissing"), "UNAUTHORIZED");
    });
    patch(console, "log", () => undefined);
});
afterEach(restore);

const call = (path: string, { method = "POST", body }: Pick<Route, "body"> & { method?: string }, headers: Record<string, string> = {}) =>
    app.request(`https://api.mylifeos.test${path}`, {
        method,
        headers: { "content-type": "application/json", ...headers },
        body: body && JSON.stringify(body),
    });

describe("where the REST auth API lives", () => {
    it("lists every route here, so none is left out below", () => {
        const mounted = new Set(authRouter.routes.map(({ method, path }) => `${method} ${path}`));
        expect([...mounted].sort()).toEqual(ROUTES.map(({ method = "POST", name }) => `${method} /${name}`).sort());
    });

    for (const route of ROUTES) {
        it(`answers /api/v1/auth/${route.name}, and no longer /api/auth/${route.name}`, async () => {
            if (route.who === "signedIn") signedIn();
            const response = await call(`/api/v1/auth/${route.name}`, route);
            expect(response.status).toBe(200);
            expect(await response.json()).toEqual(route.name === "registrationStatus" ? { open: true } : { success: true, from: route.name });
            expect(ran).toEqual([route.name]);

            const old = await call(`/api/auth/${route.name}`, route);
            expect(old.status).toBe(404);
            expect(await old.json()).toMatchObject({ success: false });
            expect(ran).toEqual([route.name]);
        });
    }
});

describe("who may call it, and with what", () => {
    for (const route of ROUTES.filter(({ body }) => body)) {
        it(`${route.name} refuses invalid input`, async () => {
            if (route.who === "signedIn") signedIn();
            const response = await call(`/api/v1/auth/${route.name}`, { body: {} });
            expect(response.status).toBe(400);
            expect(await response.json()).toMatchObject({ success: false, message: expect.any(String) });
            expect(ran).toEqual([]);
        });
    }

    for (const route of ROUTES.filter(({ who }) => who === "signedIn")) {
        it(`${route.name} refuses a caller who is not signed in (en + lo)`, async () => {
            for (const locale of ["en", "lo"] as const) {
                const response = await call(`/api/v1/auth/${route.name}`, route, { "x-locale": locale });
                expect(response.status).toBe(401);
                expect(await response.json()).toEqual({ success: false, message: getAuthMiddlewareMessage(locale, "tokenMissing") });
            }
            expect(ran).toEqual([]);
        });
    }

    for (const route of ROUTES.filter(({ who }) => who === "guest")) {
        it(`${route.name} refuses a caller who is signed in already`, async () => {
            signedIn();
            const response = await call(`/api/v1/auth/${route.name}`, route, { cookie: "tok_auth=raw-token" });
            expect(response.status).toBe(400);
            expect(ran).toEqual([]);
        });
    }
});

describe("the strict sign-in limit", () => {
    for (const route of ROUTES) {
        const limit = route.who === "guest" ? "auth" : "api";
        it(`counts ${route.name} under the ${limit} limit`, async () => {
            await call(`/api/v1/auth/${route.name}`, route);
            expect(counted).toEqual({ [limit]: 1 });
        });
    }

    it("stops the 16th sign-in, before the password is looked at", async () => {
        const signIn = ROUTES.find(({ name }) => name === "signIn")!;
        for (let attempt = 1; attempt <= 15; attempt++) {
            expect((await call("/api/v1/auth/signIn", signIn)).status).toBe(200);
        }
        const refused = await call("/api/v1/auth/signIn", signIn);
        expect(refused.status).toBe(429);
        expect(refused.headers.get("retry-after")).toBe("300");
        expect(ran).toHaveLength(15);
    });
});
