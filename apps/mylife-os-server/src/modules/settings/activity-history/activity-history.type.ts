import type { AuditAction } from "@/server/generated/client";

// Activity-history DTOs. Timestamps are ISO strings.

export interface ActivityHistoryItemDto {
    id: string;
    action: AuditAction;
    entity: string;
    entityId: string;
    description: string | null;
    changedFields: string[];
    createdAt: string;
}

export interface ActivityHistoryDetailDto extends ActivityHistoryItemDto {
    oldData: Record<string, unknown> | null;
    newData: Record<string, unknown> | null;
    ipAddress: string | null;
    userAgent: string | null;
}

export interface ActivityHistoryPageMetaDto {
    currentPage: number;
    pageCount: number;
    totalCount: number;
    previousPage: number | null;
    nextPage: number | null;
}

export interface ActivityHistoryPageDto {
    meta: ActivityHistoryPageMetaDto;
    result: ActivityHistoryItemDto[];
}
