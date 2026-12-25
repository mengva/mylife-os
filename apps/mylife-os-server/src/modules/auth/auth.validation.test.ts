import { describe, expect, it } from "bun:test";

// Loads the shared settings before the shared schemas read process.env (same as server.ts).
await import("@/server/config/config.env");

const [{ getAuthSignInValidation, getAuthRegisterValidation, zodValidationServerResetPassword }, { getAdminUsersValidation }, { getValidationMessage }] =
    await Promise.all([
        import("@workspace/shared/schema/auth"),
        import("@workspace/shared/schema/admin"),
        import("@workspace/shared/locale/auth"),
    ]);

const signIn = (password: string, locale: "en" | "lo" = "en") =>
    getAuthSignInValidation(locale).zodValidationSignIn.safeParse({ email: "user@example.test", password });

/** The messages a schema gives for the `password` field. */
const passwordIssues = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
    (result.error?.issues ?? []).filter((issue) => issue.path[0] === "password").map((issue) => issue.message);

describe("sign-in password", () => {
    it("accepts a password created under the older 6-character rule", () => {
        expect(signIn("Abc123").success).toBe(true);
        expect(signIn("Str0ng!pass").success).toBe(true);
    });

    it("accepts a password created under the older 128-character limit", () => {
        expect(signIn("a".repeat(128)).success).toBe(true);
    });

    it("refuses an empty password in the request's language", () => {
        expect(passwordIssues(signIn("", "lo"))).toEqual([getValidationMessage("lo", "required", { label: "ລະຫັດຜ່ານ" })]);
    });

    it("refuses a password over 128 characters, so nobody can make bcrypt read a huge text", () => {
        expect(passwordIssues(signIn("a".repeat(129)))).toEqual([getValidationMessage("en", "tooLong", { label: "Password" })]);
    });
});

describe("new password", () => {
    const tooShort = getValidationMessage("en", "minLength", { label: "Password", min: 12 });
    const passwords = { password: "Str0ng!pass", confirmPassword: "Str0ng!pass" };

    it("still needs 12 characters on register, reset and admin create", () => {
        expect(passwordIssues(getAuthRegisterValidation("en").zodValidationRegister.safeParse(passwords))).toContain(tooShort);
        expect(passwordIssues(zodValidationServerResetPassword.safeParse(passwords))).toContain(tooShort);
        expect(passwordIssues(getAdminUsersValidation("en").zodValidationCreateAdminUser.safeParse(passwords))).toContain(tooShort);
    });

    it("explains the 12-character rule in Lao and refuses more than 72 bytes", () => {
        const lao = getAuthRegisterValidation("lo").zodValidationRegister;
        expect(passwordIssues(lao.safeParse(passwords))).toContain(getValidationMessage("lo", "minLength", { label: "ລະຫັດຜ່ານ", min: 12 }));
        expect(passwordIssues(lao.safeParse({ password: "ກ".repeat(25) }))).toEqual([getValidationMessage("lo", "tooLong", { label: "ລະຫັດຜ່ານ" })]);
    });

    it("accepts 12 to 72 characters", () => {
        const register = getAuthRegisterValidation("en").zodValidationRegister;
        for (const [length, ok] of [[11, false], [12, true], [72, true], [73, false]] as const) {
            expect(passwordIssues(register.safeParse({ password: "a".repeat(length) })).length === 0).toBe(ok);
        }
    });
});
