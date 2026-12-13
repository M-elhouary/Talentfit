# TalentFit legal pages review

**Review date** 12 December 2026  
**Document version** 1.0 for each public legal page

## Evaluation scope

The local [42 subject](./en.subject.pdf) §III.2 requires accessible Privacy Policy and Terms of Service pages with content relevant to the application. Chapter VI describes the separate root README requirements. This review covers the legal-page requirement and records product behavior that reviewers can verify in the repository.

## Findings and changes

- The old Privacy Policy was a short dialog linked from Home and Sign Up. It covered account creation, sessions, and theme preferences. It omitted profile visibility, uploaded files, messages, read status, practice records, service integrations, and deletion limits.
- [Terms of Service](../../apps/frontend/src/pages/TermsOfService/TermsOfService.tsx) covers all 13 requested topics, including accounts, acceptable use, profiles and messaging, technical practice, AI-assisted learning, intellectual property, access restrictions, availability, liability, updates, and contact.
- [Privacy Policy](../../apps/frontend/src/pages/PrivacyPolicy/PrivacyPolicy.tsx) covers the 11 requested topics and distinguishes working features from AI functionality that depends on availability. Both pages show their effective date and version.
- The documents make no claims about certification, encryption at rest, account purging, an operational abuse-reporting workflow, or guaranteed service availability.
- Settings previously promised account deactivation and permanent deletion while its confirmation buttons only showed an unavailable message. That section now states the actual capability.

## Routes and file changes

| File | Change |
| --- | --- |
| [App.tsx](../../apps/frontend/src/App.tsx) | Registers `/privacy` and `/terms` as public routes. Redirects legacy public `#privacy-policy` links to `/privacy`. Adds the legal footer to password recovery pages. |
| [PublicLayout.tsx](../../apps/frontend/src/layouts/PublicLayout.tsx) | Replaces the old dialog with links in the Home and public footers, including Sign In and Sign Up. |
| [TalentLayout.tsx](../../apps/frontend/src/layouts/TalentLayout.tsx) | Adds a footer with both legal links to authenticated Talent pages. |
| [LegalLinks.tsx](../../apps/frontend/src/assets/components/LegalLinks.tsx) | Shares legal links and footer markup across layouts. |
| [LegalDocument.tsx](../../apps/frontend/src/assets/components/LegalDocument.tsx) | Shares document layout, headings, date and version, document title, and keyboard focus on the page heading. |
| [TermsOfService.tsx](../../apps/frontend/src/pages/TermsOfService/TermsOfService.tsx) and [PrivacyPolicy.tsx](../../apps/frontend/src/pages/PrivacyPolicy/PrivacyPolicy.tsx) | Contain the two public documents. |
| [SignUp.tsx](../../apps/frontend/src/pages/SignUp/SignUp.tsx) | Links to both documents next to the submit button. The links open in new tabs and the registration draft stays in the original tab. |
| [Settings.tsx](../../apps/frontend/src/pages/Settings/Settings.tsx) | Replaces the inactive account deletion and deactivation controls with accurate availability text. |

## Data-handling claims checked against code

| Area | Verified implementation |
| --- | --- |
| Accounts and sessions | Registration creates a Talent account and requires email verification. The backend salts and hashes passwords with scrypt and stores hashes of session tokens. The HttpOnly `sid` cookie uses SameSite=Lax, expires after seven days, and is Secure in production. Logout revokes the current session and clears the cookie. See [authentication service](../../apps/backend/src/modules/auth/auth.service.ts), [auth controller](../../apps/backend/src/modules/auth/auth.controller.ts), and [session cookie](../../apps/backend/src/modules/auth/session-cookie.ts). |
| Profile and resume visibility | Signed-in Talents can view the fields returned by the public profile and fetch avatars. Public profile output excludes the account email. Resume download is allowed for the owner, accepted Talent friends, and authenticated administrators. See [public profile routes](../../apps/backend/src/modules/talent/public-profile.routes.ts), [response fields](../../apps/backend/src/modules/talent/public-profile.service.ts), and [media access](../../apps/backend/src/modules/talent/profile-media.service.ts). |
| Storage and file removal | Prisma uses PostgreSQL for account, profile, practice, and messaging records. Avatars and resumes use the media volume in Compose. Removing or replacing media changes the profile’s stored media reference and removes the previous file from server storage. See [Prisma schema](../../apps/backend/prisma/schema.prisma), [media service](../../apps/backend/src/modules/talent/profile-media.service.ts), and [production Compose](../../compose.prod.yaml). |
| Messaging and presence | The messaging API checks membership and accepted friendship when reading or writing a conversation. It stores text and read timestamps. Friends receive online presence through WebSocket events. Removing a friend changes the friendship and does not purge the conversation. See [messaging service](../../apps/backend/src/modules/messages/messages.service.ts), [WebSocket presence](../../apps/backend/src/modules/messages/messages.websocket.ts), and [friend repository](../../apps/backend/src/modules/friends/friends.repository.ts). |
| Practice and browser storage | Quiz scores and completion times are stored as practice sessions. Theme preferences and fallback reviewed-topic status use local browser storage. See [dashboard and practice routes](../../apps/backend/src/modules/talent/dashboard.routes.ts), [theme logic](../../apps/frontend/src/App.tsx), and [local review logic](../../apps/frontend/src/layouts/TalentLayout.tsx). |
| Email and AI | Verification and reset messages use the configured SMTP service. The optional AI service uses Gemini for query embeddings and OpenRouter for answer generation when supporting material exists. The application API router in this checkout does not mount the Mentor routes expected by the frontend. See [email worker](../../apps/backend/src/modules/email/email-outbox-worker.ts), [application routes](../../apps/backend/src/routes/index.ts), [Gemini embeddings](../../apps/ai-service/app/rag/embeddings.py), and [RAG pipeline](../../apps/ai-service/app/rag/pipeline.py). |
| Deletion and rate limiting | The mounted routes provide no self-service account deletion, deactivation, or direct-message deletion. Authentication endpoints use a Redis-backed request limiter. See [auth routes](../../apps/backend/src/modules/auth/auth.routes.ts), [message routes](../../apps/backend/src/modules/messages/messages.routes.ts), and [middleware](../../apps/backend/src/middleware/auth-rate-limit.ts). |

## Verification

- Frontend TypeScript, production build, and `git diff --check` passed. The frontend workspace does not configure a lint script.
- Both direct routes returned HTTP 200 through the running local reverse proxy.
- Chrome checks used the production build and mocked session and authentication responses. Both documents opened as a guest and from the authenticated footer. The checks covered desktop and 375px mobile layout, light and dark themes, one H1 with H2 sections, keyboard focus and activation, back and forward navigation, legacy links, and absence of JavaScript console errors. Sign Up opened both legal links without losing the draft. The test then submitted to the existing registration endpoint and verified the existing Talent redirect after Sign In.
- The existing backend auth suite reported 11 passed, 2 failed, and 1 skipped. The failing tests expected HTTP 429 after the tracked 10-request limit. The existing local middleware edit raises the limit to 10,000 and the tests received HTTP 204. Database-backed cases were skipped because `AUTH_TEST_DATABASE_URL` was not configured for this run.

## Open decisions before evaluation or public deployment

- Publish a verified project contact for policy questions, data requests, and reports of misuse. Define who handles requests and which routes or channels are available.
- Confirm the operator, applicable jurisdiction, and deployment-specific obligations before treating the pages as legal compliance evidence. If the deployment is governed by Moroccan law, consult the regulator’s guidance as a review reference. [CNDP guidance on data protection rights](https://www.cndp.ma/vos-droits-en-matiere-de-protection-des-donnees-a-caractere-personnel/)
- Decide retention schedules for accounts, chat, operational logs, email, and backups. Define how deletion requests will be handled when account-level deletion remains unavailable. Confirm deployment-specific providers and retention before enabling AI Mentor for Talents.
- Check both links through the exact Chrome and deployment URL used for the 42 evaluation. The local result covers the legal-page requirement, while evaluation and any wider compliance decision remain separate.
