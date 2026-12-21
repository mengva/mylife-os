import type { z } from "zod";
import type {
    ZodValidationFile,
    ZodValidationFilter,
    zodValidationUserEnum,
} from "@/server/packages/schema/common";

// Types inferred from the shared Zod schemas (single source of truth).
export type UserRoleDto = z.infer<typeof zodValidationUserEnum>;
export type FilterDto = ZodValidationFilter;
export type FileDto = ZodValidationFile;

// Response shapes (no shared schema yet).

export interface PaginationFilterDto {
    total: number;
    page: number;
    totalPage: number;
    limit: number;
}

export interface ServerResponseDto<T extends object = Record<string, unknown>> {
    success: boolean;
    message: string;
    data: T;
}
