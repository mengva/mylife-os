import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationListLibrary,
    ZodValidationListListeningHistory,
    ZodValidationRecordListen,
} from "@/server/packages/schema/music";
import { musicSuccess, runMusic, toMusicActor } from "../../music.utils";
import { MusicLibraryServices as Services } from "../library.services";

export class tRPCMusicLibraryController {
    static list(ctx: MyContext, input: ZodValidationListLibrary) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.list(actor, input));
    }

    static stats(ctx: MyContext) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.stats(actor));
    }

    static history(ctx: MyContext, input: ZodValidationListListeningHistory) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.history(actor, input));
    }

    static recordListen(ctx: MyContext, input: ZodValidationRecordListen) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () =>
            musicSuccess(actor, "listenRecorded", await Services.recordListen(actor, input))
        );
    }
}
