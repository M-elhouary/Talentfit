/*
  Warnings:

  - You are about to drop the column `opportunity_id` on the `conversations` table. All the data in the column will be lost.
  - You are about to drop the `ai_reports` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `lab_versions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `labs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `opportunities` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `student_projects` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `workspace_templates` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `workspaces` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "conversations" DROP CONSTRAINT "conversations_opportunity_id_fkey";

-- DropForeignKey
ALTER TABLE "lab_versions" DROP CONSTRAINT "lab_versions_lab_id_fkey";

-- DropForeignKey
ALTER TABLE "labs" DROP CONSTRAINT "labs_opportunity_id_fkey";

-- DropForeignKey
ALTER TABLE "opportunities" DROP CONSTRAINT "opportunities_company_id_fkey";

-- DropForeignKey
ALTER TABLE "student_projects" DROP CONSTRAINT "student_projects_user_id_fkey";

-- DropForeignKey
ALTER TABLE "workspaces" DROP CONSTRAINT "workspaces_lab_version_id_fkey";

-- DropForeignKey
ALTER TABLE "workspaces" DROP CONSTRAINT "workspaces_student_id_fkey";

-- DropForeignKey
ALTER TABLE "workspaces" DROP CONSTRAINT "workspaces_template_id_fkey";

-- AlterTable
ALTER TABLE "conversations" DROP COLUMN "opportunity_id";

-- DropTable
DROP TABLE "ai_reports";

-- DropTable
DROP TABLE "lab_versions";

-- DropTable
DROP TABLE "labs";

-- DropTable
DROP TABLE "opportunities";

-- DropTable
DROP TABLE "student_projects";

-- DropTable
DROP TABLE "workspace_templates";

-- DropTable
DROP TABLE "workspaces";

-- DropEnum
DROP TYPE "OpportunityStatus";

-- DropEnum
DROP TYPE "WorkspaceStatus";
