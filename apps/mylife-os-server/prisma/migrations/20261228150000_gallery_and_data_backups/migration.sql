-- Photos and videos of the user (gallery_items) and saved copies of their records (data_backups).
-- Only adds: a new kind of file (VIDEO), a new enum and two empty tables. Existing rows are kept as they are.
-- Run it before starting a server with this code: the server reads both tables whenever it uses a file.

-- CreateEnum
CREATE TYPE "backup_status" AS ENUM ('PENDING', 'READY', 'FAILED');

-- AlterEnum
ALTER TYPE "media_kind" ADD VALUE 'VIDEO';

-- CreateTable
CREATE TABLE "gallery_items" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "caption" TEXT,
    "taken_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_favorite" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "gallery_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_backups" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "status" "backup_status" NOT NULL DEFAULT 'PENDING',
    "sections" TEXT[],
    "format_version" INTEGER NOT NULL,
    "asset_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "data_backups_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "gallery_items_asset_id_key" ON "gallery_items"("asset_id");

-- CreateIndex
CREATE INDEX "gallery_items_user_id_taken_at_idx" ON "gallery_items"("user_id", "taken_at");

-- CreateIndex
CREATE INDEX "gallery_items_user_id_deleted_at_idx" ON "gallery_items"("user_id", "deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "data_backups_asset_id_key" ON "data_backups"("asset_id");

-- CreateIndex
CREATE INDEX "data_backups_user_id_created_at_idx" ON "data_backups"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "gallery_items" ADD CONSTRAINT "gallery_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gallery_items" ADD CONSTRAINT "gallery_items_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_backups" ADD CONSTRAINT "data_backups_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_backups" ADD CONSTRAINT "data_backups_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

