import { describe, expect, it } from "bun:test";
import { parseApiPrefix } from "./api.constants";

describe("parseApiPrefix", () => {
    it("is API_PREFIX of the settings (/api/v1 in tests) when it is given nothing", () => {
        for (const value of [undefined, "", "  "]) expect(parseApiPrefix(value)).toBe("/api/v1");
    });

    it("takes the version that is set, with or without a slash at the end", () => {
        expect(parseApiPrefix("/api/v1")).toBe("/api/v1");
        expect(parseApiPrefix(" /api/v1/ ")).toBe("/api/v1");
        expect(parseApiPrefix("/api/v12")).toBe("/api/v12");
    });

    it("stops the server at startup for anything else", () => {
        for (const value of ["/", "api/v1", "/api", "/v1", "/api/v0", "/api/v1/auth", "/api/v1//", "/trpc", "https://api.example.test/api/v1"]) {
            expect(() => parseApiPrefix(value)).toThrow("API_PREFIX");
        }
    });
});
