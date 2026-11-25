/*
  Warnings:

  - You are about to drop the `submissions` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ai_reports" DROP CONSTRAINT "ai_reports_submission_id_fkey";

-- DropForeignKey
ALTER TABLE "submissions" DROP CONSTRAINT "submissions_lab_version_id_fkey";

-- DropForeignKey
ALTER TABLE "submissions" DROP CONSTRAINT "submissions_student_id_fkey";

-- DropTable
DROP TABLE "submissions";

-- DropEnum
DROP TYPE "CompanyReviewStatus";

-- DropEnum
DROP TYPE "SubmissionAIStatus";
