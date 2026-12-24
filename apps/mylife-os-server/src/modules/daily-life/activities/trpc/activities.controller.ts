import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationActivityById,
    ZodValidationCreateActivity,
    ZodValidationCreateActivityCategory,
    ZodValidationListActivities,
    ZodValidationToggleActivity,
    ZodValidationUpdateActivity,
} from "@workspace/shared/schema/daily-life";
import { dailyLifeSuccess, runDailyLife, toDailyLifeActor } from "../../daily-life.utils";
import { ActivitiesServices as Services } from "../activities.services";

export class tRPCActivitiesController {
    static list(ctx: MyContext, input: ZodValidationListActivities) {
        const actor = toDailyLifeActor(ctx);
        return runDailyLife(actor, () => Services.list(actor, input));
    }

    static create(ctx: MyContext, input: ZodValidationCreateActivity) {
        const actor = toDailyLifeActor(ctx);
        return runDailyLife(actor, async () =>
            dailyLifeSuccess(actor, "activityCreated", await Services.create(actor, input))
        );
    }

    static update(ctx: MyContext, input: ZodValidationUpdateActivity) {
        const actor = toDailyLifeActor(ctx);
        return runDailyLife(actor, async () =>
            dailyLifeSuccess(actor, "activityUpdated", await Services.update(actor, input))
        );
    }

    static toggle(ctx: MyContext, input: ZodValidationToggleActivity) {
        const actor = toDailyLifeActor(ctx);
        return runDailyLife(actor, async () =>
            dailyLifeSuccess(
                actor,
                input.isCompleted ? "activityCompleted" : "activityReopened",
                await Services.toggle(actor, input)
            )
        );
    }

    static remove(ctx: MyContext, input: ZodValidationActivityById) {
        const actor = toDailyLifeActor(ctx);
        return runDailyLife(actor, async () =>
            dailyLifeSuccess(actor, "activityDeleted", await Services.remove(actor, input.id))
        );
    }

    static listCategories(ctx: MyContext) {
        const actor = toDailyLifeActor(ctx);
        return runDailyLife(actor, () => Services.listCategories(actor));
    }

    static createCategory(ctx: MyContext, input: ZodValidationCreateActivityCategory) {
        const actor = toDailyLifeActor(ctx);
        return runDailyLife(actor, async () =>
            dailyLifeSuccess(actor, "categoryCreated", await Services.createCategory(actor, input))
        );
    }
}
