import type { Context as HonoContext } from "hono";
import type { z } from "zod";
import type { AppEnv } from "@/server/server/trpc/trpc.context";

export type ParseBodyResult<T> =
    | { success: true; data: T }
    | { success: false; response: Response };

/**
* Read the JSON content and validate it using a Zod schema.
* If validation fails, return a response with a 400 status code.
*/
export async function parseBody<T extends z.ZodTypeAny>(
    c: HonoContext<AppEnv>,
    schema: T
): Promise<ParseBodyResult<z.infer<T>>> {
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