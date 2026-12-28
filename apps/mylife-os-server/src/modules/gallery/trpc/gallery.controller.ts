import type {
    ZodValidationAddGalleryItem,
    ZodValidationCreateGalleryUpload,
    ZodValidationListGallery,
    ZodValidationRemoveGalleryItem,
    ZodValidationUpdateGalleryItem,
} from "@workspace/shared/schema/gallery";
import { toMediaActor } from "@/server/modules/media/media.utils";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import { GalleryServices as Services } from "../gallery.services";
import { gallerySuccess, runGallery } from "../gallery.utils";

export class tRPCGalleryController {
    static list(ctx: MyContext, input: ZodValidationListGallery) {
        const actor = toMediaActor(ctx);
        return runGallery(actor, () => Services.list(actor, input));
    }

    static createUpload(ctx: MyContext, input: ZodValidationCreateGalleryUpload) {
        const actor = toMediaActor(ctx);
        return runGallery(actor, () => Services.createUpload(actor, input));
    }

    static add(ctx: MyContext, input: ZodValidationAddGalleryItem) {
        const actor = toMediaActor(ctx);
        return runGallery(actor, async () => gallerySuccess(actor, "itemAdded", await Services.add(actor, input)));
    }

    static update(ctx: MyContext, input: ZodValidationUpdateGalleryItem) {
        const actor = toMediaActor(ctx);
        return runGallery(actor, async () => gallerySuccess(actor, "itemUpdated", await Services.update(actor, input)));
    }

    static remove(ctx: MyContext, input: ZodValidationRemoveGalleryItem) {
        const actor = toMediaActor(ctx);
        return runGallery(actor, async () => gallerySuccess(actor, "itemDeleted", await Services.remove(actor, input.id)));
    }
}
