import { describe, expect, it } from "bun:test";
import { resolveApiBaseUrl, resolveTrpcPath } from "./api-url.js";

describe("resolveApiBaseUrl", () => {
  it("uses NEXT_PUBLIC_API_URL when both API variables are configured", () => {
    expect(
      resolveApiBaseUrl("https://api.primary.test", "https://api.fallback.test"),
    ).toBe("https://api.primary.test");
  });

  it("supports NEXT_PUBLIC_API_BASE_URL as a compatibility fallback", () => {
    expect(resolveApiBaseUrl(undefined, "https://api.fallback.test")).toBe(
      "https://api.fallback.test",
    );
  });

  it("uses localhost when neither API variable is configured", () => {
    expect(resolveApiBaseUrl()).toBe("http://localhost:8001");
  });
});

describe("resolveTrpcPath", () => {
  it("is under /api/v1 when nothing is set", () => {
    for (const value of [undefined, "", " "]) expect(resolveTrpcPath(value)).toBe("/api/v1/trpc");
  });

  it("takes the version that is set, with or without a slash at the end", () => {
    expect(resolveTrpcPath("/api/v1/")).toBe("/api/v1/trpc");
    expect(resolveTrpcPath("/api/v2")).toBe("/api/v2/trpc");
  });

  it("stops the build for anything else", () => {
    for (const value of ["/", "api/v1", "/api", "/api/v0", "/api/v1/trpc", "https://api.example.test/api/v1"]) {
      expect(() => resolveTrpcPath(value)).toThrow("NEXT_PUBLIC_API_PREFIX");
    }
  });
});
