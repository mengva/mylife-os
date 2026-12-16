import { Hono } from "hono";
import type { AppEnv } from "../trpc/trpc.context";
import authRouter from "../../modules/auth/rest/auth.router";

export const createRestRouter = () => {
    const router = new Hono<AppEnv>();

    router.route("/auth", authRouter);
    // router.route("/activity-log", activityLogRouter);

    return router;
};