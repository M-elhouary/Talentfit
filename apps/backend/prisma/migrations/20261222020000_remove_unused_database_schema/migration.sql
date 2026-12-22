-- Remove legacy tables that are not used by any current application service.
DROP TABLE IF EXISTS "ai_reports";
DROP TABLE IF EXISTS "submissions";
DROP TABLE IF EXISTS "messages";
DROP TABLE IF EXISTS "conversations";
DROP TABLE IF EXISTS "workspaces";
DROP TABLE IF EXISTS "workspace_templates";
DROP TABLE IF EXISTS "ai_drafts";
DROP TABLE IF EXISTS "organization_members";
DROP TABLE IF EXISTS "organizations";
DROP TABLE IF EXISTS "lab_versions";
DROP TABLE IF EXISTS "labs";
DROP TABLE IF EXISTS "opportunities";
DROP TABLE IF EXISTS "company_profiles";
DROP TABLE IF EXISTS "files";
DROP TABLE IF EXISTS "student_projects";
DROP TABLE IF EXISTS "talent_practice_sessions";
DROP TABLE IF EXISTS "notifications";

-- Preserve the existing hidden-message behavior before removing its unused flag.
DELETE FROM "direct_messages" WHERE "deleted_at" IS NOT NULL;

ALTER TABLE "users"
    DROP COLUMN IF EXISTS "last_login_at",
    DROP COLUMN IF EXISTS "updated_at";

ALTER TABLE "student_profiles"
    DROP COLUMN IF EXISTS "is_complete",
    DROP COLUMN IF EXISTS "created_at",
    DROP COLUMN IF EXISTS "updated_at";

ALTER TABLE "direct_conversations"
    DROP COLUMN IF EXISTS "created_at";

ALTER TABLE "direct_messages"
    DROP COLUMN IF EXISTS "updated_at",
    DROP COLUMN IF EXISTS "deleted_at";

ALTER TABLE "sessions"
    DROP COLUMN IF EXISTS "created_at";

ALTER TABLE "email_verification_tokens"
    DROP COLUMN IF EXISTS "created_at";

ALTER TABLE "email_change_requests"
    DROP COLUMN IF EXISTS "created_at";

ALTER TABLE "email_outbox"
    DROP COLUMN IF EXISTS "sent_at";

ALTER TABLE "rag_documents"
    DROP COLUMN IF EXISTS "created_at",
    DROP COLUMN IF EXISTS "updated_at";

ALTER TABLE "rag_chunks"
    DROP COLUMN IF EXISTS "created_at";

DROP TYPE IF EXISTS "AIDraftStatus";
DROP TYPE IF EXISTS "OpportunityStatus";
DROP TYPE IF EXISTS "SubmissionAIStatus";
DROP TYPE IF EXISTS "CompanyReviewStatus";
DROP TYPE IF EXISTS "WorkspaceStatus";
DROP TYPE IF EXISTS "VerificationStatus";
DROP TYPE IF EXISTS "NotificationType";
