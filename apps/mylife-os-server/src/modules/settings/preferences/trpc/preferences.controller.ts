import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationUpdatePreferences } from "@workspace/shared/schema/settings";
import { runSettings, settingsSuccess, toSettingsActor } from "../../settings.utils";
import { PreferencesServices as Services } from "../preferences.services";

export class tRPCPreferencesController {
    static get(ctx: MyContext) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, () => Services.get(actor));
    }

    static update(ctx: MyContext, input: ZodValidationUpdatePreferences) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, async () =>
            settingsSuccess(actor, "preferencesUpdated", await Services.update(actor, input))
        );
    }
}
