import { describe, expect, it } from "bun:test";
import { getStaticSecurityHeaders } from "./static-headers.js";

const headers = (isProduction: boolean) =>
  Object.fromEntries(getStaticSecurityHeaders(isProduction).map(({ key, value }) => [key, value]));

describe("getStaticSecurityHeaders", () => {
  it("refuses frames and content type guessing", () => {
    expect(headers(false)).toMatchObject({ "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff" });
  });

  it("lets only our own pages use the camera, and nobody the microphone or the location", () => {
    expect(headers(true)["Permissions-Policy"]).toBe("camera=(self), microphone=(), geolocation=()");
  });

  it("asks for HTTPS only in production, and not for subdomains", () => {
    expect(headers(false)["Strict-Transport-Security"]).toBeUndefined();
    expect(headers(true)["Strict-Transport-Security"]).toBe("max-age=31536000");
  });
});
