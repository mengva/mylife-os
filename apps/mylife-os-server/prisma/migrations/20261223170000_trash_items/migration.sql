-- Trash: copies of deleted rows that can be restored for 30 days (Settings > Trash).
-- Only adds a table; existing data is not changed.
-- CreateTable
CREATE TABLE "trash_items" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "entity" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "summary" JSONB NOT NULL,
    "snapshot" JSONB NOT NULL,
    "snapshot_version" INTEGER NOT NULL DEFAULT 1,
    "deleted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trash_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "trash_items_user_id_deleted_at_idx" ON "trash_items"("user_id", "deleted_at");

-- CreateIndex
CREATE INDEX "trash_items_user_id_entity_deleted_at_idx" ON "trash_items"("user_id", "entity", "deleted_at");

-- CreateIndex
CREATE INDEX "trash_items_expires_at_idx" ON "trash_items"("expires_at");

-- AddForeignKey
ALTER TABLE "trash_items" ADD CONSTRAINT "trash_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

