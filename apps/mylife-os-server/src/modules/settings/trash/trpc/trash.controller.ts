import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationListTrash, ZodValidationTrashItemById } from "@workspace/shared/schema/settings";
import { runSettings, settingsSuccess, toSettingsActor } from "../../settings.utils";
import { TrashServices as Services } from "../trash.services";

export class tRPCTrashController {
    static list(ctx: MyContext, input: ZodValidationListTrash) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, () => Services.list(actor, input));
    }

    static restore(ctx: MyContext, input: ZodValidationTrashItemById) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, async () => settingsSuccess(actor, "trashRestored", await Services.restore(actor, input.id)));
    }

    static deleteForever(ctx: MyContext, input: ZodValidationTrashItemById) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, async () =>
            settingsSuccess(actor, "trashDeletedForever", await Services.deleteForever(actor, input.id))
        );
    }

    static empty(ctx: MyContext) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, async () => settingsSuccess(actor, "trashEmptied", await Services.empty(actor)));
    }
}
