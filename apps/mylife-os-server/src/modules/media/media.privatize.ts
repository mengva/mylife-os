import { MediaRepository as Repo } from "./media.repository";
import { MediaStorage } from "./media.storage";
import { MEDIA_PURPOSE_RULES } from "./media.utils";

const BATCH = 100;

export interface PrivatizeResult {
    /** Public contact photos found. */
    found: number;
    /** Now private in storage and in the table. */
    changed: number;
    /** Not in storage at all: left as they are. */
    missing: number;
    /** Storage or database error: run again later. */
    failed: number;
}

/**
 * Makes contact photos uploaded before they were private unreadable by their old public link.
 * Without `apply` it only counts. Storage changes first and the row second; when it stops in
 * between, the next run finds the photo already private and only corrects the row.
 */
export const privatizeContactPhotos = async ({ apply }: { apply: boolean }): Promise<PrivatizeResult> => {
    const prefix = `${MediaStorage.baseFolder()}/${MEDIA_PURPOSE_RULES.CONTACT_AVATAR.folder}/`;
    const result: PrivatizeResult = { found: 0, changed: 0, missing: 0, failed: 0 };
    let afterId: string | undefined;
    for (;;) {
        const rows = await Repo.findPublicImages(prefix, BATCH, afterId);
        result.found += rows.length;
        for (const row of apply ? rows : []) {
            try {
                if (await MediaStorage.makeImagePrivate(row.storageKey)) {
                    await Repo.markPrivate(row.id);
                    result.changed++;
                } else {
                    result.missing++;
                    console.warn("[media] not in storage:", row.id);
                }
            } catch (error) {
                result.failed++;
                console.error("[media] could not make private:", row.id, error);
            }
        }
        if (rows.length < BATCH) return result;
        afterId = rows[rows.length - 1]!.id;
    }
};
