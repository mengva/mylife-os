import { describe, expect, it } from "bun:test";
import { toRateLimitIp } from "./util.rateLimitIp";

describe("toRateLimitIp", () => {
    it("keeps an IPv4 address, also when it is written as IPv6", () => {
        expect(toRateLimitIp("203.0.113.7")).toBe("203.0.113.7");
        expect(toRateLimitIp("::ffff:203.0.113.7")).toBe("203.0.113.7");
        expect(toRateLimitIp("::FFFF:cb00:7107")).toBe("203.0.113.7");
    });

    it("counts one IPv6 network (/64) as one client", () => {
        const network = "2001:db8:1:2::/64";
        for (const ip of ["2001:db8:1:2::1", "2001:db8:1:2:ffff:ffff:ffff:ffff", "2001:0DB8:0001:0002:0:0:0:9", "2001:db8:1:2::1%eth0"]) {
            expect(toRateLimitIp(ip)).toBe(network);
        }
    });

    it("keeps different IPv6 networks apart", () => {
        expect(toRateLimitIp("2001:db8:1:3::1")).toBe("2001:db8:1:3::/64");
        expect(toRateLimitIp("2001:db8::1")).toBe("2001:db8:0:0::/64");
        expect(toRateLimitIp("::1")).toBe("0:0:0:0::/64");
    });

    it("returns anything else unchanged", () => {
        expect(toRateLimitIp("unknown")).toBe("unknown");
        expect(toRateLimitIp("")).toBe("");
    });
});
