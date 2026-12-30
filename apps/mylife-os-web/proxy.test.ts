import { afterEach, describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";
import { WEB_CLIENT_IP_HEADER, WEB_PROXY_SECRET_HEADER } from "@workspace/shared/utils/util.clientIp";
import { proxy } from "./proxy";

const SECRET = "web-proxy-secret-used-only-by-this-test-0000";
const ENV_KEYS = ["WEB_PROXY_SECRET", "WEB_TRUST_PROXY", "WEB_CSP_REPORT_ONLY"] as const;
const original = ENV_KEYS.map((key) => [key, process.env[key]] as const);

afterEach(() => {
  for (const [key, value] of original) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

/** The header Next.js will send on to the rewrite target or the page. */
const forwarded = (response: Response, name: string) => response.headers.get(`x-middleware-request-${name}`);

const visit = (path: string, headers: Record<string, string> = {}) => {
  process.env.WEB_PROXY_SECRET = SECRET;
  process.env.WEB_TRUST_PROXY = "1";
  return proxy(new NextRequest(`https://app.test${path}`, { headers: { "x-forwarded-for": "203.0.113.7", ...headers } }));
};

describe("proxy", () => {
  it("adds the visitor's IP and the secret to API calls", async () => {
    for (const path of ["/api/v1/trpc/app.auth.signIn", "/api/v1/trpc/app.a.b,app.c.d?batch=1", "/media/contacts/1?expires=1"]) {
      const response = await visit(path);
      expect(forwarded(response, WEB_CLIENT_IP_HEADER)).toBe("203.0.113.7");
      expect(forwarded(response, WEB_PROXY_SECRET_HEADER)).toBe(SECRET);
      expect(response.headers.get("location")).toBeNull();
    }
  });

  it("does not give the secret to pages", async () => {
    for (const path of ["/", "/login", "/trpc/app.auth.signIn", "/api/v1/trpc-notes", "/media-notes"]) {
      expect(forwarded(await visit(path), WEB_PROXY_SECRET_HEADER)).toBeNull();
    }
  });

  it("still sends a visitor who is not signed in to /login", async () => {
    const response = await visit("/dashboard");
    expect(response.headers.get("location")).toBe("https://app.test/login");
  });

  it("removes the language from the address and keeps it in a cookie for a year", async () => {
    for (const locale of ["lo", "en", "th", "zh"]) {
      const response = await visit(`/${locale}/login?next=1`);
      expect(response.headers.get("location")).toBe("https://app.test/login?next=1");
      expect(response.headers.get("set-cookie")).toContain(`NEXT_LOCALE=${locale}`);
      expect(response.headers.get("set-cookie")).toContain("Max-Age=31536000");
    }
  });

  // An answer that comes after the user chose another language would bring the earlier one back.
  it("does not write the language cookie on a page or a redirect, with or without a choice", async () => {
    for (const path of ["/", "/login", "/dashboard", "/no-such-page"]) {
      for (const cookie of ["", "NEXT_LOCALE=th", "NEXT_LOCALE=fr", "NEXT_LOCALE=lo; tok_auth=a-session"]) {
        expect((await visit(path, { cookie })).headers.get("set-cookie")).toBeNull();
      }
    }
  });
});

describe("content security policy", () => {
  const nonceOf = (policy: string | null) => policy?.match(/'nonce-([^']+)'/)?.[1];

  it("is on every page, with the nonce that the page receives", async () => {
    for (const path of ["/", "/login", "/no-such-page", "/no-such-file.txt", "/api/none"]) {
      const response = await visit(path);
      const nonce = nonceOf(response.headers.get("content-security-policy"));
      expect(nonce).toBeTruthy();
      expect(forwarded(response, "x-nonce")).toBe(nonce!);
      expect(nonceOf(forwarded(response, "content-security-policy"))).toBe(nonce);
    }
  });

  it("uses a new nonce for every request, never one the visitor sent", async () => {
    const forged = { "x-nonce": "forged", "content-security-policy": "script-src 'nonce-forged'" };
    const nonces = [await visit("/login", forged), await visit("/login", forged)].map((r) => forwarded(r, "x-nonce"));
    expect(new Set(nonces).size).toBe(2);
    expect(nonces).not.toContain("forged");
  });

  it("does not touch API calls", async () => {
    const response = await visit("/api/v1/trpc/app.auth.signIn");
    expect(response.headers.get("content-security-policy")).toBeNull();
    expect(forwarded(response, "x-nonce")).toBeNull();
  });

  it("only reports with WEB_CSP_REPORT_ONLY=true, and scripts still get the nonce", async () => {
    process.env.WEB_CSP_REPORT_ONLY = "true";
    const response = await visit("/login");
    expect(response.headers.get("content-security-policy")).toBeNull();
    expect(nonceOf(response.headers.get("content-security-policy-report-only"))).toBe(forwarded(response, "x-nonce")!);
  });
});
