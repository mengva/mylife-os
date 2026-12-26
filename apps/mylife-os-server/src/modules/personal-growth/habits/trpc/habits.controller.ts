import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationCreateHabit,
    ZodValidationHabitById,
    ZodValidationHabitsOverview,
    ZodValidationSetHabitActive,
    ZodValidationToggleHabitLog,
    ZodValidationUpdateHabit,
} from "@workspace/shared/schema/personal-growth";
import { personalGrowthSuccess, runPersonalGrowth, toPersonalGrowthActor } from "../../personal-growth.utils";
import { HabitsServices as Services } from "../habits.services";

export class tRPCHabitsController {
    static overview(ctx: MyContext, input: ZodValidationHabitsOverview) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, () => Services.overview(actor, input));
    }

    static create(ctx: MyContext, input: ZodValidationCreateHabit) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, async () =>
            personalGrowthSuccess(actor, "habitCreated", await Services.create(actor, input))
        );
    }

    static update(ctx: MyContext, input: ZodValidationUpdateHabit) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, async () =>
            personalGrowthSuccess(actor, "habitUpdated", await Services.update(actor, input))
        );
    }

    static setActive(ctx: MyContext, input: ZodValidationSetHabitActive) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, async () =>
            personalGrowthSuccess(
                actor,
                input.isActive ? "habitResumed" : "habitPaused",
                await Services.setActive(actor, input)
            )
        );
    }

    static remove(ctx: MyContext, input: ZodValidationHabitById) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, async () =>
            personalGrowthSuccess(actor, "habitDeleted", await Services.remove(actor, input.id))
        );
    }

    static toggleLog(ctx: MyContext, input: ZodValidationToggleHabitLog) {
        const actor = toPersonalGrowthActor(ctx);
        return runPersonalGrowth(actor, async () =>
            personalGrowthSuccess(actor, "habitLogSaved", await Services.toggleLog(actor, input))
        );
    }
}
