ALTER TABLE "users"
  ALTER COLUMN "password_hash" DROP NOT NULL,
  ADD COLUMN "google_subject" TEXT;

CREATE UNIQUE INDEX "users_google_subject_key" ON "users"("google_subject");
