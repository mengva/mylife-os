-- Several moods for one day. "mood" stays the main one (the first of "moods").
-- Days already saved keep their mood; it becomes the only one in the new list.

-- AlterTable
ALTER TABLE "daily_moods" ADD COLUMN     "moods" "mood_type"[] DEFAULT ARRAY[]::"mood_type"[];

UPDATE "daily_moods" SET "moods" = ARRAY["mood"];
