CREATE TABLE "talent_practice_sessions" (
    "user_id" UUID NOT NULL,
    "id" UUID NOT NULL,
    "topic_id" TEXT NOT NULL,
    "score" INTEGER NOT NULL CHECK ("score" BETWEEN 0 AND 100),
    "completed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "talent_practice_sessions_pkey" PRIMARY KEY ("user_id", "id"),
    CONSTRAINT "talent_practice_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
