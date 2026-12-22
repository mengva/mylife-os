import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationExportBackup } from "@/server/packages/schema/settings";
import { runSettings, settingsSuccess, toSettingsActor } from "../../settings.utils";
import { BackupServices as Services } from "../backup.services";

export class tRPCBackupController {
    static summary(ctx: MyContext) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, () => Services.summary(actor));
    }

    static export(ctx: MyContext, input: ZodValidationExportBackup) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, async () =>
            settingsSuccess(actor, "backupExported", await Services.export(actor, input))
        );
    }
}
