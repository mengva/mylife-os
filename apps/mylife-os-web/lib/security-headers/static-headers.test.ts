import { describe, expect, it } from "bun:test";
import { getStaticSecurityHeaders } from "./static-headers.js";

const headers = (isProduction: boolean) =>
  Object.fromEntries(getStaticSecurityHeaders(isProduction).map(({ key, value }) => [key, value]));

describe("getStaticSecurityHeaders", () => {
  it("refuses frames and content type guessing", () => {
    expect(headers(false)).toMatchObject({ "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff" });
  });

  it("asks for HTTPS only in production, and not for subdomains", () => {
    expect(headers(false)["Strict-Transport-Security"]).toBeUndefined();
    expect(headers(true)["Strict-Transport-Security"]).toBe("max-age=31536000");
  });
});
