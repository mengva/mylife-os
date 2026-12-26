import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationCreateLearning,
    ZodValidationLearningById,
    ZodValidationLearningOverview,
    ZodValidationListLearning,
    ZodValidationUpdateLearning,
} from "@workspace/shared/schema/personal-growth";
import { personalGrowthSuccess, runPersonalGrowth, toPersonalGrowthActor } from "../../personal-growth.utils";
import { LearningServices as Services } from "../learning.services";

export class tRPCLearningController {
    static list(ctx: MyContext, input: ZodValidationListLearning) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, () => Services.list(actor, input));
    }

    static overview(ctx: MyContext, input: ZodValidationLearningOverview) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, () => Services.overview(actor, input));
    }

    static create(ctx: MyContext, input: ZodValidationCreateLearning) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, async () =>
            personalGrowthSuccess(actor, "learningCreated", await Services.create(actor, input))
        );
    }

    static update(ctx: MyContext, input: ZodValidationUpdateLearning) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, async () =>
            personalGrowthSuccess(actor, "learningUpdated", await Services.update(actor, input))
        );
    }

    static remove(ctx: MyContext, input: ZodValidationLearningById) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, async () =>
            personalGrowthSuccess(actor, "learningDeleted", await Services.remove(actor, input.id))
        );
    }
}
