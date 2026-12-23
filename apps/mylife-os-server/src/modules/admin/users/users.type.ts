import type { UserRole } from "@/server/generated/client";

// Admin user-management DTOs. Timestamps are ISO strings.
// Only account metadata: no password, tokens or personal content (journal, finance, chat).

export interface AdminUserItemDto {
    id: string;
    email: string;
    phone: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    isActive: boolean;
    createdAt: string;
    /** Last time any of the user's sessions was used, or null. */
    lastActiveAt: string | null;
    /** Sessions that are not revoked and not expired. */
    activeSessionCount: number;
}

/** Returned after creating a user (never the password). */
export interface AdminUserCreatedDto {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    role: UserRole;
    isActive: boolean;
}

export interface AdminUsersPageMetaDto {
    currentPage: number;
    pageCount: number;
    totalCount: number;
    previousPage: number | null;
    nextPage: number | null;
}

export interface AdminUsersPageDto {
    meta: AdminUsersPageMetaDto;
    result: AdminUserItemDto[];
}
