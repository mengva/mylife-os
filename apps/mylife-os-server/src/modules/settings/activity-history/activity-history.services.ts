import type { Prisma } from "@/server/generated/client";
import type { ZodValidationListActivityHistory } from "@/server/packages/schema/settings";
import { settingsError, type SettingsActor } from "../settings.utils";
import {
    ActivityHistoryRepository as Repo,
    type AuditLogDetailRow,
    type AuditLogListRow,
} from "./activity-history.repository";
import type { ActivityHistoryDetailDto, ActivityHistoryItemDto, ActivityHistoryPageDto } from "./activity-history.type";

const toItemDto = (row: AuditLogListRow): ActivityHistoryItemDto => ({
    id: row.id,
    action: row.action,
    entity: row.entity,
    entityId: row.entityId,
    description: row.description,
    changedFields: row.changedFields,
    createdAt: row.createdAt.toISOString(),
});

/** Audit JSON columns are written as objects; anything else is shown as no data. */
const toRecord = (value: Prisma.JsonValue | null): Record<string, unknown> | null =>
    value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

const toDetailDto = (row: AuditLogDetailRow): ActivityHistoryDetailDto => ({
    ...toItemDto(row),
    oldData: toRecord(row.oldData),
    newData: toRecord(row.newData),
    ipAddress: row.ipAddress,
    userAgent: row.userAgent,
});

export class ActivityHistoryServices {
    static async list(actor: SettingsActor, input: ZodValidationListActivityHistory): Promise<ActivityHistoryPageDto> {
        const { totalCount, rows } = await Repo.findPage(actor.userId, input);
        const pageCount = Math.max(1, Math.ceil(totalCount / input.limit));
        const currentPage = input.page;
        return {
            meta: {
                currentPage,
                pageCount,
                totalCount,
                previousPage: currentPage > 1 ? currentPage - 1 : null,
                nextPage: currentPage < pageCount ? currentPage + 1 : null,
            },
            result: rows.map(toItemDto),
        };
    }

    static async get(actor: SettingsActor, id: string): Promise<ActivityHistoryDetailDto> {
        const row = await Repo.findById(actor.userId, id);
        if (!row) return settingsError(actor, "auditLogNotFound", "NOT_FOUND");
        return toDetailDto(row);
    }

    static entities(actor: SettingsActor): Promise<string[]> {
        return Repo.findEntities(actor.userId);
    }
}
