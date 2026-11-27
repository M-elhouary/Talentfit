ALTER TABLE "student_profiles" RENAME TO "talent_profiles";

ALTER TABLE "talent_profiles"
  RENAME CONSTRAINT "student_profiles_pkey" TO "talent_profiles_pkey";

ALTER TABLE "talent_profiles"
  RENAME CONSTRAINT "student_profiles_user_id_fkey" TO "talent_profiles_user_id_fkey";

ALTER INDEX "student_profiles_user_id_key"
  RENAME TO "talent_profiles_user_id_key";
