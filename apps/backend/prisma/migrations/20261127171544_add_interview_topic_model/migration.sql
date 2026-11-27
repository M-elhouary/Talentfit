-- CreateTable
CREATE TABLE "interview_topics" (
    "id" UUID NOT NULL,
    "role" "CareerPath" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "interview_topics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "interview_topics_role_is_active_idx" ON "interview_topics"("role", "is_active");
