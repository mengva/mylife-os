-- The person who sent a friend request is told once that it was accepted:
-- friendships.acceptance_seen_at is NULL until they have seen that notification.
ALTER TABLE "friendships" ADD COLUMN     "acceptance_seen_at" TIMESTAMP(3);

-- Friendships accepted before this feature count as seen, so nobody gets old notifications.
UPDATE "friendships"
SET "acceptance_seen_at" = COALESCE("responded_at", "updated_at")
WHERE "status" = 'ACCEPTED';
