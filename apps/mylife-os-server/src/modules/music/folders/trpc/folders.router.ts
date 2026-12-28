import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getMusicFoldersValidation } from "@workspace/shared/schema/music";
import { tRPCMusicFoldersController as Controller } from "./folders.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const { zodValidationSongFolderById, zodValidationCreateSongFolder, zodValidationUpdateSongFolder } = getMusicFoldersValidation();

export const tRPCMusicFoldersRouter = router({
    list: protectedProcedure.query(({ ctx }) => Controller.list(ctx)),
    create: protectedProcedure
        .input(zodValidationCreateSongFolder)
        .mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure
        .input(zodValidationUpdateSongFolder)
        .mutation(({ ctx, input }) => Controller.update(ctx, input)),
    remove: protectedProcedure
        .input(zodValidationSongFolderById)
        .mutation(({ ctx, input }) => Controller.remove(ctx, input.id)),
});
