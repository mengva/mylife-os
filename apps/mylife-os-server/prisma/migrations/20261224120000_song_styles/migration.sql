-- Songs: several styles per song (My songs page). Only adds a column; existing data is kept.
-- AlterTable
ALTER TABLE "songs" ADD COLUMN "styles" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- A song's current style becomes the first entry of its list.
UPDATE "songs" SET "styles" = ARRAY["genre"] WHERE "genre" IS NOT NULL AND btrim("genre") <> '';
