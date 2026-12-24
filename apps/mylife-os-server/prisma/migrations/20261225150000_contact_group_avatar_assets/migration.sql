-- Contact and group chat photos become media assets, like song covers and profile avatars:
-- contacts.avatar_asset_id and conversations.avatar_asset_id (unique, ON DELETE SET NULL), and
-- the free-text avatar URL columns go. Nothing could set those URLs (no contact or group
-- editing yet); still, the migration stops with nothing changed if one is set, as it has no
-- asset and dropping it would lose it.
DO $$
DECLARE contact_urls INTEGER; group_urls INTEGER;
BEGIN
    SELECT COUNT(*) INTO contact_urls FROM "contacts" WHERE "avatar" IS NOT NULL;
    SELECT COUNT(*) INTO group_urls FROM "conversations" WHERE "avatar" IS NOT NULL;
    IF contact_urls > 0 OR group_urls > 0 THEN
        RAISE EXCEPTION 'contact/group avatars: % contact and % conversation avatar URL(s) are still set and have no media asset; nothing was changed', contact_urls, group_urls;
    END IF;
END $$;

-- AlterTable
ALTER TABLE "contacts" DROP COLUMN "avatar",
ADD COLUMN     "avatar_asset_id" UUID;

-- AlterTable
ALTER TABLE "conversations" DROP COLUMN "avatar",
ADD COLUMN     "avatar_asset_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "contacts_avatar_asset_id_key" ON "contacts"("avatar_asset_id");

-- CreateIndex
CREATE UNIQUE INDEX "conversations_avatar_asset_id_key" ON "conversations"("avatar_asset_id");

-- AddForeignKey
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_avatar_asset_id_fkey" FOREIGN KEY ("avatar_asset_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_avatar_asset_id_fkey" FOREIGN KEY ("avatar_asset_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

