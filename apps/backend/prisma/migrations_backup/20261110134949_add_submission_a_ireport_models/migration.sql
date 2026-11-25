-- CreateTable
CREATE TABLE "submissions" (
    "id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "lab_version_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "snapshot" TEXT NOT NULL,
    "explanation" TEXT,
    "approach" TEXT,
    "difficulty" TEXT,
    "limitations" TEXT,
    "idempotency_key" TEXT,
    "ai_review_status" "SubmissionAIStatus" NOT NULL DEFAULT 'QUEUED',
    "company_review_status" "CompanyReviewStatus" NOT NULL DEFAULT 'SUBMITTED',
    "human_feedback" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_reports" (
    "id" UUID NOT NULL,
    "submission_id" UUID NOT NULL,
    "summary" TEXT NOT NULL,
    "report" JSONB NOT NULL,
    "model" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "submissions_student_id_idx" ON "submissions"("student_id");

-- CreateIndex
CREATE INDEX "submissions_lab_version_id_idx" ON "submissions"("lab_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "submissions_student_id_lab_version_id_version_key" ON "submissions"("student_id", "lab_version_id", "version");

-- CreateIndex
CREATE UNIQUE INDEX "ai_reports_submission_id_key" ON "ai_reports"("submission_id");

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_lab_version_id_fkey" FOREIGN KEY ("lab_version_id") REFERENCES "lab_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_reports" ADD CONSTRAINT "ai_reports_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
