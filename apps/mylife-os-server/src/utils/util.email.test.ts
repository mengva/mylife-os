import { expect, it } from "bun:test";

// Read by EmailHelper; loads the test settings first.
await import("@/server/config/config.env");
const { EmailHelper, MAIL_TIME_LIMITS } = await import("./util.email");

it("a mail service that does not answer is given up after seconds, not minutes", () => {
    const options = EmailHelper.transporter().options as Record<string, unknown>;
    expect(options).toMatchObject(MAIL_TIME_LIMITS);
    // Without these names the package waits up to 10 minutes.
    expect(Object.keys(MAIL_TIME_LIMITS).sort()).toEqual(["connectionTimeout", "dnsTimeout", "greetingTimeout", "socketTimeout"]);
    for (const limit of Object.values(MAIL_TIME_LIMITS)) {
        expect(limit).toBeGreaterThan(0);
        expect(limit).toBeLessThanOrEqual(15_000);
    }
});
