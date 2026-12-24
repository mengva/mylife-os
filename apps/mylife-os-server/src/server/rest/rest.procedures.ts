// src/lib/create-router.ts
import { Hono } from "hono";
import type { Handler, MiddlewareHandler } from "hono";
import { RESTUserAuthMiddleware } from "@/server/middleware/middleware.rest.auth";
import type { AppEnv } from "../trpc/trpc.context";
import type { Permission } from "@workspace/shared/schema/auth";

const { preventReAuth, requireAuth, requirePermission } = RESTUserAuthMiddleware;

export type HttpMethod = "get" | "post" | "put" | "patch" | "delete";

type AnyHandler = Handler<AppEnv> | MiddlewareHandler<AppEnv>;

export type Procedure = Record<
  HttpMethod,
  (path: string, ...handlers: AnyHandler[]) => Hono<AppEnv>
>;

const HTTP_METHODS: readonly HttpMethod[] = [
  "get",
  "post",
  "put",
  "patch",
  "delete",
] as const;

const createProcedure = (
  router: Hono<AppEnv>,
  middlewares: MiddlewareHandler<AppEnv>[] = []
): Procedure => {
  const procedure = {} as Procedure;

  for (const method of HTTP_METHODS) {
    procedure[method] = (path, ...handlers) => {
      const chain = [...middlewares, ...handlers] as Handler<AppEnv>[];

      // The variadic overload of .on() takes the path as string[].
      // [path] behaves exactly like path at runtime.
      router.on(method.toUpperCase(), [path], ...chain);

      // Return the router itself so the type is exactly Hono<AppEnv>.
      return router;
    };
  }

  return procedure;
};

export const createRouter = () => {
  const router = new Hono<AppEnv>();

  return {
    router,
    publicProcedure: createProcedure(router),
    guestProcedure: createProcedure(router, [preventReAuth]),
    protectedProcedure: createProcedure(router, [requireAuth]),
    /**
     * Must be logged in and have the permission (ROLE_PERMISSIONS), like tRPC's
     * permissionProcedure: `permissionProcedure("user:read").get("/users", handler)`.
     */
    permissionProcedure: (permission: Permission) =>
      createProcedure(router, [requireAuth, requirePermission(permission)]),
  };
};