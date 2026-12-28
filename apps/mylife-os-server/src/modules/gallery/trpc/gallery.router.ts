import {
    zodValidationAddGalleryItem,
    zodValidationCreateGalleryUpload,
    zodValidationListGallery,
    zodValidationRemoveGalleryItem,
    zodValidationUpdateGalleryItem,
} from "@workspace/shared/schema/gallery";
import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { tRPCGalleryController as Controller } from "./gallery.controller";

export const tRPCGalleryRouter = router({
    list: protectedProcedure.input(zodValidationListGallery).query(({ ctx, input }) => Controller.list(ctx, input)),
    createUpload: protectedProcedure.input(zodValidationCreateGalleryUpload).mutation(({ ctx, input }) => Controller.createUpload(ctx, input)),
    add: protectedProcedure.input(zodValidationAddGalleryItem).mutation(({ ctx, input }) => Controller.add(ctx, input)),
    update: protectedProcedure.input(zodValidationUpdateGalleryItem).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    remove: protectedProcedure.input(zodValidationRemoveGalleryItem).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
});
