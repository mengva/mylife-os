-- Folders to sort songs into. Songs already saved stay as they are, in no folder.

-- CreateTable
CREATE TABLE "song_folders" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "song_folders_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "songs" ADD COLUMN     "folder_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "song_folders_user_id_name_key" ON "song_folders"("user_id", "name");

-- CreateIndex
CREATE INDEX "songs_folder_id_idx" ON "songs"("folder_id");

-- AddForeignKey
ALTER TABLE "song_folders" ADD CONSTRAINT "song_folders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "songs" ADD CONSTRAINT "songs_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "song_folders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
