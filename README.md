*This project has been created as part of the 42 curriculum by adzahrao, modryouc, shrimech, mel-houa.*

# TalentFit · ft_transcendence

## Description

TalentFit is a community where job seekers prepare for interviews together and help each other find jobs and internships. Choose a role, explore interview topics with Atlas, the platform’s AI mentor, and ask follow-up questions as you study. Mark what you understand and track your progress on the dashboard.

Publish your profile to showcase your skills and browse the talent directory to see what others are working toward. Add friends and chat privately in real time to compare interview experiences, share openings or reach out to someone whose skills match a job or internship you can offer.

[Instructions](#instructions) · [Team](#team-information) · [Features](#features-list) · [Modules](#modules) · [Database](#database-schema) · [Resources](#resources)

## Instructions

### 1. Prepare the host

Use Docker Engine with the Compose plugin supporting `up --wait` (configuration checked with v5.8.1), GNU Make, OpenSSL, a POSIX shell and current stable Google Chrome. Check your tools with `docker info`, `docker compose version`, `make --version` and `openssl version`. Docker builds the frontend and backend and installs the Python dependencies. The first run needs internet access for images, packages and the Ollama embedding model.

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
| [apps/backend/.env](apps/backend/.env.example) | Set separate `POSTGRES_PASSWORD` and `APP_DB_PASSWORD` values. With the default names, set `DATABASE_URL` to `postgresql://talentfit_api:APP_PASSWORD@db:5432/talentfit`, replacing `APP_PASSWORD` with the value of `APP_DB_PASSWORD`. Set `EMAIL_OUTBOX_ENCRYPTION_KEY`, `PASSWORD_RESET_TOKEN_SECRET` and `INTERNAL_TOKEN` (the example file only contains placeholders). Keep `TRUSTED_PROXY_CIDRS=uniquelocal` (or the reverse-proxy subnet) so rate limiting sees the real client IP behind nginx, `APP_PUBLIC_URL=https://localhost` and the Mailpit SMTP defaults for local testing. |
| [apps/ai-gateway/.env](apps/ai-gateway/.env.example) | Copy the backend's `INTERNAL_TOKEN`. Keep the Compose service names for Redis and the AI service. |
| [apps/ai-service/.env](apps/ai-service/.env.example) | Copy the backend's complete `DATABASE_URL`. Supply an OpenRouter API key in `OPENROUTER_API_KEY` for Atlas replies. Keep `OLLAMA_EMBEDDING_MODEL=nomic-embed-text:v1.5` for the 768-dimensional index. |

For Google sign-in, configure `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET` in the backend and register the exact `GOOGLE_OAUTH_REDIRECT_URI` (`https://localhost/api/v1/auth/google/callback`) with Google. Email sign-in works independently.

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

Open [https://localhost](https://localhost). Your browser may show a warning because the local TLS certificate is self-signed.

### 4. Try the main flows

1. [Register](https://localhost/sign-up), open the verification email in [Mailpit](http://127.0.0.1:8025) and sign in.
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

- **Work organization** — We divided tasks by area. Adam handled the frontend, Salah the backend, Mohamed Dryouch the AI service and Mohamed El-Houary DevOps and the AI gateway.
- **Project management tools** — We used Trello to assign tasks and track progress. On GitHub, we reviewed pull requests and checked [automated tests](.github/workflows/ci.yml) before merging changes into `develop`.
- **Communication** — We shared progress updates on Trello and discussed code changes in GitHub pull requests. Discord received automated service alerts from Alertmanager.

## Technical Stack

| Layer | Technology and rationale |
|---|---|
| [Frontend](apps/frontend/) | React 19 and TypeScript share typed components across screens. Vite builds the client, Tailwind CSS 4 provides responsive styles and Lucide supplies icons. |
| [Application API](apps/backend/) | Node.js 24 and Express 5 organize routes by feature. Prisma 6 provides typed queries and versioned migrations. WebSockets deliver chat events without polling. |
| Storage | PostgreSQL 18 enforces relationships and unique constraints. pgvector keeps embeddings beside their source documents. Redis 7 shares rate-limit counters across requests. Docker volumes persist database files and uploads. |
| [AI gateway](apps/ai-gateway/) and [AI service](apps/ai-service/) | Python 3.11 and 3.12 respectively, both using FastAPI. The gateway handles internal authentication and limits. The AI service uses Ollama for local embeddings and OpenRouter for text generation. |
| Operations | Docker Compose starts the services together. Nginx terminates HTTPS and proxies API and WebSocket traffic. Mailpit captures local email. Prometheus and Grafana show service health while Elasticsearch, Logstash and Kibana support log investigation. |

## Database Schema

Each box shows a PostgreSQL table and selected fields. Lines connect tables through foreign keys. Each user can have at most one profile and one pending email change.

```mermaid
flowchart LR
    sessions["<b>sessions</b><br/>user_id · expires_at"] --- users
    verify["<b>email_verification_tokens</b><br/>user_id · token_hash"] --- users
    change["<b>email_change_requests</b><br/>user_id · new_email"] --- users
    mail["<b>email_outbox</b><br/>user_id · status"] --- users
    users["<b>users</b><br/>id · email"]
    users --- profile["<b>student_profiles</b><br/>user_id · skills"]
    users --- reviews["<b>interview_topic_reviews</b><br/>user_id · topic_id · understood"]
    users --- friends["<b>friend_requests</b><br/>requester_id · recipient_id"]
    users --- chats["<b>direct_conversations</b><br/>id · participant_a_id · participant_b_id"]
    chats --- members["<b>direct_conversation_participants</b><br/>conversation_id · user_id"]
    chats --- messages["<b>direct_messages</b><br/>conversation_id · sender_id · body"]
    users --- members
    users --- messages
    chunks["<b>rag_chunks</b><br/>document_id · embedding"] --- docs["<b>rag_documents</b><br/>id · title · topic"]

    classDef account fill:#e0e7ff,stroke:#6366f1,color:#1e1b4b
    classDef social fill:#ccfbf1,stroke:#0d9488,color:#134e4a
    classDef atlas fill:#fef3c7,stroke:#d97706,color:#78350f
    class sessions,verify,change,mail,profile,reviews account
    class friends,chats,members,messages social
    class chunks,docs atlas
    style users fill:#3730a3,stroke:#312e81,color:#ffffff
```

<details>
<summary>View field types and relationship details</summary>

The [Prisma schema](apps/backend/prisma/schema.prisma) defines the models and their [migrations](apps/backend/prisma/migrations/). The table names below are PostgreSQL names. Fields use Prisma spelling and types. User references are UUIDs, and `?` denotes a nullable value.

| Tables | Key fields and relationships |
|---|---|
| `users` | `id UUID` is the primary key. `email String` and `googleSubject String?` are unique. `password String?` stores a hash for password accounts. `isActive Boolean` and `emailVerified Boolean` control account access. |
| `sessions`, `email_verification_tokens`, `email_change_requests`, `email_outbox` | A user can have many sessions, verification tokens and outbox entries, and one pending email change. Sessions have `expiresAt DateTime` and `revokedAt DateTime?`. Verification and change requests use `tokenHash String`. The outbox tracks `status EmailOutboxStatus` and `attempts Int`. |
| `student_profiles` | A unique `userId` links one profile to its owner. Profiles include `careerPath CareerPath?`, `skills String[]`, `avatarPath String?` and `resumePath String?`. |
| `friend_requests` | Each requester and recipient pair is unique. `status FriendRequestStatus` distinguishes pending and accepted relationships. |
| `direct_conversations`, `direct_conversation_participants`, `direct_messages` | A unique participant pair identifies a conversation. The participant key is `(conversationId, userId)` with `lastReadAt DateTime?`. Each message references a conversation and sender and stores `body String` and `createdAt DateTime`. |
| `interview_topic_reviews` | Reviews store `understood Boolean` per `(userId, topicId)`. Topic IDs are strings from the [topic catalog](apps/backend/src/modules/preparation/interview-topics.ts). |
| `rag_documents`, `rag_chunks` | Each document has a unique title/topic pair and a `contentHash String`. Its chunks are unique by `(documentId, chunkIndex)` and store `content String`, `metadata Json` and an `embedding vector(768)`. |

</details>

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
| Deployment and operations | Deploy the stack with Docker, monitor service health and performance with Prometheus and Grafana, configure alerts in Alertmanager, and centralize logs with ELK. | mel-houa |

## Modules

TalentFit has **12 candidate modules** under ft_transcendence v21.2. The 7 major modules are worth 14 points and the 5 minor modules are worth 5, for **19 potential points**. The subject requires 14 validated points and allows up to 5 bonus points. Each module must pass a working demonstration.

| Subject and module | Size | Points | Purpose and implementation | Contributors |
|---|---|---:|---|---|
| IV.1 · Frontend and backend frameworks | Major | 2 | React renders the candidate screens and Express groups API handlers by domain so both layers can evolve separately. | adzahrao, shrimech |
| IV.1 · User interaction (friends, profiles and chat) | Major | 2 | Candidates find peers through profiles, send and accept friend requests, view their friends list, remove friends and continue in persistent one-to-one chat. | adzahrao, shrimech |
| IV.1 · Real-time features | Major | 2 | WebSockets at `/api/chat/ws` deliver messages and presence changes. The client reconnects and refreshes unread state. | shrimech, adzahrao, mel-houa |
| IV.3 · Standard user management and authentication | Major | 2 | Candidates manage their identity through verified accounts, editable profile pages and uploaded avatars. Initials or a default icon appear when no photo is available. Friends can see who is online. | shrimech, adzahrao |
| IV.4 · Retrieval-augmented generation (RAG) | Major | 2 | Atlas embeds questions with Ollama, retrieves relevant pgvector chunks and supplies them to the model through OpenRouter to ground replies in interview material. | modryouc, mel-houa, shrimech, adzahrao |
| IV.7 · Prometheus and Grafana | Major | 2 | Exporters feed Prometheus, Grafana dashboards expose service health and Alertmanager routes alerts to Discord. | mel-houa |
| IV.7 · ELK log management | Major | 2 | Logstash collects service logs for Elasticsearch and Kibana. A lifecycle policy waits for the daily snapshot policy before deleting indices after 30 days. | mel-houa |
| IV.1 · ORM | Minor | 1 | Prisma migrations and typed queries keep the application and PostgreSQL schema in sync. | shrimech, mel-houa |
| IV.1 · Custom design system | Minor | 1 | Shared [theme colors and typography](apps/frontend/src/index.css), Inter, JetBrains Mono, Lucide icons and reusable React components keep public and signed-in screens consistent across light and dark themes. | adzahrao |
| IV.3 · OAuth 2.0 | Minor | 1 | Google sign-in uses a redirect, state check and callback to create or recognize an account by its verified Google identity. | shrimech, adzahrao |
| IV.1 · File upload and management | Minor | 1 | Profile media uses client and API checks, a persistent upload volume, access controls, previews, progress and deletion. | shrimech, adzahrao, mel-houa |
| IV.1 · Advanced search | Minor | 1 | Availability filtering, name sorting and cursor pagination help users find peers in a large directory. | shrimech, adzahrao |
| **Total** | | **19** | | |

The framework module counts React and Express together. User interaction covers the friends list, profiles and chat. The real-time module covers how WebSockets deliver updates and recover from disconnections.

The [design system](apps/frontend/src/assets/components/) includes ten reusable components. Account screens share `AuthCard`, `AuthMethodDivider`, `GoogleAuthButton` and `InlineNotice`. Layouts and legal pages share `BrandLink`, `ThemeButton`, `LegalDocument` and `LegalSection`. Profiles and messaging share `TalentAvatar` and `TalentContactLink`.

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

We used AI as an assistant to review our work and improve TalentFit from one version to the next. It helped us spot issues in how the frontend, backend and AI services worked together, investigate failed builds and suggest test cases we might have missed. We checked its suggestions against our code, test results and project requirements before deciding which changes to include in the next version.

Inside TalentFit, Atlas uses AI to answer interview questions. Ollama creates embeddings locally. The AI service sends the question and retrieved context to a model through OpenRouter. Avoid including confidential information in practice questions and verify technical answers against the references above.
