-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('TALENT', 'COMPANY', 'HEAD_OF_HEADS');

-- CreateEnum
CREATE TYPE "CareerPath" AS ENUM ('FULLSTACK', 'BACKEND', 'FRONTEND', 'SECURITY', 'DEVOPS', 'AI');

-- CreateEnum
CREATE TYPE "verifyStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'TALENT',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
