-- Media: one table for files in storage (Cloudinary), shared by every module, plus the
-- song cover link. Only adds types, a table, a column and indexes; existing data is not changed.
-- CreateEnum
CREATE TYPE "media_kind" AS ENUM ('IMAGE', 'AUDIO', 'DOCUMENT');

-- CreateEnum
CREATE TYPE "media_status" AS ENUM ('PENDING', 'READY', 'DELETED');

-- AlterTable
ALTER TABLE "songs" ADD COLUMN     "cover_asset_id" UUID;

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "kind" "media_kind" NOT NULL,
    "status" "media_status" NOT NULL DEFAULT 'PENDING',
    "storage_key" TEXT NOT NULL,
    "resource_type" TEXT NOT NULL,
    "is_private" BOOLEAN NOT NULL DEFAULT false,
    "file_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "format" TEXT,
    "size_bytes" BIGINT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "duration_seconds" INTEGER,
    "alt_text" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "media_assets_storage_key_key" ON "media_assets"("storage_key");

-- CreateIndex
CREATE INDEX "media_assets_user_id_created_at_idx" ON "media_assets"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "media_assets_user_id_kind_idx" ON "media_assets"("user_id", "kind");

-- CreateIndex
CREATE INDEX "media_assets_status_created_at_idx" ON "media_assets"("status", "created_at");

-- CreateIndex
CREATE INDEX "media_assets_status_deleted_at_idx" ON "media_assets"("status", "deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "songs_cover_asset_id_key" ON "songs"("cover_asset_id");

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "songs" ADD CONSTRAINT "songs_cover_asset_id_fkey" FOREIGN KEY ("cover_asset_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

