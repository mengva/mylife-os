import { MediaRepository } from "@/server/modules/media/media.repository";
import { settingsError } from "../settings.utils";
import type { GalleryItemSnapshot, TrashHandler } from "./trash.type";

/**
 * A photo or video of the gallery (`ref` = its id). Messages can show the same file, so it is
 * released only when none does; the media clean-up releases it later if those messages go too.
 */
export const galleryItemHandler: TrashHandler<GalleryItemSnapshot> = {
    entity: "galleryItem",

    async capture(db, userId, ref) {
        const found = await db.galleryItem.findFirst({
            where: { id: ref, userId, deletedAt: null },
            include: { asset: { select: { fileName: true, kind: true, _count: { select: { messageAttachments: true } } } } },
        });
        if (!found) return null;
        const { asset, ...item } = found;

        await db.galleryItem.delete({ where: { id: item.id } });
        if (asset._count.messageAttachments === 0) await MediaRepository.markDeleted([item.assetId], db);

        return {
            entityId: item.id,
            summary: { fileName: asset.fileName, kind: asset.kind, caption: item.caption, takenAt: item.takenAt.toISOString() },
            snapshot: { item },
        };
    },

    async restore(db, actor, { item }) {
        const [file] = await MediaRepository.reclaim(actor.userId, [item.assetId], db);
        if (!file) settingsError(actor, "trashRestoreGalleryFileMissing", "CONFLICT");
        await db.galleryItem.create({ data: { ...item, userId: actor.userId } });
    },

    files: ({ item }) => [item.assetId],
};
