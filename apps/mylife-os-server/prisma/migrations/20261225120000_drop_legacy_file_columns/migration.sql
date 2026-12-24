-- Media phase 4: drop the file columns that phase 3 left as copies of media_assets, and the
-- legacy URL columns songs.cover_url and user_profiles.avatar (covers and avatars are assets).
-- Contact.avatar and Conversation.avatar are not touched (they are not assets yet).
--
-- Before dropping anything:
--   1. Facts the asset is missing (dimensions, duration) are copied from the old columns.
--   2. The migration stops, with nothing dropped, if a file row's storage key differs from
--      its asset's (the copies drifted apart), or if a cover_url / avatar URL is still set
--      (it has no asset, so dropping would lose it).

-- 1. Keep every fact on the asset
UPDATE "media_assets" a SET
    "width" = COALESCE(a."width", ma."width"),
    "height" = COALESCE(a."height", ma."height"),
    "duration_seconds" = COALESCE(a."duration_seconds", ma."duration_seconds")
FROM "message_attachments" ma
WHERE ma."asset_id" = a."id";

UPDATE "media_assets" a SET
    "duration_seconds" = COALESCE(a."duration_seconds", sa."duration_seconds")
FROM "song_audios" sa
WHERE sa."asset_id" = a."id";

-- 2. Stop if anything would be lost
DO $$
DECLARE drifted INTEGER; covers INTEGER; avatars INTEGER;
BEGIN
    SELECT
        (SELECT COUNT(*) FROM "transaction_attachments" x JOIN "media_assets" a ON a."id" = x."asset_id" WHERE a."storage_key" <> x."storage_key")
      + (SELECT COUNT(*) FROM "message_attachments" x JOIN "media_assets" a ON a."id" = x."asset_id" WHERE a."storage_key" <> x."storage_key")
      + (SELECT COUNT(*) FROM "song_audios" x JOIN "media_assets" a ON a."id" = x."asset_id" WHERE a."storage_key" <> x."storage_key")
    INTO drifted;
    SELECT COUNT(*) INTO covers FROM "songs" WHERE "cover_url" IS NOT NULL;
    SELECT COUNT(*) INTO avatars FROM "user_profiles" WHERE "avatar" IS NOT NULL;
    IF drifted > 0 THEN
        RAISE EXCEPTION 'media phase 4: % file row(s) have a storage key different from their media asset; nothing was dropped', drifted;
    END IF;
    IF covers > 0 OR avatars > 0 THEN
        RAISE EXCEPTION 'media phase 4: % song cover_url and % profile avatar URL(s) are still set and have no media asset; nothing was dropped', covers, avatars;
    END IF;
END $$;

-- 3. Drop the copies
-- DropIndex
DROP INDEX "message_attachments_storage_key_key";

-- DropIndex
DROP INDEX "song_audios_storage_key_key";

-- DropIndex
DROP INDEX "transaction_attachments_storage_key_key";

-- AlterTable
ALTER TABLE "message_attachments" DROP COLUMN "duration_seconds",
DROP COLUMN "file_name",
DROP COLUMN "height",
DROP COLUMN "mime_type",
DROP COLUMN "size_bytes",
DROP COLUMN "storage_key",
DROP COLUMN "width";

-- AlterTable
ALTER TABLE "song_audios" DROP COLUMN "duration_seconds",
DROP COLUMN "file_name",
DROP COLUMN "mime_type",
DROP COLUMN "size_bytes",
DROP COLUMN "storage_key";

-- AlterTable
ALTER TABLE "songs" DROP COLUMN "cover_url";

-- AlterTable
ALTER TABLE "transaction_attachments" DROP COLUMN "file_name",
DROP COLUMN "mime_type",
DROP COLUMN "size_bytes",
DROP COLUMN "storage_key";

-- AlterTable
ALTER TABLE "user_profiles" DROP COLUMN "avatar";

