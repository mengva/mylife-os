-- Media phase 3: transaction_attachments, message_attachments and song_audios point to
-- media_assets (asset_id, unique, RESTRICT). Additive: the old file columns stay (legacy copies).
-- Rows that already exist get a READY media_assets row built from their own file columns,
-- so asset_id can be NOT NULL. Kind and resource type follow the MIME type (audio is stored
-- under Cloudinary's "video" type).

-- 1. Columns, nullable while they are filled
ALTER TABLE "transaction_attachments" ADD COLUMN "asset_id" UUID;
ALTER TABLE "message_attachments" ADD COLUMN "asset_id" UUID;
ALTER TABLE "song_audios" ADD COLUMN "asset_id" UUID;

UPDATE "transaction_attachments" SET "asset_id" = gen_random_uuid() WHERE "asset_id" IS NULL;
UPDATE "message_attachments" SET "asset_id" = gen_random_uuid() WHERE "asset_id" IS NULL;
UPDATE "song_audios" SET "asset_id" = gen_random_uuid() WHERE "asset_id" IS NULL;

-- 2. One asset per existing file row
INSERT INTO "media_assets" (
    "id", "user_id", "kind", "status", "storage_key", "resource_type", "is_private",
    "file_name", "mime_type", "size_bytes", "created_at", "updated_at"
)
SELECT
    ta."asset_id", ta."user_id",
    (CASE WHEN ta."mime_type" LIKE 'image/%' THEN 'IMAGE'
          WHEN ta."mime_type" LIKE 'audio/%' OR ta."mime_type" LIKE 'video/%' THEN 'AUDIO'
          ELSE 'DOCUMENT' END)::"media_kind",
    'READY', ta."storage_key",
    CASE WHEN ta."mime_type" LIKE 'image/%' THEN 'image'
         WHEN ta."mime_type" LIKE 'audio/%' OR ta."mime_type" LIKE 'video/%' THEN 'video'
         ELSE 'raw' END,
    true, ta."file_name", ta."mime_type", ta."size_bytes", ta."created_at", CURRENT_TIMESTAMP
FROM "transaction_attachments" ta;

-- A message file belongs to its sender; for a system message or a deleted sender, to the
-- conversation's owner, else its earliest participant.
DO $$
DECLARE orphans INTEGER;
BEGIN
    SELECT COUNT(*) INTO orphans
    FROM "message_attachments" ma
    JOIN "messages" m ON m."id" = ma."message_id"
    WHERE m."sender_id" IS NULL
      AND NOT EXISTS (SELECT 1 FROM "conversation_participants" cp WHERE cp."conversation_id" = m."conversation_id");
    IF orphans > 0 THEN
        RAISE EXCEPTION 'media phase 3: % message attachment(s) have no sender and no conversation participant to own them', orphans;
    END IF;
END $$;

INSERT INTO "media_assets" (
    "id", "user_id", "kind", "status", "storage_key", "resource_type", "is_private",
    "file_name", "mime_type", "size_bytes", "width", "height", "duration_seconds", "created_at", "updated_at"
)
SELECT
    ma."asset_id",
    COALESCE(m."sender_id", (
        SELECT cp."user_id" FROM "conversation_participants" cp
        WHERE cp."conversation_id" = m."conversation_id"
        ORDER BY (cp."role" = 'OWNER') DESC, cp."joined_at" ASC
        LIMIT 1
    )),
    (CASE WHEN ma."mime_type" LIKE 'image/%' THEN 'IMAGE'
          WHEN ma."mime_type" LIKE 'audio/%' OR ma."mime_type" LIKE 'video/%' THEN 'AUDIO'
          ELSE 'DOCUMENT' END)::"media_kind",
    'READY', ma."storage_key",
    CASE WHEN ma."mime_type" LIKE 'image/%' THEN 'image'
         WHEN ma."mime_type" LIKE 'audio/%' OR ma."mime_type" LIKE 'video/%' THEN 'video'
         ELSE 'raw' END,
    true, ma."file_name", ma."mime_type", ma."size_bytes", ma."width", ma."height", ma."duration_seconds",
    ma."created_at", CURRENT_TIMESTAMP
FROM "message_attachments" ma
JOIN "messages" m ON m."id" = ma."message_id";

INSERT INTO "media_assets" (
    "id", "user_id", "kind", "status", "storage_key", "resource_type", "is_private",
    "file_name", "mime_type", "size_bytes", "duration_seconds", "created_at", "updated_at"
)
SELECT
    sa."asset_id", sa."user_id", 'AUDIO'::"media_kind", 'READY', sa."storage_key", 'video', false,
    sa."file_name", sa."mime_type", sa."size_bytes", sa."duration_seconds", sa."created_at", CURRENT_TIMESTAMP
FROM "song_audios" sa;

-- 3. Required from now on
ALTER TABLE "transaction_attachments" ALTER COLUMN "asset_id" SET NOT NULL;
ALTER TABLE "message_attachments" ALTER COLUMN "asset_id" SET NOT NULL;
ALTER TABLE "song_audios" ALTER COLUMN "asset_id" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "message_attachments_asset_id_key" ON "message_attachments"("asset_id");

-- CreateIndex
CREATE UNIQUE INDEX "song_audios_asset_id_key" ON "song_audios"("asset_id");

-- CreateIndex
CREATE UNIQUE INDEX "transaction_attachments_asset_id_key" ON "transaction_attachments"("asset_id");

-- AddForeignKey
ALTER TABLE "song_audios" ADD CONSTRAINT "song_audios_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_attachments" ADD CONSTRAINT "transaction_attachments_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
