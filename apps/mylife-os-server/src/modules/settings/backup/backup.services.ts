import { PROJECT_NAME } from "@workspace/shared/schema/common";
import {
    BACKUP_FORMAT_VERSION,
    type BackupSectionValue,
    type ZodValidationExportBackup,
} from "@workspace/shared/schema/settings";
import type { SettingsActor } from "../settings.utils";
import { BackupRepository as Repo } from "./backup.repository";
import type { BackupExportDto, BackupSummaryDto } from "./backup.type";

const readers: Record<BackupSectionValue, (userId: string) => Promise<unknown>> = {
    profile: Repo.readProfile,
    dailyLife: Repo.readDailyLife,
    personalGrowth: Repo.readPersonalGrowth,
    finance: Repo.readFinance,
    music: Repo.readMusic,
};

/**
 * Plain JSON copy: BigInt (file sizes) -> string; Date and Decimal (finance amounts) use their toJSON, a string.
 * Keeps the download file valid JSON and avoids transformer-specific types on the wire.
 */
const toJsonSafe = (value: unknown): unknown =>
    JSON.parse(JSON.stringify(value, (_key, v: unknown) => (typeof v === "bigint" ? v.toString() : v)));

export class BackupServices {
    static summary(actor: SettingsActor): Promise<BackupSummaryDto> {
        return Repo.countAll(actor.userId);
    }

    static async export(actor: SettingsActor, input: ZodValidationExportBackup): Promise<BackupExportDto> {
        const entries = await Promise.all(
            input.sections.map(async (section) => [section, toJsonSafe(await readers[section](actor.userId))] as const)
        );
        return {
            app: PROJECT_NAME,
            version: BACKUP_FORMAT_VERSION,
            exportedAt: new Date().toISOString(),
            sections: Object.fromEntries(entries),
        };
    }
}
