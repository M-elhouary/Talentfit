# TalentFit Remaining Tasks

## STATUS SUMMARY (2026-12-14)

**Frontend: COMPLETE.** All frontend features (Auth, Dashboard, Profile, Directory, Friends, Messages, Settings, Admin UI, Interview Preparation UI) are implemented, typecheck-clean (0 `tsc` errors), production-build clean (1786 modules), and `git diff --check` clean. Live end-to-end API verification passed for register → verify → sign in → session persistence → dashboard → logout → session cleared.

**Remaining work is 100% blocked on Backend, AI, and DevOps** (see Section 9 below). No frontend-only tasks remain.

Tasks are prioritized by impact on functionality and 42 `ft_transcendence` evaluation readiness.

---

## CRITICAL

### 1. Implement AI Gateway Proxy & Rate Limiting
- **Feature:** AI Mentor / RAG Question Answering
- **Problem:** `POST /v1/ask` in `ai-gateway` returns `{"status": "not_implemented"}`, blocking all AI responses from reaching the backend.
- **Responsible Team Role:** DevOps / AI
- **Exact Files / Endpoints:**
  - `apps/ai-gateway/app/main.py`, `auth.py`, `proxy.py`, `rate_limit.py`, `errors.py`
  - `POST http://ai-gateway:8003/v1/ask` -> `http://ai-service:8000/v1/ask`
- **Expected Outcome:** Gateway validates `X-Internal-Token` and `X-User-Id`, enforces Redis rate limits, forwards requests to `ai-service`, and returns `{ answer, sources, grounded, request_id }`.
- **Verification Steps:**
  1. Run `pytest` in `apps/ai-gateway`.
  2. Call `POST /v1/ask` inside Docker network with valid `X-Internal-Token` and `X-User-Id` and confirm `200` grounded response from `ai-service`.
  3. Confirm `401` when `X-Internal-Token` is invalid and `429` when rate limit is exceeded.

### 2. Implement Backend Preparation & AI Interview Routes
- **Feature:** Interview Preparation, AI Mentor Chat, Practice Feedback, Topic Review Sync
- **Problem:** `apps/backend/src/modules/preparation/` and `apps/backend/src/modules/ai/interview/` only contain `README.md` placeholders; `/api/v1/interview/topics*` returns `404`.
- **Responsible Team Role:** Backend + Database
- **Exact Files / Endpoints:**
  - `apps/backend/src/routes/index.ts`
  - `apps/backend/src/modules/preparation/*`
  - `apps/backend/src/modules/ai/interview/*`
  - `apps/backend/prisma/schema.prisma` (tables for roles, topics, reviewed status, AI training messages, practice feedback)
  - Endpoints expected by `apps/frontend/src/services/api.ts`:
    - `GET /api/v1/interview/topics`
    - `GET /api/v1/interview/topics/:id/training?role=...`
    - `POST /api/v1/interview/topics/:id/training/messages`
    - `PATCH /api/v1/interview/topics/:id/status`
- **Expected Outcome:** Authenticated `TALENT` users receive curated roles/topics, persist reviewed status in PostgreSQL, send questions/answers to AI Mentor via `ai-gateway`, and persist session history.
- **Verification Steps:**
  1. Sign in as a `TALENT` user and verify `GET /api/v1/interview/topics` returns `200`.
  2. Open `/training/linux?role=junior-devops`, send a question, and confirm grounded AI response + sources persist across page reload.
  3. Toggle `Mark as reviewed` and verify `PATCH /api/v1/interview/topics/:id/status` persists in PostgreSQL.

### 3. Implement Backend Admin Endpoints (`ADMIN` Role Only)
- **Feature:** Admin Dashboard Metrics & Users Management
- **Problem:** `/api/v1/admin/dashboard`, `/api/v1/admin/users`, and `/api/v1/admin/users/:id/status` do not exist (`404`), leaving the Admin Panel in its API-unavailable state.
- **Responsible Team Role:** Backend
- **Exact Files / Endpoints:**
  - `apps/backend/src/routes/index.ts`
  - `apps/backend/src/modules/admin/*` (guarded by `requireRole("ADMIN")`)
  - `GET /api/v1/admin/dashboard`
  - `GET /api/v1/admin/users` (`q`, `role`, `status`, `sort`, `cursor`)
  - `PATCH /api/v1/admin/users/:id/status` (`{ isActive: boolean }`)
- **Expected Outcome:** `ADMIN` users can view real account totals, recent registrations, search/filter/paginate users, inspect details, and activate/deactivate accounts; `TALENT` users receive `403` and guests receive `401`.
- **Verification Steps:**
  1. Call `/api/v1/admin/dashboard` and `/api/v1/admin/users` as guest (`401`), `TALENT` (`403`), and `ADMIN` (`200`).
  2. Open `/admin/dashboard` and `/admin/users` in browser as an `ADMIN` user and verify search, filtering, pagination, and status toggle.

---

## HIGH

### 4. Apply RAG `pgvector` Migration & Ingest Knowledge Base
- **Feature:** Grounded AI Mentor Responses & Topic Alignment
- **Problem:** `rag_documents` and `rag_chunks` tables are not in `apps/backend/prisma/schema.prisma`, and document frontmatter `topic` IDs in `apps/ai-service/documents/` (`auth`, `caching`, `databases-sql`, `javascript-fundamentals`) differ from some frontend topic IDs (`javascript`, `react`, `sql`, `data-structures`, `algorithms`).
- **Responsible Team Role:** Database + AI
- **Exact Files / Endpoints:**
  - `apps/backend/prisma/migrations/*`
  - `apps/ai-service/app/rag/ingest.py`, `apps/ai-service/documents/*/*.md`
  - `apps/frontend/src/pages/InterviewPreparation/interviewTopics.ts`
- **Expected Outcome:** `pgvector` migration is applied, all curated Markdown handbooks are indexed with matching canonical topic IDs, and `/v1/ask` returns `grounded: true` with real `title` and `section` citations.
- **Verification Steps:**
  1. Run `python -m app.rag.ingest` in `ai-service` and verify documents are indexed without error.
  2. Send `POST /v1/ask` for DevOps, Backend, and Frontend topics and verify `grounded: true` and valid sources.

### 5. Rebuild Production Frontend Container for HTTPS Serving
- **Feature:** Production Deployment (`https://127.0.0.1` / `https://talentfit.tech`)
- **Problem:** Currently the `frontend` Docker container runs an older build; all new Admin, Dashboard, and Interview Preparation updates were verified on Vite dev server (`http://127.0.0.1:5200`).
- **Responsible Team Role:** DevOps
- **Exact Files / Endpoints:**
  - `compose.prod.yaml`, `infrastructure/docker/frontend/dockerfile`
- **Expected Outcome:** Rebuilt `frontend` container serves the latest `dist/` bundle over HTTPS on port `443`.
- **Verification Steps:**
  1. Run `docker compose -f compose.prod.yaml build frontend && docker compose -f compose.prod.yaml up -d frontend` (or `make prod-up`).
  2. Open `https://127.0.0.1/talent/dashboard` and `https://127.0.0.1/admin/dashboard` in Chrome and verify updated UI and `0` console errors.

### 6. Update Root `README.md` to Meet 42 Subject Chapter VI
- **Feature:** Mandatory 42 Evaluation Documentation
- **Problem:** Current `README.md` is 84 lines and lacks required 42 sections (italics curriculum header, Team Roles, Project Management, DB Schema diagram/tables, Features List with member ownership, Module points breakdown, Individual Contributions, AI usage disclosure).
- **Responsible Team Role:** Full Team (PM / PO / Tech Lead / Developers)
- **Exact Files / Endpoints:**
  - `README.md`
- **Expected Outcome:** Complete, honest English `README.md` matching every bullet in `documents/development/en.subject.pdf` Chapter VI.
- **Verification Steps:**
  1. Review `README.md` line-by-line against Chapter VI checklist (`en.subject.pdf` pp. 27–29).

---

## MEDIUM

### 7. Expose AI Mentor Session History, Feedback & Weak Concepts on Dashboard
- **Feature:** Personalized Progress & Weak Concept Tracking
- **Problem:** `GET /api/v1/talent/dashboard` currently only aggregates `talent_practice_sessions` (legacy 2-question static quizzes). Once AI Mentor sessions and evaluations are persisted, the Dashboard needs real AI session counts, qualitative feedback summaries, and weak concepts.
- **Responsible Team Role:** Backend + AI + Frontend
- **Exact Files / Endpoints:**
  - `apps/backend/src/modules/talent/dashboard.routes.ts`
  - `apps/frontend/src/pages/TalentDashboard/DashboardSections.tsx`
  - `apps/frontend/src/services/api.ts`
- **Expected Outcome:** Dashboard displays real AI Mentor sessions completed, recent feedback highlights, and weak concepts to revisit next.
- **Verification Steps:**
  1. Complete an AI Mentor practice Q&A exchange.
  2. Reload `/talent/dashboard` and confirm updated session count, feedback summary, and recommended next topic.

### 8. Verify End-to-End 2-User WebSocket Messaging, Resume Permissions & Media Upload in Browser
- **Feature:** Social Interaction & File Management Regression QA
- **Problem:** Tested individually via REST and single-user UI, but concurrent 2-browser-context testing (real-time WebSocket message delivery, online presence, friend-only resume preview/403 transition, avatar/PDF upload progress) was not executed in this session.
- **Responsible Team Role:** Frontend QA
- **Exact Files / Endpoints:**
  - `apps/frontend/src/pages/Messages/Messages.tsx`, `MessageThread.tsx`, `services/useChatConnection.ts`
  - `apps/frontend/src/pages/TalentProfile/TalentProfile.tsx`, `PublicTalentProfile/PublicTalentProfile.tsx`
- **Expected Outcome:** Verified concurrent 2-user messaging, read receipts, presence indicators, resume ACL enforcement, and file upload/deletion without errors.
- **Verification Steps:**
  1. Open two separate browser sessions (User A and User B), become friends, upload resume PDF on User A, verify preview/download works for User B, remove friend, verify `403` and preview closure.
  2. Exchange messages in real time and confirm WebSocket updates without reload.

### 9. Local Backend Prisma Client Sync (`prisma generate`)
- **Feature:** Local Backend TypeScript Check
- **Problem:** Running `npm run typecheck` inside `apps/backend` on host fails with `Property 'emailChangeRequest' does not exist` because local `node_modules/.prisma` is stale relative to `schema.prisma` (Docker builds regenerate it).
- **Responsible Team Role:** Backend / DevOps
- **Exact Files / Endpoints:**
  - `apps/backend/prisma/schema.prisma`, `apps/backend/package.json`
- **Expected Outcome:** `npm --prefix apps/backend run typecheck` and backend test suites pass cleanly on the host as well as in Docker.
- **Verification Steps:**
  1. Run `npm --prefix apps/backend run prisma:generate && npm --prefix apps/backend run typecheck`.

---

## LOW

### 10. Implement General Notifications Backend Routes (If Claiming Notification Module)
- **Feature:** Persistent System Notifications
- **Problem:** Prisma `Notification` table exists, and `Navbar.tsx` supports a `notifications` list prop, but `TalentLayout.tsx` has no backend notification endpoint to fetch or mark notifications read.
- **Responsible Team Role:** Backend + Frontend
- **Exact Files / Endpoints:**
  - `apps/backend/src/routes/index.ts`
  - `apps/frontend/src/layouts/TalentLayout.tsx`, `Navbar.tsx`
- **Expected Outcome:** Persistent notifications appear alongside friend requests in the bell menu and support marking as read.
- **Verification Steps:**
  1. Trigger a notification event, open the bell menu, verify unread indicator and mark-as-read persistence.

---

## BLOCKERS (Consolidated — Cannot Be Resolved by Frontend)

### Backend Blockers

| # | Blocker | Missing Endpoint(s) | Impacted Frontend Feature |
|---|---------|---------------------|---------------------------|
| B1 | Admin module not implemented | `GET /api/v1/admin/dashboard`, `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/:id/status` | Admin Dashboard metrics, Users Management (activate/deactivate) |
| B2 | Preparation / AI Interview module not implemented | `GET /api/v1/interview/topics`, `GET /api/v1/interview/topics/:id/training`, `POST /api/v1/interview/topics/:id/training/messages`, `PATCH /api/v1/interview/topics/:id/status` | AI Mentor, Interview Preparation, topic review sync, Dashboard AI session counts |
| B3 | General notifications not implemented | `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read` | Notifications dropdown bell menu |
| B4 | Local Prisma client stale | `prisma generate` needed on host | Backend `tsc --noEmit` fails locally (`emailChangeRequest` missing) |

### AI Blockers

| # | Blocker | Impacted Frontend Feature |
|---|---------|---------------------------|
| A1 | `ai-gateway` `POST /v1/ask` returns `{"status": "not_implemented"}` | All AI Mentor responses (grounded answers, sources) |
| A2 | `ai-service` interview practice / evaluation not implemented | AI Mentor practice Q&A, answer feedback, weak-concept tracking |
| A3 | RAG `pgvector` migration + document ingestion not applied | Grounded AI responses with real citations |

### DevOps Blockers

| # | Blocker | Impacted |
|---|---------|----------|
| D1 | `frontend` Docker container serves a stale build | `https://127.0.0.1` / `https://talentfit.tech` do not serve the updated frontend bundle |
| D2 | `INTERNAL_TOKEN`, `AI_GATEWAY_URL`, `OPENROUTER_API_KEY` not configured across Compose environments | Backend ↔ AI Gateway ↔ AI Service communication |
| D3 | Single-command startup (`make prod-up`) + HTTPS access not verified | 42 evaluation subject requirements |

**Rule:** None of these blockers can be resolved by frontend changes. Frontend code already handles all missing-endpoint states gracefully (honest "API unavailable" views, no placeholder data, no fake progress values).
