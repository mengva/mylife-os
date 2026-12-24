import type { z } from "zod";
import type { zodValidationUserEnum } from "@workspace/shared/schema/common";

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

// Lives in the shared package: shared code must never import from an app.
export type { FileDto } from "@workspace/shared/utils/util.secureFile";