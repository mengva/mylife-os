import type { z } from "zod";
import type { zodValidationUserEnum } from "@/server/packages/schema/common";

// Inferred from the shared Zod enum (single source of truth).
export type UserRoleDto = z.infer<typeof zodValidationUserEnum>;

export interface FilterDto {
    page: number;
    limit: number
}

export interface PaginationFilterDto {
    total: number;
    page: number;
    totalPage: number;
    limit: number;
}

export interface ServerResponseDto {
    success: boolean;
    message: string;
    data: Object;
}

export interface FileDto {
    fileData: string; // base64 string
    fileName: string;
    fileType: string;
    size: number; // in bytes
}