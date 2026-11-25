-- CreateEnum
CREATE TYPE "AIDraftStatus" AS ENUM ('DRAFT', 'APPROVED');

-- CreateTable
CREATE TABLE "ai_drafts" (
    "id" UUID NOT NULL,
    "company_user_id" UUID NOT NULL,
    "opportunity_id" UUID,
    "status" "AIDraftStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "scenario" TEXT NOT NULL DEFAULT '',
    "instructions" TEXT NOT NULL,
    "deliverables" TEXT NOT NULL,
    "rubric" JSONB NOT NULL,
    "requirements" JSONB,
    "template_id" TEXT NOT NULL,
    "target_role" TEXT,
    "level" TEXT,
    "duration_minutes" INTEGER,
    "model" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ai_drafts_company_user_id_idx" ON "ai_drafts"("company_user_id");

-- CreateIndex
CREATE INDEX "ai_drafts_opportunity_id_idx" ON "ai_drafts"("opportunity_id");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- AddForeignKey
ALTER TABLE "ai_drafts" ADD CONSTRAINT "ai_drafts_company_user_id_fkey" FOREIGN KEY ("company_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_drafts" ADD CONSTRAINT "ai_drafts_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE SET NULL ON UPDATE CASCADE;
