-- CreateEnum
CREATE TYPE "OpportunityStuatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CLOSED');

-- CreateEnum
CREATE TYPE "SubmissionAIStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "CompanyReviewStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'REVIEWED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('LAB_PUBLISHED', 'SUBMISSION_RECEIVED', 'AI_REVIEW_COMPLETED', 'AI_REVIEW_FAILED', 'COMPANY_REVIEW_UPDATED', 'INTERVIEW_INVITATION', 'CHAT_MESSAGE', 'SYSTEM');

-- AlterTable
ALTER TABLE "opportunities" ADD COLUMN     "career_path" "CareerPath",
ADD COLUMN     "description" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "is_remote" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "location" TEXT;

-- CreateTable
CREATE TABLE "student_projects" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_projects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_projects_user_id_idx" ON "student_projects"("user_id");

-- CreateIndex
CREATE INDEX "opportunities_company_id_idx" ON "opportunities"("company_id");

-- AddForeignKey
ALTER TABLE "opportunities" ADD CONSTRAINT "opportunities_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_projects" ADD CONSTRAINT "student_projects_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
