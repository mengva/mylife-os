import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationCreateSongVersion } from "@workspace/shared/schema/music";
import { musicSuccess, runMusic, toMusicActor } from "../../music.utils";
import { MusicVersionsServices as Services } from "../versions.services";

export class tRPCMusicVersionsController {
    static list(ctx: MyContext, songId: string) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.list(actor, songId));
    }

    static create(ctx: MyContext, input: ZodValidationCreateSongVersion) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "versionSaved", await Services.create(actor, input)));
    }
}
