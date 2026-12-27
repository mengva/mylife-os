import { afterEach, describe, expect, it } from "bun:test";
import { isPublicRegistrationOpen } from "./config.env";
import { assertProductionHttpsUrl } from "./config.secureEnv";

const initialPublicRegistration = process.env.PUBLIC_REGISTRATION;
const initialNodeEnv = process.env.NODE_ENV;
const setNodeEnv = (value: string | undefined) => Reflect.set(process.env, "NODE_ENV", value);

afterEach(() => {
    if (initialPublicRegistration === undefined) delete process.env.PUBLIC_REGISTRATION;
    else process.env.PUBLIC_REGISTRATION = initialPublicRegistration;
    setNodeEnv(initialNodeEnv);
});

describe("public registration configuration", () => {
    it.each(["production", "test"])("is closed in %s unless an operator explicitly enables it", (nodeEnv) => {
        setNodeEnv(nodeEnv);
        delete process.env.PUBLIC_REGISTRATION;
        expect(isPublicRegistrationOpen()).toBe(false);

        // An empty value is the same as no value
        process.env.PUBLIC_REGISTRATION = "";
        expect(isPublicRegistrationOpen()).toBe(false);

        process.env.PUBLIC_REGISTRATION = "true";
        expect(isPublicRegistrationOpen()).toBe(true);
    });

    it("is open in development unless it is turned off", () => {
        setNodeEnv("development");
        delete process.env.PUBLIC_REGISTRATION;
        expect(isPublicRegistrationOpen()).toBe(true);

        process.env.PUBLIC_REGISTRATION = "false";
        expect(isPublicRegistrationOpen()).toBe(false);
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
