import { afterEach, describe, expect, it } from "bun:test";
import { isPublicRegistrationOpen } from "./config.env";
import { assertProductionHttpsUrl } from "./config.secureEnv";

const initialPublicRegistration = process.env.PUBLIC_REGISTRATION;

afterEach(() => {
    if (initialPublicRegistration === undefined) delete process.env.PUBLIC_REGISTRATION;
    else process.env.PUBLIC_REGISTRATION = initialPublicRegistration;
});

describe("public registration configuration", () => {
    it("is closed unless an operator explicitly enables it", () => {
        delete process.env.PUBLIC_REGISTRATION;
        expect(isPublicRegistrationOpen()).toBe(false);

        process.env.PUBLIC_REGISTRATION = "true";
        expect(isPublicRegistrationOpen()).toBe(true);
    });
});

describe("production origins", () => {
    it("rejects clear-text API and CORS origins", () => {
        expect(() => assertProductionHttpsUrl("API_ORIGIN", "http://api.example.test")).toThrow(
            "API_ORIGIN must use https in production"
        );
        expect(() => assertProductionHttpsUrl("CORS_ORIGIN", "http://app.example.test")).toThrow(
            "CORS_ORIGIN must use https in production"
        );
    });

    it("accepts HTTPS origins", () => {
        expect(() => assertProductionHttpsUrl("API_ORIGIN", "https://api.example.test")).not.toThrow();
    });
});
