/*
  Warnings:

  - Added the required column `template_id` to the `workspaces` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "workspaces" ADD COLUMN     "template_id" UUID NOT NULL;

-- CreateIndex
CREATE INDEX "workspaces_student_id_idx" ON "workspaces"("student_id");

-- CreateIndex
CREATE INDEX "workspaces_lab_version_id_idx" ON "workspaces"("lab_version_id");

-- CreateIndex
CREATE INDEX "workspaces_template_id_idx" ON "workspaces"("template_id");

-- AddForeignKey
ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "workspace_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
