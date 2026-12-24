import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getMediaValidation } from "@workspace/shared/schema/media";
import { tRPCMediaController as Controller } from "./media.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const { zodValidationCreateImageUpload } = getMediaValidation();

export const tRPCMediaRouter = router({
    /** Signs an image upload; the feature that uses the image confirms it (e.g. music.songs.setCover). */
    createImageUpload: protectedProcedure
        .input(zodValidationCreateImageUpload)
        .mutation(({ ctx, input }) => Controller.createImageUpload(ctx, input)),
});
