import type {
    ZodValidationAddGalleryItem,
    ZodValidationCreateGalleryUpload,
    ZodValidationListGallery,
    ZodValidationUpdateGalleryItem,
} from "@workspace/shared/schema/gallery";
import { MediaRepository } from "@/server/modules/media/media.repository";
import { MediaServices } from "@/server/modules/media/media.services";
import type { LibraryItemDto, LibraryPageDto, MediaUploadDto } from "@/server/modules/media/media.type";
import { isVisualKind, mediaError, toLibraryItemDto, type LibraryRow, type MediaActor } from "@/server/modules/media/media.utils";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { GalleryRepository as Repo } from "./gallery.repository";
import { galleryError } from "./gallery.utils";

/** Prisma unique violation: here only the file, when it is added twice at the same time. */
const isUniqueViolation = (error: unknown): boolean => (error as { code?: string } | null)?.code === "P2002";

const toDto = (actor: MediaActor, row: LibraryRow | null): LibraryItemDto =>
    (row && toLibraryItemDto(row, actor.userId)) ?? galleryError(actor, "itemNotFound", "NOT_FOUND");

/** The user's own photos and videos (gallery_items). The chat sends files from here too. */
export class GalleryServices {
    static list(actor: MediaActor, input: ZodValidationListGallery): Promise<LibraryPageDto> {
        return MediaServices.listLibrary(actor, input);
    }

    /** Step 1: where the browser sends the file. */
    static createUpload(actor: MediaActor, input: ZodValidationCreateGalleryUpload): Promise<MediaUploadDto> {
        return MediaServices.createGalleryUpload(actor, input);
    }

    /** Step 2: checks the stored file and puts it in the gallery. Asking again gives the same item. */
    static async add(actor: MediaActor, { assetId, takenAt }: ZodValidationAddGalleryItem): Promise<LibraryItemDto> {
        const existing = await Repo.findByAsset(actor.userId, assetId);
        if (existing) return toDto(actor, existing);

        const kind = (await MediaRepository.findOwned(actor.userId, assetId))?.kind;
        if (!kind || !isVisualKind(kind)) return mediaError(actor, "assetNotFound", "NOT_FOUND");
        // Network call to storage: done before the transaction.
        const ready = await MediaServices.verifyUpload(actor, assetId, `GALLERY_${kind}`);
        try {
            return await Repo.transaction(async (db) => {
                await MediaServices.markReady(assetId, ready, db);
                const row = await Repo.create({ userId: actor.userId, assetId, ...(takenAt ? { takenAt: new Date(takenAt) } : {}) }, db);
                return toDto(actor, row);
            });
        } catch (error) {
            if (isUniqueViolation(error)) return mediaError(actor, "assetInUse", "CONFLICT");
            throw error;
        }
    }

    static async update(actor: MediaActor, { id, caption, takenAt, isFavorite }: ZodValidationUpdateGalleryItem): Promise<LibraryItemDto> {
        const isMine = await Repo.update(actor.userId, id, {
            ...(caption !== undefined ? { caption: caption || null } : {}),
            ...(takenAt !== undefined ? { takenAt: new Date(takenAt) } : {}),
            ...(isFavorite !== undefined ? { isFavorite } : {}),
        });
        return toDto(actor, isMine ? await Repo.findOwned(actor.userId, id) : null);
    }

    /** Moves it to the trash (restorable for TRASH_RETENTION_DAYS). Messages it was sent in keep it. */
    static async remove(actor: MediaActor, id: string): Promise<{ id: string; trashItemId: string }> {
        const trashItemId = await TrashServices.trash(actor.userId, "galleryItem", id);
        if (!trashItemId) return galleryError(actor, "itemNotFound", "NOT_FOUND");
        return { id, trashItemId };
    }
}
