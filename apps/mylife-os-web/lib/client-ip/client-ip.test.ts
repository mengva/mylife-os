import { describe, expect, it } from "bun:test";
import { WEB_CLIENT_IP_HEADER, WEB_PROXY_SECRET_HEADER } from "@workspace/shared/utils/util.clientIp";
import { withClientIp } from "./client-ip";

const SECRET = "web-proxy-secret-used-only-by-this-test-0000";

const forward = (headers: Record<string, string>, env: { secret?: string; trustProxy?: string } = { secret: SECRET, trustProxy: "1" }) => {
  const result = withClientIp(new Headers(headers), env);
  return { ip: result.get(WEB_CLIENT_IP_HEADER), secret: result.get(WEB_PROXY_SECRET_HEADER) };
};

describe("withClientIp", () => {
  it("sends the visitor's IP with the secret", () => {
    expect(forward({ "x-forwarded-for": "203.0.113.7" })).toEqual({ ip: "203.0.113.7", secret: SECRET });
  });

  it("reads only the entries written by trusted proxies", () => {
    expect(forward({ "x-forwarded-for": "6.6.6.6, 203.0.113.7" }).ip).toBe("203.0.113.7");
    expect(forward({ "x-forwarded-for": "6.6.6.6, 203.0.113.7, 172.16.0.1" }, { secret: SECRET, trustProxy: "2" }).ip).toBe("203.0.113.7");
    expect(forward({ "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "6.6.6.6" }, { secret: SECRET, trustProxy: "cloudflare" }).ip).toBe("203.0.113.7");
  });

  it("replaces values the visitor sent", () => {
    expect(
      forward({ [WEB_CLIENT_IP_HEADER]: "6.6.6.6", [WEB_PROXY_SECRET_HEADER]: "guess", "x-forwarded-for": "203.0.113.7" }),
    ).toEqual({ ip: "203.0.113.7", secret: SECRET });
  });

  it("sends nothing, and drops the visitor's values, when it cannot know the IP", () => {
    const forged = { [WEB_CLIENT_IP_HEADER]: "6.6.6.6", [WEB_PROXY_SECRET_HEADER]: "guess", "x-forwarded-for": "203.0.113.7" };
    const nothing = { ip: null, secret: null };
    expect(forward(forged, { trustProxy: "1" })).toEqual(nothing);
    expect(forward(forged, { secret: SECRET })).toEqual(nothing);
    expect(forward(forged, { secret: SECRET, trustProxy: "false" })).toEqual(nothing);
    expect(forward(forged, { secret: SECRET, trustProxy: "typo" })).toEqual(nothing);
    expect(forward(forged, { secret: SECRET, trustProxy: "2" })).toEqual(nothing); // skipped a proxy
  });

  it("keeps every other header", () => {
    const result = withClientIp(new Headers({ cookie: "a=b", "x-signature": "s", "x-forwarded-for": "203.0.113.7" }), { secret: SECRET, trustProxy: "1" });
    expect(result.get("cookie")).toBe("a=b");
    expect(result.get("x-signature")).toBe("s");
    expect(result.get("x-forwarded-for")).toBe("203.0.113.7");
  });
});
