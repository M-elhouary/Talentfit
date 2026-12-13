CREATE TABLE "email_change_requests" (
    "user_id" UUID NOT NULL,
    "new_email" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_change_requests_pkey" PRIMARY KEY ("user_id")
);

CREATE UNIQUE INDEX "email_change_requests_token_hash_key"
ON "email_change_requests"("token_hash");

CREATE INDEX "email_change_requests_expires_at_idx"
ON "email_change_requests"("expires_at");

ALTER TABLE "email_change_requests"
ADD CONSTRAINT "email_change_requests_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
