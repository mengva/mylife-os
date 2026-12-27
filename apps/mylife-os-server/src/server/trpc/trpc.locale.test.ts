import { describe, expect, it } from "bun:test";
import { Hono } from "hono";
import type { AppEnv } from "./trpc.context";
import { LOCALES, UUID_LABEL_KEYS, getUuidValidationLabel, resolveLocale, type Locale } from "@workspace/shared/locale/common";

await import("@/server/config/config.env");

const [{ getLocale }, { MailServices }, { getAuthSignInValidation, getAuthRegisterValidation }, { getAdminUsersValidation }, { getAuthErrorMessage }] = await Promise.all([
    import("./trpc.context"),
    import("@/server/lib/mail"),
    import("@workspace/shared/schema/auth"),
    import("@workspace/shared/schema/admin"),
    import("@/server/locales/auth/locale.auth.login"),
]);

/** The language the API picks for a request with these headers. */
const localeFor = async (headers: Record<string, string>) => {
    const app = new Hono<AppEnv>();
    app.all("*", (c) => c.text(getLocale(c)));
    return (await app.request("/", { headers })).text();
};

describe("language of a request", () => {
    it("is the one the web app sends", async () => {
        for (const locale of LOCALES) expect(await localeFor({ "x-locale": locale, "accept-language": "en-US" })).toBe(locale);
    });

    it("is the browser's first supported language otherwise", async () => {
        expect(await localeFor({ "accept-language": "th-TH,th;q=0.9,en;q=0.8" })).toBe("th");
        expect(await localeFor({ "accept-language": "zh-CN,zh;q=0.9,en;q=0.8" })).toBe("zh");
        expect(await localeFor({ "accept-language": "lo-LA,lo;q=0.9,th;q=0.8" })).toBe("lo");
        expect(await localeFor({ "accept-language": "fr-FR, zh;q=0.5" })).toBe("zh");
        expect(await localeFor({ "accept-language": "ZH-hans-CN" })).toBe("zh");
    });

    it("does not take a region or a part of a word for a language", () => {
        expect(resolveLocale("fr-TH")).toBe("en");
        expect(resolveLocale("en-TH,th;q=0.9")).toBe("en");
        expect(resolveLocale("tho,zhx,log")).toBe("en");
    });

    it("is English for an unknown or missing language", async () => {
        expect(await localeFor({})).toBe("en");
        expect(await localeFor({ "accept-language": "ja-JP" })).toBe("en");
        for (const value of [undefined, null, "", "*", ",;-"]) expect(resolveLocale(value)).toBe("en");
    });
});

describe("Thai and Chinese texts", () => {
    const firstIssue = (locale: Locale) =>
        getAuthSignInValidation(locale).zodValidationSignIn.safeParse({ email: "user@example.test", password: "" }).error?.issues[0]?.message;

    it("reach the form validation", () => {
        expect(firstIssue("th")).toBe("กรุณาระบุรหัสผ่าน");
        expect(firstIssue("zh")).toBe("密码不能为空");
    });

    it("reach the register and admin schemas", () => {
        for (const [locale, pattern] of [["th", /\p{Script=Thai}/u], ["zh", /\p{Script=Han}/u]] as const) {
            const results = [getAuthRegisterValidation(locale).zodValidationRegister.safeParse({ email: "" }), getAdminUsersValidation(locale).zodValidationCreateAdminUser.safeParse({ email: "" })];
            for (const result of results) expect(result.error?.issues.find((issue) => issue.path[0] === "email")?.message).toMatch(pattern);
        }
    });

    it("fill in values", () => {
        expect(getAuthErrorMessage("th", "otpResendWait", { seconds: 30 })).toBe("กรุณารอ 30 วินาทีก่อนขอรหัส OTP ใหม่");
        expect(getAuthErrorMessage("zh", "otpResendWait", { seconds: 30 })).toBe("请等待 30 秒后再获取新的验证码。");
    });

    it("name every ID, never with the fallback word", () => {
        for (const [locale, fallback] of [["lo", "ID ລາຍການ"], ["th", "รหัสรายการ"], ["zh", "项目 ID"]] as const)
            // In Thai a transaction is called "รายการ" itself.
            expect(UUID_LABEL_KEYS.filter((key) => getUuidValidationLabel(locale, key) === fallback)).toEqual((locale === "th" ? ["transactionId"] : []) as never);
    });

    it("are used for the whole email", () => {
        for (const [locale, subject, expires] of [
            ["th", "MyLife OS: รหัสเข้าสู่ระบบของคุณ", "รหัสนี้จะหมดอายุใน 5 นาที"],
            ["zh", "MyLife OS：您的登录验证码", "此验证码将在 5 分钟后过期。"],
        ] as const) {
            const mail = MailServices.authCodeEmail({ kind: "signInCode", to: "user@example.test", code: "123456", ttlSeconds: 300, locale });
            expect(mail.subject).toBe(subject);
            expect(mail.html).toContain(`<html lang="${locale}">`);
            expect(mail.html).toContain(expires);
            expect(mail.html).toContain("123456");
            expect(mail.html).not.toContain("{minutes}");
        }
    });
});
