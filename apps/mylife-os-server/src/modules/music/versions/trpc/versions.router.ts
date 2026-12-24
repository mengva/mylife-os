import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getMusicVersionsValidation } from "@workspace/shared/schema/music";
import { tRPCMusicVersionsController as Controller } from "./versions.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const { zodValidationListSongVersions, zodValidationCreateSongVersion } = getMusicVersionsValidation();

export const tRPCMusicVersionsRouter = router({
    list: protectedProcedure
        .input(zodValidationListSongVersions)
        .query(({ ctx, input }) => Controller.list(ctx, input.songId)),
    create: protectedProcedure
        .input(zodValidationCreateSongVersion)
        .mutation(({ ctx, input }) => Controller.create(ctx, input)),
});
