import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationUpdateProfile } from "@/server/packages/schema/settings";
import { runSettings, settingsSuccess, toSettingsActor } from "../../settings.utils";
import { ProfileServices as Services } from "../profile.services";

export class tRPCProfileController {
    static get(ctx: MyContext) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, () => Services.get(actor));
    }

    static update(ctx: MyContext, input: ZodValidationUpdateProfile) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, async () =>
            settingsSuccess(actor, "profileUpdated", await Services.update(actor, input))
        );
    }
}
