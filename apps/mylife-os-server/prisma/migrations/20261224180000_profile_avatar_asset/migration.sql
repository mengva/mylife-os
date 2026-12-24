-- AlterTable
ALTER TABLE "user_profiles" ADD COLUMN     "avatar_asset_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_avatar_asset_id_key" ON "user_profiles"("avatar_asset_id");

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_avatar_asset_id_fkey" FOREIGN KEY ("avatar_asset_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

