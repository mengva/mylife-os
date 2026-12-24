import type { BackupSectionValue } from "@workspace/shared/schema/settings";

// Backup DTOs.

/** Number of records in each section. */
export type BackupSummaryDto = Record<BackupSectionValue, number>;

/** JSON-safe export: BigInt amounts become strings, dates ISO strings. */
export interface BackupExportDto {
    app: string;
    version: number;
    exportedAt: string;
    sections: Partial<Record<BackupSectionValue, unknown>>;
}
