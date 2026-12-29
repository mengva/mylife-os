import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationSetAvatar, ZodValidationUpdateProfile } from "@workspace/shared/schema/settings";
import { runSettings, settingsSuccess, toSettingsActor } from "../../settings.utils";
import { ProfileServices as Services } from "../profile.services";

export class tRPCProfileController {
    static get(ctx: MyContext) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, () => Services.get(actor));
    }

    static devices(ctx: MyContext) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, () => Services.devices(actor, ctx.userInfo.deviceId));
    }

    static update(ctx: MyContext, input: ZodValidationUpdateProfile) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, async () =>
            settingsSuccess(actor, "profileUpdated", await Services.update(actor, input))
        );
    }

    static setAvatar(ctx: MyContext, input: ZodValidationSetAvatar) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, async () =>
            settingsSuccess(actor, input.assetId ? "avatarUpdated" : "avatarRemoved", await Services.setAvatar(actor, input))
        );
    }
}
