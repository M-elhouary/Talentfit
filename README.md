*This project has been created as part of the 42 curriculum by adzahrao, modryouc, shrimech, mel-houa.*

# TalentFit · ft_transcendence

## Description

TalentFit helps job candidates prepare for interviews with other candidates and an AI mentor called Atlas. Choose a role, study a topic, ask follow-up questions and mark what you understand. The dashboard tracks your progress. You can also publish a profile, find peers in the talent directory, add friends and exchange private messages in real time.

[Instructions](#instructions) · [Team](#team-information) · [Features](#features-list) · [Modules](#modules) · [Browser compatibility](#browser-compatibility) · [Database](#database-schema) · [Resources](#resources)

## Instructions

### 1. Prepare the host

Use Docker Engine with the Compose plugin supporting `up --wait` (configuration checked with v5.8.1), GNU Make, OpenSSL, a POSIX shell and current stable Google Chrome. Check your tools with `docker info`, `docker compose version`, `make --version` and `openssl version`. Docker builds the frontend and backend and installs the Python dependencies. The first run needs internet access for images, packages and the Ollama embedding model.

For the default local deployment, map `talentfit.tech` to loopback in your hosts file (on Linux, `/etc/hosts`). This keeps the browser, email links, OAuth callback and Nginx redirects on the same origin.

```text
127.0.0.1 talentfit.tech
```

Keep TCP ports 80, 443, 3001, 5432, 5601, 8025, 9090, 9093 and 9200 and UDP port 5514 available with the default configuration.

### 2. Configure the services

From the repository root, copy the templates without overwriting existing settings.

```sh
for dir in . apps/backend apps/ai-gateway apps/ai-service; do
  test -f "$dir/.env" || cp "$dir/.env.example" "$dir/.env"
done
mkdir -p infrastructure/monitoring/prometheus/secrets
```

Generate a fresh value with `openssl rand -hex 32` for each password, secret and encryption key you control. Reuse a value only where two services must agree. Keep the ignored files private and preserve the encryption keys across restarts.

| File | Settings |
|---|---|
| [.env](.env.example) | Set `GRAFANA_ADMIN_USER` and `GRAFANA_ADMIN_PASSWORD`. Replace `ELASTIC_PASSWORD`, `KIBANA_PASSWORD`, `TF_WRITER_PASSWORD` and all three `XPACK_*` encryption keys. |
| [apps/backend/.env](apps/backend/.env.example) | Set separate `POSTGRES_PASSWORD` and `APP_DB_PASSWORD` values. With the default names, set `DATABASE_URL` to `postgresql://talentfit_api:APP_PASSWORD@db:5432/talentfit`, replacing `APP_PASSWORD` with the value of `APP_DB_PASSWORD`. Set `EMAIL_OUTBOX_ENCRYPTION_KEY`, `PASSWORD_RESET_TOKEN_SECRET` and `INTERNAL_TOKEN`. Keep `APP_PUBLIC_URL=https://talentfit.tech` and the Mailpit SMTP defaults for local testing. |
| [apps/ai-gateway/.env](apps/ai-gateway/.env.example) | Copy the backend's `INTERNAL_TOKEN`. Keep the Compose service names for Redis and the AI service. |
| [apps/ai-service/.env](apps/ai-service/.env.example) | Copy the backend's complete `DATABASE_URL`. Supply an OpenRouter API key in `OPENROUTER_API_KEY` for Atlas replies. Keep `OLLAMA_EMBEDDING_MODEL=nomic-embed-text:v1.5` for the 768-dimensional index. |

For Google sign-in, configure `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET` in the backend and register the exact `GOOGLE_OAUTH_REDIRECT_URI` (`https://talentfit.tech/api/v1/auth/google/callback`) with Google. Email sign-in works independently.

Alertmanager needs a file at `infrastructure/monitoring/prometheus/secrets/discord_webhook_url.txt` containing a Discord webhook URL. For local runs without alert delivery, use the same placeholder as CI.

```sh
webhook=infrastructure/monitoring/prometheus/secrets/discord_webhook_url.txt
test -f "$webhook" || printf '%s\n' 'https://example.invalid/discord-webhook' > "$webhook"
```

### 3. Build and run

```sh
make
```

The [Makefile](Makefile) creates Docker networks, initializes Elasticsearch and Kibana, then builds and starts the stack. The backend applies Prisma migrations before starting. The AI service indexes the [interview materials](apps/ai-service/documents/dataset/) in the background. Use `make ps` to check containers and `docker logs -f ai_service` to look for `Ingestion complete` before testing retrieval.

Open [TalentFit](https://talentfit.tech). Nginx generates a self-signed development certificate on first start. To inspect and trust it locally, copy the public certificate with `docker cp frontend:/etc/nginx/certs/localhost.crt "$HOME/talentfit-local.crt"` and import it into your local test browser's trust store. Keep the private key in the container volume.

### 4. Try the main flows

1. [Register](https://talentfit.tech/sign-up), open the verification email in [Mailpit](http://127.0.0.1:8025) and sign in.
2. Complete your profile, choose an interview topic and ask Atlas a question. Mark the topic as understood and check your dashboard after reloading.
3. Register a second user in a separate Chrome profile. Find the other candidate in the directory, send and accept a friend request, then exchange messages. Check presence, read receipts and message history after reconnecting.
4. Inspect [Grafana](http://127.0.0.1:3001) with the configured admin account and [Kibana](http://127.0.0.1:5601) with `elastic` and `ELASTIC_PASSWORD`.

Use `make logs` for service output and `make down` to stop the stack while preserving data. **Both `make clean` and `make re` delete volumes**, including the database and uploaded files.

## Team Information

| 42 login | Name and roles | Responsibilities |
|---|---|---|
| adzahrao | Adam Zahraoui · Project Manager and frontend developer | Coordinate delivery, track blockers and integrate the user interface with the API. |
| modryouc | Mohamed Dryouch · AI developer | Maintain interview materials, retrieval quality and Atlas responses. |
| shrimech | Salah Eddine Hrimeche · Technical Lead and backend developer | Guide application architecture, API contracts, persistence and backend testing. |
| mel-houa | Mohamed El-Houary · Product Owner and DevOps developer | Prioritize features, define acceptance criteria and maintain deployment, monitoring and the AI gateway. |

## Project Management

The team organized work around frontend, backend, AI and DevOps responsibilities. The Product Owner prioritized features and acceptance criteria, the Project Manager tracked progress and blockers, and the Technical Lead coordinated technical decisions and API contracts. Trello was used to organize tasks and record progress. GitHub pull requests and task updates served as communication channels for reviewing changes to routes, schemas and service configuration, and coordinating integration between developers. Feature branches were merged into `develop` through pull requests. [GitHub Actions](.github/workflows/ci.yml) runs backend and AI tests and Docker smoke checks. The [integration review](test-project/message.txt) records cross-service findings, priorities, owners and regression checks.

## Technical Stack

| Layer | Technology and rationale |
|---|---|
| [Frontend](apps/frontend/) | React 19 and TypeScript share typed components across screens. Vite builds the client, Tailwind CSS 4 provides responsive styles and Lucide supplies icons. |
| [Application API](apps/backend/) | Node.js 24 and Express 5 organize routes by feature. Prisma 6 provides typed queries and versioned migrations. WebSockets deliver chat events without polling. |
| Storage | PostgreSQL 18 enforces relationships and unique constraints. pgvector keeps embeddings beside their source documents. Redis 7 shares rate-limit counters across requests. Docker volumes persist database files and uploads. |
| [AI gateway](apps/ai-gateway/) and [AI service](apps/ai-service/) | Python 3.11 and 3.12 respectively, both using FastAPI. The gateway handles internal authentication and limits. The AI service uses Ollama for local embeddings and OpenRouter for text generation. |
| Operations | Docker Compose starts the services together. Nginx terminates HTTPS and proxies API and WebSocket traffic. Mailpit captures local email. Prometheus and Grafana show service health while Elasticsearch, Logstash and Kibana support log investigation. |

## Database Schema

The [Prisma schema](apps/backend/prisma/schema.prisma) defines the models and their [migrations](apps/backend/prisma/migrations/). The table names below are PostgreSQL names. Fields use Prisma spelling and types. User references are UUIDs, and `?` denotes a nullable value.

| Tables | Key fields and relationships |
|---|---|
| `users` | `id UUID` is the primary key. `email String` and `googleSubject String?` are unique. `password String?` stores a hash for password accounts. `isActive Boolean` and `emailVerified Boolean` control account access. |
| `sessions`, `email_verification_tokens`, `email_change_requests`, `email_outbox` | A user can have many sessions, verification tokens and outbox entries, and one pending email change. Sessions have `expiresAt DateTime` and `revokedAt DateTime?`. Verification and change requests use `tokenHash String`. The outbox tracks `status EmailOutboxStatus` and `attempts Int`. |
| `student_profiles`, `student_projects`, `files` | A unique `userId` links one profile to its owner. Profiles include `careerPath CareerPath?`, `skills String[]` and optional avatar and résumé paths. Users can own many projects (`title String`) and file records (`uploadedBy UUID`, `size Int`, `mimeType String`). |
| `friend_requests`, `notifications` | Each requester and recipient pair is unique. `status FriendRequestStatus` distinguishes pending and accepted relationships. Notifications belong to a user and include `isRead Boolean` and `data Json?`. |
| `direct_conversations`, `direct_conversation_participants`, `direct_messages` | A unique participant pair identifies a conversation. The participant key is `(conversationId, userId)` with `lastReadAt DateTime?`. Each message references a conversation and sender and stores `body String` and `createdAt DateTime`. |
| `interview_topic_reviews`, `talent_practice_sessions` | Reviews store `understood Boolean` per `(userId, topicId)`. Practice records have a composite `(userId, id)` key, `score Int` and `completedAt DateTime`. Topic IDs are strings from the [topic catalog](apps/backend/src/modules/preparation/interview-topics.ts). |
| `rag_documents`, `rag_chunks` | Each document has a unique title/topic pair and a `contentHash String`. Its chunks are unique by `(documentId, chunkIndex)` and store `content String`, `metadata Json` and an `embedding vector(768)`. |

## Features List

| Feature and entry point | What candidates can do | Contributors |
|---|---|---|
| Public site · `/`, `/privacy`, `/terms` | Explore the platform, switch themes and read the Privacy Policy and Terms of Service. | adzahrao |
| Authentication · `/sign-up`, `/verify-email`, `/sign-in` | Register, verify an email address, sign in with a password or Google and sign out. The API uses salted scrypt password hashes and revocable sessions. | adzahrao, shrimech |
| Recovery and settings · `/forgot-password`, `/reset-password`, `/talent/settings` | Recover access by email, verify an email change, adjust appearance, deactivate or delete an account. | adzahrao, shrimech |
| Profile · `/talent/profile` | Edit profile information, career path, skills, education, experience, availability and links. Upload or remove an avatar and PDF résumé, see upload progress and preview the résumé. | adzahrao, shrimech |
| Directory and friends · `/talent/directory`, `/talent/:id` | Search and sort profiles, filter by availability, browse pages, view a peer's profile, manage requests and remove friends. | adzahrao, shrimech |
| Messaging · `/talent/messages` | Start direct conversations, read earlier messages and see online status, unread conversations and read receipts. | adzahrao, shrimech, mel-houa |
| Study plan · `/talent/dashboard`, `/talent/interview` | Check profile completion, browse role-specific topics and track which topics you understand. | adzahrao, shrimech, modryouc |
| Atlas · `/training/:id` | Ask questions about the selected topic and get answers based on retrieved interview material. | adzahrao, shrimech, modryouc, mel-houa |
| Deployment and operations | Start the stack, capture test email, inspect service metrics, receive alerts and search logs. | mel-houa |

## Modules

TalentFit has **14 candidate modules** under ft_transcendence v21.2. The 8 major modules are worth 16 points and the 6 minor modules are worth 6, for **22 potential points**. The subject requires 14 validated points and allows up to 5 bonus points, so **19 points** is the maximum credited. Each module must pass a working demonstration. Browser testing is still in progress.

| Subject and module | Size | Points | Purpose and implementation | Contributors |
|---|---|---:|---|---|
| IV.1 · Frontend and backend frameworks | Major | 2 | React renders the candidate screens and Express groups API handlers by domain so both layers can evolve separately. | adzahrao, shrimech |
| IV.1 · User interaction (friends, profiles and chat) | Major | 2 | Candidates find peers through profiles, send and accept friend requests, view their friends list, remove friends and continue in persistent one-to-one chat. | adzahrao, shrimech |
| IV.1 · Real-time features | Major | 2 | WebSockets at `/api/chat/ws` deliver messages and presence changes. The client reconnects and refreshes unread state. | shrimech, adzahrao, mel-houa |
| IV.3 · Standard user management and authentication | Major | 2 | Candidates manage their identity through verified accounts, editable profile pages and uploaded avatars. Initials or a default icon appear when no photo is available. Friends can see who is online. | shrimech, adzahrao |
| IV.4 · Retrieval-augmented generation (RAG) | Major | 2 | Atlas embeds questions with Ollama, retrieves relevant pgvector chunks and supplies them to the model through OpenRouter to ground replies in interview material. | modryouc, mel-houa, shrimech, adzahrao |
| IV.7 · Prometheus and Grafana | Major | 2 | Exporters feed Prometheus, Grafana dashboards expose service health and Alertmanager routes alerts to Discord. | mel-houa |
| IV.7 · ELK log management | Major | 2 | Logstash collects service logs for Elasticsearch and Kibana. A lifecycle policy waits for the daily snapshot policy before deleting indices after 30 days. | mel-houa |
| IV.7 · Backend microservices | Major | 2 | Separate HTTP services isolate account and chat logic from AI workloads. [Express](apps/backend/) manages application data, the [gateway](apps/ai-gateway/) authenticates internal requests and applies Redis rate limits, and the [AI service](apps/ai-service/) retrieves context and generates answers. | shrimech, mel-houa, modryouc |
| IV.1 · ORM | Minor | 1 | Prisma migrations and typed queries keep the application and PostgreSQL schema in sync. | shrimech, mel-houa |
| IV.1 · Custom design system | Minor | 1 | Shared [theme colors and typography](apps/frontend/src/index.css), Inter, JetBrains Mono, Lucide icons and reusable React components keep public and signed-in screens consistent across light and dark themes. | adzahrao |
| IV.2 · Additional browser support | Minor | 1 | Firefox and Edge let candidates use the same study and chat features as Chrome users. Responsive layouts adapt to screen width and the résumé viewer offers a download when inline PDF viewing is unavailable. See [browser compatibility](#browser-compatibility) for test coverage and limitations. | adzahrao |
| IV.3 · OAuth 2.0 | Minor | 1 | Google sign-in uses a redirect, state check and callback to create or recognize an account by its verified Google identity. | shrimech, adzahrao |
| IV.1 · File upload and management | Minor | 1 | Profile media uses client and API checks, a persistent upload volume, access controls, previews, progress and deletion. | shrimech, adzahrao, mel-houa |
| IV.1 · Advanced search | Minor | 1 | Availability filtering, name sorting and cursor pagination help users find peers in a large directory. | shrimech, adzahrao |

The framework module counts React and Express together. User interaction covers the friends list, profiles and chat. The real-time module covers how WebSockets deliver updates and recover from disconnections.

The [design system](apps/frontend/src/assets/components/) includes ten reusable components. Account screens share `AuthCard`, `AuthMethodDivider`, `GoogleAuthButton` and `InlineNotice`. Layouts and legal pages share `BrandLink`, `ThemeButton`, `LegalDocument` and `LegalSection`. Profiles and messaging share `TalentAvatar` and `TalentContactLink`.

### Browser compatibility

Headless Playwright checks used the production frontend build at commit `d438612`, a local HTTPS proxy, the Express API and an isolated PostgreSQL database. All three browsers passed registration, email verification, sign-in and theme switching. Across 12 pages, no horizontal overflow was detected at viewport widths of 390 and 1366 pixels. These checks used simulated widths on Linux.

| Browser | Live chat tested in both directions with | PDF upload, preview and deletion |
|---|---|---|
| Google Chrome 159 | Firefox | Untested in this run |
| Mozilla Firefox 162 | Chrome and Edge | Upload and deletion passed. Headless Firefox reported inline viewing unavailable, so the [résumé viewer](apps/frontend/src/pages/TalentProfile/ResumePreview.tsx) offered a download. |
| Microsoft Edge 159 | Firefox | Upload and deletion passed. The preview dialog loaded an embedded PDF frame. |

All three browsers returned HTTP 401 during guest session checks and HTTP 404 for accounts without a résumé. Chrome and Edge logged failed requests. Firefox logged a module-loading warning once that did not recur on the second run.

Before claiming the additional browser point, repeat the full workflow in desktop Firefox and Edge alongside Chrome. Verify Google sign-in, password recovery, live Atlas answers, profile editing, directory filters, account settings and the complete upload and preview flow. Check the console and compare keyboard navigation and layout across browsers.

### Evaluation checks

Use the [project review](test-project/message.txt) as a baseline and repeat these checks on the submitted build.

- **Web and authentication** — Test two accounts, reconnect chat after a network interruption, verify session revocation, change filters across directory pages, try invalid uploads, check file deletion and complete Google sign-in.
- **RAG** — Wait for ingestion to finish, ask Atlas a topic-specific question and compare the answer with the source material.
- **DevOps** — Confirm that service logs reach Kibana, test snapshot restoration, inspect Grafana queries and verify alert delivery.

## Individual Contributions

- **adzahrao** built the React screens, shared controls and API clients. Long Atlas conversations could move the entire page. The training screen keeps scrolling inside the chat and resizes the input as the candidate types.
- **modryouc** prepared the interview corpus and implemented ingestion, retrieval and model integration. Moving to Nomic embeddings required matching the index dimensions. The service validates 768 values and uses separate prefixes for documents and queries.
- **shrimech** implemented authentication, profile and directory APIs, friends, messaging and topic reviews. Google users can lack a local password, so the backend handles nullable password hashes and tests recovery for passwordless accounts.
- **mel-houa** integrated the application containers, reverse proxy, AI gateway, CI, monitoring and logging. To handle startup dependencies, the Makefile initializes Elasticsearch and Kibana in stages and Compose waits for service health before starting dependent containers.

## Resources

- [React](https://react.dev/learn), [Tailwind CSS](https://tailwindcss.com/docs) and [MDN WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API) cover the interface and live messaging.
- [Express routing](https://expressjs.com/en/guide/routing.html), [Prisma](https://www.prisma.io/docs/), [PostgreSQL](https://www.postgresql.org/docs/) and [pgvector](https://github.com/pgvector/pgvector) cover the API, relational schema and vector search.
- [FastAPI](https://fastapi.tiangolo.com/), [Ollama embeddings](https://docs.ollama.com/capabilities/embeddings) and [OpenRouter](https://openrouter.ai/docs) explain the services behind Atlas.
- [Docker Compose](https://docs.docker.com/compose/), [Prometheus](https://prometheus.io/docs/introduction/overview/), [Grafana](https://grafana.com/docs/grafana/latest/) and [Elastic Stack](https://www.elastic.co/docs) cover deployment and operations.

### How AI was used

AI was used as an assistant throughout the project to clarify technical concepts, understand the architecture and review integration between the frontend, backend, AI services and infrastructure. It assisted with investigating interface and API errors, database and authentication issues, RAG retrieval behavior, Docker startup, CI/CD failures and monitoring configuration. AI also helped prepare functional, security and regression test scenarios, compare the project against the subject requirements and organize its documentation. Suggestions and findings were checked against the repository and test results.

Inside TalentFit, Atlas uses AI to answer interview questions. Ollama creates embeddings locally. The AI service sends the question and retrieved context to a model through OpenRouter. Avoid including confidential information in practice questions and verify technical answers against the references above.
