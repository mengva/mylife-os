import type { UserRole } from "@/server/generated/client";

// Profile DTOs. Dates are "YYYY-MM-DD", timestamps ISO strings.

export interface ProfileDto {
    id: string;
    email: string;
    phone: string;
    role: UserRole;
    firstName: string;
    lastName: string;
    englishFirstName: string | null;
    englishLastName: string | null;
    nationality: string | null;
    ethnicGroup: string | null;
    religion: string | null;
    countryName: string | null;
    provinceName: string | null;
    districtName: string | null;
    villageName: string | null;
    dateOfBirth: string | null;
    gender: string | null;
    bio: string | null;
    avatar: string | null;
    memberSince: string;
}

export interface ProfileSecurityDto {
    activeSessions: number;
    trustedDevices: number;
    lastSignInAt: string | null;
}

/** A device that can sign in without a code. */
export interface ProfileDeviceDto {
    id: string;
    /** For example "Chrome" and "Mac", or null when unknown. */
    browser: string | null;
    system: string | null;
    lastUsedAt: string | null;
    /** The device that asks. */
    isCurrent: boolean;
}

export interface ProfileOverviewDto {
    profile: ProfileDto;
    security: ProfileSecurityDto;
}
