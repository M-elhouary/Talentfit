/*
  Warnings:

  - The `status` column on the `workspaces` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "WorkspaceStatus" AS ENUM ('CREATING', 'RUNNING', 'STOPPED', 'FAILED', 'DELETING', 'DELETED');

-- AlterTable
ALTER TABLE "workspaces" DROP COLUMN "status",
ADD COLUMN     "status" "WorkspaceStatus" NOT NULL DEFAULT 'CREATING';
