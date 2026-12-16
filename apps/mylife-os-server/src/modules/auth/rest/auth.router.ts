import { Hono, type Context as HonoContext } from "hono";
import type { z } from "zod";
import type { AppEnv } from "@/server/server/trpc/trpc.context";
import { RESTUserAuthMiddleware } from "@/server/middleware/middleware.authREST";
import { restAuthController } from "./auth.controller";
import {
    ZodValidationRevokeDevice,
    zodValidationSendOTPToEmail,
    zodValidationSignIn,
    zodValidationSignInOTP,
    zodValidationVerifyOtp,
} from "@/server/packages/schema/auth/auth.validate";

export const restAuthRouter = new Hono<AppEnv>();

/**
 * Parses and validates JSON request body against the shared Zod schema.
 */
async function parseBody<T extends z.ZodTypeAny>(
    c: HonoContext<AppEnv>,
    schema: T
): Promise<{ success: true; data: z.infer<T> } | { success: false; response: Response }> {
    let rawBody: unknown;
    try {
        rawBody = await c.req.json();
    } catch {
        return {
            success: false,
            response: c.json({ success: false, message: "Invalid JSON body" }, 400),
        };
    }

    const parsed = schema.safeParse(rawBody);
    if (!parsed.success) {
        return {
            success: false,
            response: c.json(
                {
                    success: false,
                    message: parsed.error.issues[0]?.message || "Validation failed",
                    errors: parsed.error.issues,
                },
                400
            ),
        };
    }

    return { success: true, data: parsed.data };
}

restAuthRouter.get(
    "/session",
    RESTUserAuthMiddleware.requireAuth,
    (c) => restAuthController.session(c)
);

restAuthRouter.post(
    "/signIn",
    RESTUserAuthMiddleware.preventReAuth,
    async (c) => {
        const parsed = await parseBody(c, zodValidationSignIn);
        if (!parsed.success) return parsed.response;
        return restAuthController.signIn(c, parsed.data);
    }
);

restAuthRouter.post(
    "/verifyOtp",
    async (c) => {
        const parsed = await parseBody(c, zodValidationVerifyOtp);
        if (!parsed.success) return parsed.response;
        return restAuthController.verifyOtp(c, parsed.data);
    }
);

restAuthRouter.post(
    "/resendOtp",
    (c) => restAuthController.resendOtp(c)
);

restAuthRouter.post(
    "/revokeDevice",
    RESTUserAuthMiddleware.requireAuth,
    async (c) => {
        const parsed = await parseBody(c, ZodValidationRevokeDevice);
        if (!parsed.success) return parsed.response;
        return restAuthController.revokeDevice(c, parsed.data);
    }
);

restAuthRouter.post(
    "/signOut",
    (c) => restAuthController.signOut(c)
);

restAuthRouter.post(
    "/sendCodeSignInOTP",
    RESTUserAuthMiddleware.preventReAuth,
    async (c) => {
        const parsed = await parseBody(c, zodValidationSendOTPToEmail);
        if (!parsed.success) return parsed.response;
        return restAuthController.sendCodeSignInOTP(c, parsed.data);
    }
);

restAuthRouter.post(
    "/resendCodeSignInOTP",
    RESTUserAuthMiddleware.preventReAuth,
    (c) => restAuthController.resendCodeSignInOTP(c)
);

restAuthRouter.post(
    "/signInOTP",
    RESTUserAuthMiddleware.preventReAuth,
    async (c) => {
        const parsed = await parseBody(c, zodValidationSignInOTP);
        if (!parsed.success) return parsed.response;
        return restAuthController.signInOTP(c, parsed.data);
    }
);
