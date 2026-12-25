import { describe, expect, it } from "bun:test";
import { buildContentSecurityPolicy, contentSecurityPolicyHeader, createNonce } from "./content-security-policy";

const directives = (apiBaseUrl = "https://api.example.test/base", isDevelopment = false): Record<string, string[]> =>
  Object.fromEntries(
    buildContentSecurityPolicy({ nonce: "abc", apiBaseUrl, isDevelopment })
      .split("; ")
      .map((directive) => directive.split(" "))
      .map(([name, ...sources]) => [name, sources]),
  );

describe("buildContentSecurityPolicy", () => {
  it("runs only scripts with the nonce", () => {
    expect(directives()["script-src"]).toEqual(["'self'", "'nonce-abc'", "'strict-dynamic'"]);
  });

  it("allows eval only in development", () => {
    expect(directives(undefined, true)["script-src"]).toContain("'unsafe-eval'");
  });

  it("refuses frames, plugins and a changed base URL", () => {
    expect(directives()).toMatchObject({ "frame-ancestors": ["'none'"], "object-src": ["'none'"], "base-uri": ["'self'"] });
  });

  it("allows pictures, songs, uploads and Excel files", () => {
    const policy = directives();
    expect(policy["img-src"]).toEqual(["'self'", "blob:", "https://res.cloudinary.com"]);
    expect(policy["media-src"]).toContain("https://res.cloudinary.com");
    expect(policy["connect-src"]).toContain("https://api.cloudinary.com");
    expect(policy["worker-src"]).toContain("blob:");
  });

  it("allows the API and its WebSocket, secure or not", () => {
    expect(directives()["connect-src"]).toEqual(expect.arrayContaining(["https://api.example.test", "wss://api.example.test"]));
    expect(directives("http://localhost:8001")["connect-src"]).toEqual(
      expect.arrayContaining(["http://localhost:8001", "ws://localhost:8001"]),
    );
  });
});

describe("createNonce", () => {
  it("is 16 random bytes, new every time", () => {
    const nonces = Array.from({ length: 100 }, createNonce);
    expect(new Set(nonces).size).toBe(100);
    for (const nonce of nonces) expect(atob(nonce)).toHaveLength(16);
  });
});

describe("contentSecurityPolicyHeader", () => {
  it("only reports when WEB_CSP_REPORT_ONLY is true, and blocks for any other value", () => {
    expect(contentSecurityPolicyHeader("true")).toBe("Content-Security-Policy-Report-Only");
    expect(contentSecurityPolicyHeader(" TRUE ")).toBe("Content-Security-Policy-Report-Only");
    for (const value of [undefined, "", "false", "yes"]) expect(contentSecurityPolicyHeader(value)).toBe("Content-Security-Policy");
  });
});
