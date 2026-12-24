import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationCreateGoal,
    ZodValidationGoalById,
    ZodValidationListGoals,
    ZodValidationUpdateGoal,
    ZodValidationUpdateGoalProgress,
} from "@workspace/shared/schema/personal-growth";
import { personalGrowthSuccess, runPersonalGrowth, toPersonalGrowthActor } from "../../personal-growth.utils";
import { GoalsServices as Services } from "../goals.services";

export class tRPCGoalsController {
    static list(ctx: MyContext, input: ZodValidationListGoals) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, () => Services.list(actor, input));
    }

    static get(ctx: MyContext, input: ZodValidationGoalById) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, () => Services.get(actor, input.id));
    }

    static create(ctx: MyContext, input: ZodValidationCreateGoal) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, async () =>
            personalGrowthSuccess(actor, "goalCreated", await Services.create(actor, input))
        );
    }

    static update(ctx: MyContext, input: ZodValidationUpdateGoal) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, async () =>
            personalGrowthSuccess(actor, "goalUpdated", await Services.update(actor, input))
        );
    }

    static updateProgress(ctx: MyContext, input: ZodValidationUpdateGoalProgress) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, async () =>
            personalGrowthSuccess(actor, "goalProgressSaved", await Services.updateProgress(actor, input))
        );
    }

    static remove(ctx: MyContext, input: ZodValidationGoalById) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, async () =>
            personalGrowthSuccess(actor, "goalDeleted", await Services.remove(actor, input.id))
        );
    }
}
