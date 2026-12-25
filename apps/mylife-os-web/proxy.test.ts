import { afterEach, describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";
import { WEB_CLIENT_IP_HEADER, WEB_PROXY_SECRET_HEADER } from "@workspace/shared/utils/util.clientIp";
import { proxy } from "./proxy";

const SECRET = "web-proxy-secret-used-only-by-this-test-0000";
const original = { secret: process.env.WEB_PROXY_SECRET, trust: process.env.WEB_TRUST_PROXY };

afterEach(() => {
  for (const [key, value] of [["WEB_PROXY_SECRET", original.secret], ["WEB_TRUST_PROXY", original.trust]] as const) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

/** The header Next.js will send on to the rewrite target or the page. */
const forwarded = (response: Response, name: string) => response.headers.get(`x-middleware-request-${name}`);

const visit = (path: string) => {
  process.env.WEB_PROXY_SECRET = SECRET;
  process.env.WEB_TRUST_PROXY = "1";
  return proxy(new NextRequest(`https://app.test${path}`, { headers: { "x-forwarded-for": "203.0.113.7" } }));
};

describe("proxy", () => {
  it("adds the visitor's IP and the secret to API calls", async () => {
    for (const path of ["/trpc/app.auth.signIn", "/trpc/app.a.b,app.c.d?batch=1"]) {
      const response = await visit(path);
      expect(forwarded(response, WEB_CLIENT_IP_HEADER)).toBe("203.0.113.7");
      expect(forwarded(response, WEB_PROXY_SECRET_HEADER)).toBe(SECRET);
      expect(response.headers.get("location")).toBeNull();
    }
  });

  it("does not give the secret to pages", async () => {
    for (const path of ["/", "/login", "/trpc-notes"]) {
      expect(forwarded(await visit(path), WEB_PROXY_SECRET_HEADER)).toBeNull();
    }
  });

  it("still sends a visitor who is not signed in to /login", async () => {
    const response = await visit("/dashboard");
    expect(response.headers.get("location")).toBe("https://app.test/login");
  });
});
