import { afterEach, describe, expect, it } from "bun:test";

await import("@/server/config/config.env");
const { getMailSummary, maskDatabaseUrl } = await import("./server.banner");

const URL_WITH_SECRETS = "postgresql://bob:s3cret@db.example.com:5432/life?schema=public&host=db2.example.com";

describe("startup banner: database URL", () => {
    it("hides only the password in development", () => {
        const shown = maskDatabaseUrl(URL_WITH_SECRETS, false);
        expect(shown).toContain("bob:••••@db.example.com:5432/life");
        expect(shown).not.toContain("s3cret");
    });

    it("hides the host, port and password in production", () => {
        expect(maskDatabaseUrl(URL_WITH_SECRETS, true)).toBe("postgresql://bob:••••@••••/life");
        expect(maskDatabaseUrl("postgresql://db.example.com/life", true)).toBe("postgresql://••••/life");
    });

    it("prints nothing of a URL it cannot read in production", () => {
        expect(maskDatabaseUrl("host=db.example.com password=s3cret", true)).toBe("configured");
        expect(maskDatabaseUrl("", true)).toBe("not set");
    });
});

describe("startup banner: mail", () => {
    const saved = { address: process.env.EMAIL_ADDRESS, password: process.env.EMAIL_PASSWORD };
    const put = (key: string, value: string | undefined) => {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
    };
    afterEach(() => {
        put("EMAIL_ADDRESS", saved.address);
        put("EMAIL_PASSWORD", saved.password);
    });

    it("shows the address in development only", () => {
        put("EMAIL_ADDRESS", "sender@example.com");
        put("EMAIL_PASSWORD", "app-password");
        expect(getMailSummary(false)).toBe("smtp (sender@example.com)");
        expect(getMailSummary(true)).toBe("smtp (configured)");
    });
});
