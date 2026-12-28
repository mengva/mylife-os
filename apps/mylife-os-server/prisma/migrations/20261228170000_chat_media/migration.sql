-- Photos and videos in chat messages. Rows already saved are kept as they are.
-- A file of the gallery can be sent in many messages, so message_attachments.asset_id is no longer
-- unique; the same file cannot be in one message twice. `source` says where the sender took it from.

-- CreateEnum
CREATE TYPE "attachment_source" AS ENUM ('MYLIFE_LIBRARY', 'DEVICE_UPLOAD');

-- AlterEnum
ALTER TYPE "message_type" ADD VALUE 'VIDEO';

-- DropIndex
DROP INDEX "message_attachments_asset_id_key";

-- DropIndex
DROP INDEX "message_attachments_message_id_idx";

-- AlterTable
ALTER TABLE "message_attachments" ADD COLUMN     "position" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "source" "attachment_source" NOT NULL DEFAULT 'DEVICE_UPLOAD';

-- CreateIndex
CREATE INDEX "message_attachments_asset_id_idx" ON "message_attachments"("asset_id");

-- CreateIndex
CREATE UNIQUE INDEX "message_attachments_message_id_asset_id_key" ON "message_attachments"("message_id", "asset_id");

