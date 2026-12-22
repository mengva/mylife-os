import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationActivityHistoryById,
    ZodValidationListActivityHistory,
} from "@/server/packages/schema/settings";
import { runSettings, toSettingsActor } from "../../settings.utils";
import { ActivityHistoryServices as Services } from "../activity-history.services";

export class tRPCActivityHistoryController {
    static list(ctx: MyContext, input: ZodValidationListActivityHistory) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, () => Services.list(actor, input));
    }

    static get(ctx: MyContext, input: ZodValidationActivityHistoryById) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, () => Services.get(actor, input.id));
    }

    static entities(ctx: MyContext) {
        const actor = toSettingsActor(ctx);
        return runSettings(actor, () => Services.entities(actor));
    }
}
