import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationCreatePlaylist,
    ZodValidationMovePlaylistAudio,
    ZodValidationPlaylistAudio,
} from "@workspace/shared/schema/music";
import { musicSuccess, runMusic, toMusicActor } from "../../music.utils";
import { MusicPlaylistsServices as Services } from "../playlists.services";

export class tRPCMusicPlaylistsController {
    static list(ctx: MyContext) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.list(actor));
    }

    static get(ctx: MyContext, id: string) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.get(actor, id));
    }

    static create(ctx: MyContext, input: ZodValidationCreatePlaylist) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "playlistCreated", await Services.create(actor, input)));
    }

    static remove(ctx: MyContext, id: string) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "playlistDeleted", await Services.remove(actor, id)));
    }

    static addAudio(ctx: MyContext, input: ZodValidationPlaylistAudio) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "playlistAudioAdded", await Services.addAudio(actor, input)));
    }

    static removeAudio(ctx: MyContext, input: ZodValidationPlaylistAudio) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () =>
            musicSuccess(actor, "playlistAudioRemoved", await Services.removeAudio(actor, input))
        );
    }

    static moveAudio(ctx: MyContext, input: ZodValidationMovePlaylistAudio) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "playlistAudioMoved", await Services.moveAudio(actor, input)));
    }
}
