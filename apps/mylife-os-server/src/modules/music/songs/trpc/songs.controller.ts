import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationCreateSong,
    ZodValidationImportSongs,
    ZodValidationListSongs,
    ZodValidationSetSongCover,
    ZodValidationSetSongFavorite,
    ZodValidationUpdateSong,
} from "@workspace/shared/schema/music";
import { musicSuccess, runMusic, toMusicActor } from "../../music.utils";
import { MusicSongsServices as Services } from "../songs.services";

export class tRPCMusicSongsController {
    static list(ctx: MyContext, input: ZodValidationListSongs) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.list(actor, input));
    }

    static get(ctx: MyContext, id: string) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.get(actor, id));
    }

    static create(ctx: MyContext, input: ZodValidationCreateSong) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "songCreated", await Services.create(actor, input)));
    }

    static update(ctx: MyContext, input: ZodValidationUpdateSong) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "songUpdated", await Services.update(actor, input)));
    }

    static remove(ctx: MyContext, id: string) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "songDeleted", await Services.remove(actor, id)));
    }

    static setCover(ctx: MyContext, input: ZodValidationSetSongCover) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () =>
            musicSuccess(actor, input.assetId ? "songCoverUpdated" : "songCoverRemoved", await Services.setCover(actor, input))
        );
    }

    static setFavorite(ctx: MyContext, input: ZodValidationSetSongFavorite) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () =>
            musicSuccess(actor, input.isFavorite ? "songFavoriteAdded" : "songFavoriteRemoved", await Services.setFavorite(actor, input))
        );
    }

    static importMany(ctx: MyContext, input: ZodValidationImportSongs) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "songsImported", await Services.importMany(actor, input)));
    }
}
