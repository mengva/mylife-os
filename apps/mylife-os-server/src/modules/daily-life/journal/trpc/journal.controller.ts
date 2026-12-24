import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationDeleteJournal,
    ZodValidationJournalByDate,
    ZodValidationSaveJournal,
} from "@workspace/shared/schema/daily-life";
import { dailyLifeSuccess, runDailyLife, toDailyLifeActor } from "../../daily-life.utils";
import { JournalServices as Services } from "../journal.services";

export class tRPCJournalController {
    static list(ctx: MyContext) {
        const actor = toDailyLifeActor(ctx);
        return runDailyLife(actor, () => Services.list(actor));
    }

    static getByDate(ctx: MyContext, input: ZodValidationJournalByDate) {
        const actor = toDailyLifeActor(ctx);
        return runDailyLife(actor, () => Services.getByDate(actor, input.date));
    }

    static save(ctx: MyContext, input: ZodValidationSaveJournal) {
        const actor = toDailyLifeActor(ctx);
        return runDailyLife(actor, async () =>
            dailyLifeSuccess(actor, "journalSaved", await Services.save(actor, input))
        );
    }

    static remove(ctx: MyContext, input: ZodValidationDeleteJournal) {
        const actor = toDailyLifeActor(ctx);
        return runDailyLife(actor, async () =>
            dailyLifeSuccess(actor, "journalDeleted", await Services.remove(actor, input.date))
        );
    }
}
