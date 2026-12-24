import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getMusicUploadValidation } from "@workspace/shared/schema/music";
import { tRPCMusicUploadController as Controller } from "./upload.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const {
    zodValidationCreateAudioUpload,
    zodValidationConfirmAudioUpload,
    zodValidationListUploads,
    zodValidationSongAudioById,
} = getMusicUploadValidation();

export const tRPCMusicUploadRouter = router({
    /** Signs an audio upload; `confirm` adds the stored file to a song. */
    createUpload: protectedProcedure
        .input(zodValidationCreateAudioUpload)
        .mutation(({ ctx, input }) => Controller.createUpload(ctx, input)),
    confirm: protectedProcedure
        .input(zodValidationConfirmAudioUpload)
        .mutation(({ ctx, input }) => Controller.confirm(ctx, input)),
    recent: protectedProcedure.input(zodValidationListUploads).query(({ ctx, input }) => Controller.recent(ctx, input)),
    remove: protectedProcedure
        .input(zodValidationSongAudioById)
        .mutation(({ ctx, input }) => Controller.remove(ctx, input.id)),
});
