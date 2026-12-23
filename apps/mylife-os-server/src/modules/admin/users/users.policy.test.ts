// Loads .env before the shared schema reads process.env (same as server.ts)
import "@/server/config/config.env";
import { describe, expect, it } from "bun:test";
import { can, canManageRole, PERMISSIONS, type Permission, type UserRoleValue } from "@/server/packages/schema/auth";
import { checkCanAssignRole, checkCanCreateWithRole, checkCanManage } from "./users.policy";

const ROLE_MATRIX: Record<UserRoleValue, Permission[]> = {
    USER: [],
    ADMIN: ["user:read", "user:create", "user:update-status", "user:revoke-sessions"],
    SUPER_ADMIN: [...PERMISSIONS],
};

describe("can (shared role permissions)", () => {
    for (const [role, allowed] of Object.entries(ROLE_MATRIX)) {
        for (const permission of PERMISSIONS) {
            const expected = allowed.includes(permission);
            it(`${role} ${expected ? "has" : "does not have"} ${permission}`, () => {
                expect(can(role, permission)).toBe(expected);
            });
        }
    }

    it("gives no permission to an empty or unknown role", () => {
        expect(can("", "user:read")).toBe(false);
        expect(can(undefined, "user:read")).toBe(false);
        expect(can("VIEWER", "user:read")).toBe(false);
    });
});

describe("canManageRole", () => {
    it("allows only a higher role", () => {
        expect(canManageRole("SUPER_ADMIN", "ADMIN")).toBe(true);
        expect(canManageRole("SUPER_ADMIN", "USER")).toBe(true);
        expect(canManageRole("ADMIN", "USER")).toBe(true);
        expect(canManageRole("ADMIN", "ADMIN")).toBe(false);
        expect(canManageRole("ADMIN", "SUPER_ADMIN")).toBe(false);
        expect(canManageRole("SUPER_ADMIN", "SUPER_ADMIN")).toBe(false);
        expect(canManageRole("USER", "USER")).toBe(false);
    });
});

describe("checkCanManage", () => {
    const superAdmin = { userId: "sa", role: "SUPER_ADMIN" };
    const admin = { userId: "a", role: "ADMIN" };

    it("refuses acting on yourself", () => {
        expect(checkCanManage(admin, { id: "a", role: "ADMIN" })?.key).toBe("cannotManageSelf");
    });

    it("lets ADMIN manage USER only", () => {
        expect(checkCanManage(admin, { id: "u", role: "USER" })).toBeNull();
        expect(checkCanManage(admin, { id: "a2", role: "ADMIN" })?.code).toBe("FORBIDDEN");
        expect(checkCanManage(admin, { id: "sa", role: "SUPER_ADMIN" })?.code).toBe("FORBIDDEN");
    });

    it("lets SUPER_ADMIN manage ADMIN and USER, but not another SUPER_ADMIN", () => {
        expect(checkCanManage(superAdmin, { id: "a", role: "ADMIN" })).toBeNull();
        expect(checkCanManage(superAdmin, { id: "u", role: "USER" })).toBeNull();
        expect(checkCanManage(superAdmin, { id: "sa2", role: "SUPER_ADMIN" })?.code).toBe("FORBIDDEN");
    });
});

describe("checkCanAssignRole", () => {
    const superAdmin = { userId: "sa", role: "SUPER_ADMIN" };

    it("lets SUPER_ADMIN promote and demote between USER and ADMIN", () => {
        expect(checkCanAssignRole(superAdmin, { id: "u", role: "USER" }, "ADMIN")).toBeNull();
        expect(checkCanAssignRole(superAdmin, { id: "a", role: "ADMIN" }, "USER")).toBeNull();
    });

    it("never gives SUPER_ADMIN", () => {
        expect(checkCanAssignRole(superAdmin, { id: "u", role: "USER" }, "SUPER_ADMIN")?.key).toBe("cannotAssignRole");
    });

    it("does not let ADMIN give ADMIN", () => {
        expect(checkCanAssignRole({ userId: "a", role: "ADMIN" }, { id: "u", role: "USER" }, "ADMIN")?.key).toBe(
            "cannotAssignRole"
        );
    });
});

describe("checkCanCreateWithRole", () => {
    it("lets ADMIN create USER only", () => {
        const admin = { userId: "a", role: "ADMIN" };
        expect(checkCanCreateWithRole(admin, "USER")).toBeNull();
        expect(checkCanCreateWithRole(admin, "ADMIN")?.key).toBe("cannotAssignRole");
    });

    it("lets SUPER_ADMIN create ADMIN and USER, never SUPER_ADMIN", () => {
        const superAdmin = { userId: "sa", role: "SUPER_ADMIN" };
        expect(checkCanCreateWithRole(superAdmin, "ADMIN")).toBeNull();
        expect(checkCanCreateWithRole(superAdmin, "USER")).toBeNull();
        expect(checkCanCreateWithRole(superAdmin, "SUPER_ADMIN")?.key).toBe("cannotAssignRole");
    });

    it("refuses USER", () => {
        expect(checkCanCreateWithRole({ userId: "u", role: "USER" }, "USER")?.key).toBe("cannotAssignRole");
    });
});
