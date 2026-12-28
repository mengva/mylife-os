import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getMusicSongsValidation } from "@workspace/shared/schema/music";
import { tRPCMusicSongsController as Controller } from "./songs.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const {
    zodValidationListSongs,
    zodValidationSongById,
    zodValidationCreateSong,
    zodValidationUpdateSong,
    zodValidationImportSongs,
    zodValidationSetSongCover,
    zodValidationSetSongFavorite,
} = getMusicSongsValidation();

export const tRPCMusicSongsRouter = router({
    list: protectedProcedure.input(zodValidationListSongs).query(({ ctx, input }) => Controller.list(ctx, input)),
    get: protectedProcedure.input(zodValidationSongById).query(({ ctx, input }) => Controller.get(ctx, input.id)),
    create: protectedProcedure.input(zodValidationCreateSong).mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure.input(zodValidationUpdateSong).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    remove: protectedProcedure.input(zodValidationSongById).mutation(({ ctx, input }) => Controller.remove(ctx, input.id)),
    setCover: protectedProcedure
        .input(zodValidationSetSongCover)
        .mutation(({ ctx, input }) => Controller.setCover(ctx, input)),
    setFavorite: protectedProcedure
        .input(zodValidationSetSongFavorite)
        .mutation(({ ctx, input }) => Controller.setFavorite(ctx, input)),
    importMany: protectedProcedure
        .input(zodValidationImportSongs)
        .mutation(({ ctx, input }) => Controller.importMany(ctx, input)),
});
