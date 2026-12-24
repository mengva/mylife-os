import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getMusicPlaylistsValidation } from "@workspace/shared/schema/music";
import { tRPCMusicPlaylistsController as Controller } from "./playlists.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const {
    zodValidationPlaylistById,
    zodValidationCreatePlaylist,
    zodValidationPlaylistAudio,
    zodValidationMovePlaylistAudio,
} = getMusicPlaylistsValidation();

export const tRPCMusicPlaylistsRouter = router({
    list: protectedProcedure.query(({ ctx }) => Controller.list(ctx)),
    get: protectedProcedure.input(zodValidationPlaylistById).query(({ ctx, input }) => Controller.get(ctx, input.id)),
    create: protectedProcedure
        .input(zodValidationCreatePlaylist)
        .mutation(({ ctx, input }) => Controller.create(ctx, input)),
    remove: protectedProcedure
        .input(zodValidationPlaylistById)
        .mutation(({ ctx, input }) => Controller.remove(ctx, input.id)),
    addAudio: protectedProcedure
        .input(zodValidationPlaylistAudio)
        .mutation(({ ctx, input }) => Controller.addAudio(ctx, input)),
    removeAudio: protectedProcedure
        .input(zodValidationPlaylistAudio)
        .mutation(({ ctx, input }) => Controller.removeAudio(ctx, input)),
    moveAudio: protectedProcedure
        .input(zodValidationMovePlaylistAudio)
        .mutation(({ ctx, input }) => Controller.moveAudio(ctx, input)),
});
