import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationHistorySummary, ZodValidationListHistory } from "@workspace/shared/schema/music";
import { musicSuccess, runMusic, toMusicActor } from "../../music.utils";
import { MusicHistoryServices as Services } from "../history.services";

export class tRPCMusicHistoryController {
    static list(ctx: MyContext, input: ZodValidationListHistory) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.list(actor, input));
    }

    static summary(ctx: MyContext, input: ZodValidationHistorySummary) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.summary(actor, input));
    }

    static remove(ctx: MyContext, id: string) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "historyRemoved", await Services.remove(actor, id)));
    }

    static clear(ctx: MyContext) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "historyCleared", await Services.clear(actor)));
    }
}
