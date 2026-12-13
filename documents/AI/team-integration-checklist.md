# AI Team Integration Checklist

This checklist records what the AI owner needs from the other project roles to
finish and integrate the interview-preparation RAG feature. It is a request for
contracts and setup details, not a request for other teammates to implement AI
logic.

## Backend teammate — RAG database ownership

Backend owns the RAG tables and migration. Please implement the schema in
[`backend-rag-database-requirements.md`](backend-rag-database-requirements.md)
and confirm:

- [ ] The migration enables PostgreSQL `pgvector` and creates both RAG tables.
- [ ] Both tables use database-generated UUID IDs, timestamps, and the specified
  foreign key/delete behavior.
- [ ] Confirmation that `rag_chunks.embedding` is `vector(768)`, matching the
  `nomic-embed-text:v1.5` embedding configuration used by the AI service.
- [ ] Chunk metadata is JSONB and includes `section` and `topic`.
- [ ] Required document/topic and cosine-similarity indexes are present.
- [ ] There is no `source_url` column and source URLs are not part of this
  version of the RAG data or response contract.
- [ ] The migration name/version and how I can verify the schema is applied in
  the shared development database.
- [ ] The AI service receives the database connection through the approved
  secret/configuration mechanism with only the required table permissions. Do
  not send database passwords in chat or commit them to the repository.

**Why:** The AI service ingests chunks and queries the vector tables, but it
does not create or migrate database tables. The schema and vector dimension
must match the AI service exactly. The document identity is `(title, topic)`;
the content hash and embedding-model name let ingestion skip unchanged files.

## Backend teammate

Please confirm and provide:

- [ ] The public backend endpoint the frontend should call, including its
  request and response examples.
- [ ] The internal AI-service URL, method, and request fields. The current AI
  endpoint expects `POST /v1/ask` with `role`, `topic`, and `question`.
- [ ] The canonical role and topic identifiers the backend will send (for
  example, `junior-devops` and `linux`), including how unsupported values are
  rejected.
- [ ] Which authentication and authorization checks happen before the backend
  calls the AI service. The browser should not call the AI service or model
  providers directly.
- [ ] The timeout and error contract expected from the AI service, including
  how AI errors become the backend's standard error response and retain a
  request ID.
- [ ] A trusted way to pass the authenticated user's identifier or rate-limit
  identity to the AI service, if AI-side limits must be per user. The backend
  must derive this identity after authentication; the AI service must not trust
  an arbitrary identity supplied by the browser.
- [ ] Confirmation of the rate-limit boundary and behavior so the AI-side limit
  is compatible with the backend gateway and is not accidentally bypassed or
  applied twice.

**Ownership note:** Per the updated team agreement, I own AI error handling and
rate limiting even if older role documents assign rate limiting to Backend.
Backend still owns authentication, authorization, and the trusted identity
handoff needed to apply a per-user limit safely.

## Frontend teammate

Please confirm and provide:

- [ ] The first-version user flow: select role, choose a topic, ask a question,
  and ask follow-ups.
- [ ] The exact public request and response shape the frontend will use through
  the backend.
- [ ] How the UI should display answer sources (`title` and `section`)
  and an answer where `grounded` is `false`.
- [ ] Required loading, empty, retry, validation, and service-error states.
- [ ] Whether answers should stream in the first version. If streaming is
  required, agree on the UI behavior and event contract before implementation;
  the current AI RAG endpoint returns a normal JSON response.
- [ ] Whether Markdown/code formatting is needed in answers and whether image
  generation is actually part of this first-version experience.
- [ ] The desired maximum question length and any UX needs for duplicate
  submissions or follow-up conversation context.

**Why:** The AI response and any streaming behavior should match what the UI can
display. Sources and unsupported answers need explicit UI treatment.

## DevOps teammate

Please confirm and provide:

- [ ] The AI service's internal hostname, port, startup command, and health-check
  path in development and deployment.
- [ ] How the AI container receives `OLLAMA_BASE_URL`,
  `OLLAMA_EMBEDDING_MODEL`, `OPENROUTER_API_KEY`, and `DATABASE_URL` through
  configuration/secrets. Share the injection method, not secret values.
- [ ] Whether the AI service can reach PostgreSQL and Ollama on its runtime
  network, and make outbound HTTPS requests to OpenRouter.
- [ ] How `nomic-embed-text:v1.5` is made available to Ollama in each
  environment.
- [ ] The supported Python version and any container resource or request-timeout
  limits that affect embedding and generation.
- [ ] How curated Markdown files under `apps/ai-service/documents/devops/` are
  included in the deployed service.
- [ ] How to run the one-off ingestion command in the target environment:
  `python -m app.rag.ingest`.
- [ ] How health status, provider/database configuration problems, and service
  failures should be surfaced to monitoring without logging API keys or
  database credentials.

**Why:** RAG depends on database connectivity, provider secrets, outbound
network access, and an ingestion run. The AI code does not change deployment
configuration.

## AI-owner items to bring to the discussion

- [ ] The current AI request shape: `role`, `topic`, and `question`.
- [ ] The current response shape: `answer`, `sources`, and `grounded`.
- [ ] The Ollama model `nomic-embed-text:v1.5` and its 768-dimensional vector
  requirement.
- [ ] The document frontmatter format: `title` and `topic`, with optional
  `license_note`; there is no URL field.
- [ ] A small, legally usable initial document set for the supported role and
  topics. The old AI service did not contain a ready-to-ingest reference
  corpus.
- [ ] The measured retrieval threshold and example questions used to check
  retrieval quality.
- [ ] The AI-side error categories, rate-limit policy, and any agreed streaming
  event format.

## Ready-to-integrate checklist

Before calling the feature integrated, confirm that:

- [ ] The database schema is applied and matches the AI service's expected
  columns and vector dimension.
- [ ] DevOps has configured runtime connectivity and secrets without exposing
  them to the frontend or repository.
- [ ] The AI service has curated documents ingested successfully.
- [ ] Backend and frontend agree on their public API contract, while the
  backend-to-AI internal contract is also confirmed.
- [ ] The UI displays grounded status, sources, and unsupported answers
  correctly.
- [ ] The team has agreed where authentication, rate limiting, request IDs, and
  error translation happen.
- [ ] End-to-end tests cover a supported question, a topic mismatch, an
  unsupported question, and provider/database failures.
