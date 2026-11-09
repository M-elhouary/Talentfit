-- CreateTable
CREATE TABLE "labs" (
    "id" UUID NOT NULL,
    "opportunity_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "labs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lab_versions" (
    "id" UUID NOT NULL,
    "lab_id" UUID NOT NULL,
    "version_number" INTEGER NOT NULL,
    "instructions" TEXT NOT NULL,
    "deliverables" TEXT NOT NULL,
    "rubric" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lab_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "labs_opportunity_id_key" ON "labs"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "lab_versions_lab_id_version_number_key" ON "lab_versions"("lab_id", "version_number");

-- AddForeignKey
ALTER TABLE "lab_versions" ADD CONSTRAINT "lab_versions_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "labs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
