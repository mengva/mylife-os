import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationCreateSongFolder, ZodValidationUpdateSongFolder } from "@workspace/shared/schema/music";
import { musicSuccess, runMusic, toMusicActor } from "../../music.utils";
import { MusicFoldersServices as Services } from "../folders.services";

export class tRPCMusicFoldersController {
    static list(ctx: MyContext) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.list(actor));
    }

    static create(ctx: MyContext, input: ZodValidationCreateSongFolder) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "folderCreated", await Services.create(actor, input)));
    }

    static update(ctx: MyContext, input: ZodValidationUpdateSongFolder) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "folderRenamed", await Services.update(actor, input)));
    }

    static remove(ctx: MyContext, id: string) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "folderDeleted", await Services.remove(actor, id)));
    }
}
