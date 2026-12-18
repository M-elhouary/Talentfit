CREATE TABLE "interview_topic_reviews" (
    "user_id" UUID NOT NULL,
    "topic_id" TEXT NOT NULL,
    "understood" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "interview_topic_reviews_pkey" PRIMARY KEY ("user_id", "topic_id")
);

CREATE INDEX "interview_topic_reviews_topic_id_idx"
    ON "interview_topic_reviews"("topic_id");

ALTER TABLE "interview_topic_reviews"
    ADD CONSTRAINT "interview_topic_reviews_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
