ALTER TYPE "FriendshipStatus" RENAME TO "FriendRequestStatus";
ALTER TABLE "friendships" RENAME TO "friend_requests";
ALTER TABLE "friend_requests" RENAME CONSTRAINT "friendships_pkey" TO "friend_requests_pkey";
ALTER TABLE "friend_requests" RENAME CONSTRAINT "friendships_distinct_users_check" TO "friend_requests_distinct_users_check";
ALTER TABLE "friend_requests" RENAME CONSTRAINT "friendships_requester_id_fkey" TO "friend_requests_requester_id_fkey";
ALTER TABLE "friend_requests" RENAME CONSTRAINT "friendships_recipient_id_fkey" TO "friend_requests_recipient_id_fkey";

DROP INDEX "friendships_pair_key_key";
ALTER TABLE "friend_requests" DROP COLUMN "pair_key";
ALTER TABLE "friend_requests" DROP COLUMN "accepted_at";
ALTER TABLE "friend_requests"
    ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

DROP INDEX "friendships_recipient_id_status_created_at_idx";
DROP INDEX "friendships_requester_id_status_created_at_idx";
CREATE UNIQUE INDEX "friend_requests_requester_id_recipient_id_key"
    ON "friend_requests"("requester_id", "recipient_id");
CREATE UNIQUE INDEX "friend_requests_user_pair_key"
    ON "friend_requests" (LEAST("requester_id", "recipient_id"), GREATEST("requester_id", "recipient_id"));
CREATE INDEX "friend_requests_recipient_id_status_idx"
    ON "friend_requests"("recipient_id", "status");
CREATE INDEX "friend_requests_requester_id_status_idx"
    ON "friend_requests"("requester_id", "status");
