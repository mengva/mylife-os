import { describe, expect, it } from "bun:test";
import { resolveApiBaseUrl } from "./api-url.js";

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
