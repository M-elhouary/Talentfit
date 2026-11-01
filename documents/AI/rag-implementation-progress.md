# RAG Implementation Progress

This document explains the AI/RAG work completed so far in the `ft-transcendence` project. It is written as a learning and team handoff document for the AI owner.

The current implementation is the first foundation step. It can call OpenRouter, but it is not fully RAG yet because document ingestion, retrieval, embeddings, and source grounding are still pending.

## 1. Project context

The project is a monorepo with separate application areas:

```text
apps/frontend/         React frontend
apps/backend/          Node.js/TypeScript application backend
packages/contracts/    Shared TypeScript contracts
infra/                 Docker and deployment configuration
docs/                  Product and architecture documentation
```

The team has five peer responsibilities:

| Responsibility | Main concern |
|---|---|
| Frontend | Screens, components, user interaction, loading/error states |
| Backend | Authentication, authorization, business workflows, API endpoints |
| DevOps | Containers, Compose, environments, deployment, monitoring |
| Database | PostgreSQL schema, migrations, indexes, persistence design |
| AI/RAG | Model integration, documents, retrieval, prompts, grounding, evaluation |

The AI service does not replace the backend. The backend remains the trusted application boundary and must control authentication and authorization.

## 2. Original RAG proposal reviewed

The original proposal is documented in [rag_interview_preparation.md](./rag_interview_preparation.md).

Its goal is to help a student prepare for a technical interview by:

1. Showing a curated checklist for a role.
2. Letting the student ask questions about a topic.
3. Retrieving relevant technical material.
4. Giving the retrieved material to a language model.
5. Returning an understandable answer with source references.
6. Optionally tracking which topics the student reviewed.

The checklist and reviewed-topic progress are normal application features. They belong to the main API and database. The AI/RAG part is specifically responsible for grounded technical explanations.

## 3. Architectural decision: where the AI code lives

The recommended AI service location is:

```text
apps/ai-service/
```

This makes it a peer of the existing applications instead of placing Python code inside the TypeScript API.

The service is currently planned as a Python/FastAPI application because Python has a mature ecosystem for document processing, embeddings, vector search, and model integrations.

The main API will eventually call the AI service internally:

```text
Frontend
    ↓
Node API
    ├── authenticate the student
    ├── authorize access
    ├── validate the request
    └── call the internal AI service
            ├── retrieve relevant chunks
            ├── call OpenRouter
            └── return answer and sources
```

The frontend must not call OpenRouter or the AI service directly. This protects API keys and keeps access decisions in the backend.

## 4. Documentation added

### `docs/AI/rag-project-placement.md`

This document records:

- Why the AI service belongs under `apps/ai-service/`.
- The separation between frontend, backend, database, DevOps, and AI responsibilities.
- The intended folder structure.
- The internal service deployment boundary.
- The future request flow.
- The initial MVP scope.

It prevents the team from placing model code, secrets, or application authorization in the wrong layer.

## 5. Initial folder structure created

The following structure was created as a scaffold:

```text
apps/ai-service/
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── config.py
│   ├── openrouter.py
│   └── rag/
│       ├── __init__.py
│       ├── ingest.py
│       ├── retriever.py
│       ├── pipeline.py
│       └── prompts.py
├── documents/
│   └── devops/
│       └── README.md
├── tests/
│   ├── README.md
│   └── test_openrouter.py
├── requirements.txt
├── Dockerfile
├── .env.example
├── .gitignore
└── README.md
```

### Why the RAG files are separated

- `ingest.py` will load documents, split them into chunks, create embeddings, and index them.
- `retriever.py` will search the indexed chunks for passages relevant to a question.
- `pipeline.py` will coordinate retrieval, prompt construction, and generation.
- `prompts.py` will hold the instructions for grounded answers.

These files are currently placeholders. They were separated early so the team has a clear place for each responsibility instead of placing all AI logic in one large file.

## 6. Integration locations created

These folders identify the future boundaries with the rest of the system:

### Backend preparation module

`apps/backend/src/modules/preparation/`

This will own:

- Interview roles.
- Curated topic checklists.
- Topic descriptions.
- Topic importance levels.
- Per-student reviewed status.
- Progress queries and updates.

This data belongs in the main PostgreSQL database and should be implemented by the backend/database owners.

### Backend AI interview gateway

`apps/backend/src/modules/ai/interview/`

This will eventually:

- Receive authenticated application requests.
- Validate interview questions.
- Enforce authorization and rate limits.
- Call `ai-service` over the internal network.
- Return the public response shape.

The gateway prevents the browser from bypassing the backend.

### Frontend preparation feature

`apps/frontend/src/app/features/preparation/`

This will eventually contain:

- Preparation checklist UI.
- Topic pages.
- Chat or question form.
- Loading and error states.
- Source references.
- Mark-as-reviewed controls.
- Progress indicators.

The frontend owner can build the UI against an agreed contract without knowing OpenRouter implementation details.

### Shared contracts

These files were created as placeholders:

- `packages/contracts/http/preparation.ts`
- `packages/contracts/schemas/preparation.ts`

They will contain shared request and response definitions once the backend and AI owners agree on the public API shape.

## 7. OpenRouter integration implemented

### Dependencies

[requirements.txt](../../apps/ai-service/requirements.txt) now includes:

- `fastapi`: HTTP API framework.
- `httpx`: asynchronous HTTP client used to call OpenRouter.
- `uvicorn`: local and container server for FastAPI.

The versions are pinned so all team members and CI use compatible versions.

### Configuration

[config.py](../../apps/ai-service/app/config.py) reads configuration from environment variables:

```text
OPENROUTER_API_KEY
OPENROUTER_MODEL
OPENROUTER_SITE_URL
OPENROUTER_APP_NAME
AI_SERVICE_PORT
```

The API key is not hard-coded. It must never be placed in Python source, frontend code, or committed files.

The model is configurable so the team can change models without changing application code:

```text
OPENROUTER_MODEL=openai/gpt-4o-mini
```

The default model is only a starting value. The team should evaluate model quality, cost, context limits, latency, and OpenRouter availability before treating it as final.

### OpenRouter client

[openrouter.py](../../apps/ai-service/app/openrouter.py) contains `OpenRouterClient`.

Its responsibilities are:

1. Check that an API key is configured.
2. Build a chat-completions request.
3. Send the request to OpenRouter.
4. Read the answer from the response.
5. Reject failed HTTP responses.
6. Reject unexpected response structures.
7. Reject empty answers.
8. Translate provider failures into service-level errors.

The client also sends optional OpenRouter attribution headers:

- `HTTP-Referer`
- `X-Title`

Provider-specific code stays in the AI service instead of spreading through the backend and frontend.

### FastAPI endpoints

[main.py](../../apps/ai-service/app/main.py) currently exposes:

```text
GET  /health
POST /v1/ask
```

`GET /health` reports whether the service is running and whether an OpenRouter key is configured. It does not return the key.

`POST /v1/ask` accepts:

```json
{
  "question": "Explain the difference between a Docker image and a container."
}
```

It currently returns:

```json
{
  "answer": "The model answer...",
  "sources": [],
  "grounded": false
}
```

The empty `sources` list and `grounded: false` are intentional. At this stage the answer comes directly from the model and has not been supported by retrieved documents.

## 8. Container and environment changes

The AI service Dockerfile is located at:

[apps/ai-service/Dockerfile](../../apps/ai-service/Dockerfile)

It:

1. Uses a Python base image.
2. Installs the pinned Python dependencies.
3. Copies the AI application and document directory.
4. Exposes port `8000`.
5. Starts the service with Python.

The AI service was added to both:

- [compose.dev.yaml](../../compose.dev.yaml)
- [compose.yaml](../../compose.yaml)

In development it is available on `127.0.0.1:8000`. In production Compose it is internal-only through the Docker network and is not published directly to the host.

The root [.env.example](../../.env.example) now documents the OpenRouter variables. The real `.env` file remains ignored by Git.

## 9. Tests added

[test_openrouter.py](../../apps/ai-service/tests/test_openrouter.py) tests:

1. A successful model response.
2. Authorization header construction.
3. Configured model selection.
4. Failure when no API key exists.
5. Health response behavior.
6. The fact that the API key is not exposed in the health response.

The tests use `httpx.MockTransport`, so they do not call OpenRouter and do not consume API credits. This is important for repeatable local and CI tests.

Validation completed:

```text
3 tests passed
Python syntax validation passed
```

Docker Compose validation could not be run in the development terminal because Docker was not installed or available on the PATH.

## 10. What exists now versus what does not

### Exists now

```text
Question → FastAPI → OpenRouter → Answer
```

There is:

- A Python service scaffold.
- Environment-based provider configuration.
- A protected server-side OpenRouter key.
- A working model request client.
- A small HTTP endpoint.
- Unit tests with no real provider calls.
- Development and production Compose service definitions.

### Does not exist yet

This is still not complete RAG. The following are pending:

- Curated technical documents.
- Document metadata format.
- Text extraction.
- Chunking strategy.
- Embedding model selection.
- Vector storage.
- Ingestion command or job.
- Semantic retrieval.
- Prompt assembly with retrieved context.
- Source citations generated from retrieved metadata.
- Unsupported-question behavior based on retrieval confidence.
- End-to-end API gateway from the Node backend.
- Preparation database models and migrations.
- Frontend checklist and question UI.

## 11. Team ownership and collaboration boundary

### AI owner

The AI owner is responsible for:

- OpenRouter client behavior.
- Prompt design.
- Document preparation and metadata.
- Chunking and embeddings.
- Retrieval quality.
- Grounding and citation behavior.
- AI-specific tests and evaluation cases.
- Model cost and latency observations.
- Communicating the AI service contract to backend and frontend owners.

The AI owner should not independently implement:

- User authentication.
- Student authorization.
- PostgreSQL application migrations.
- Frontend screens.
- Docker production operations.

### Backend owner

The backend owner integrates the AI service through the authenticated API gateway. The backend decides whether a student may use the feature.

### Database owner

The database owner works on:

- Interview roles and topic tables.
- Reviewed-topic records.
- Any approved vector storage schema, if PostgreSQL with `pgvector` is selected.

The checklist tables and vector tables should be treated as separate concerns even if they use the same PostgreSQL server.

### Frontend owner

The frontend owner consumes the backend contract and displays:

- Checklist data.
- AI answers.
- Sources.
- Loading and failure states.
- Reviewed progress.

The frontend must not receive the OpenRouter key.

### DevOps owner

The DevOps owner manages:

- Compose service configuration.
- Environment injection.
- Secret handling.
- Health checks.
- Internal networking.
- Resource limits.
- Deployment and monitoring.

## 12. Next implementation milestones

The recommended order is:

### Milestone 2: curated documents and chunking

Add a small, legally usable set of technical documents for one role, initially Junior DevOps Engineer. Define metadata such as title, topic, section, source URL, and license/source note. Implement deterministic chunking and tests.

### Milestone 3: embeddings and retrieval

Choose an embedding provider and vector storage approach. Index chunks and test retrieval with known questions. Measure whether the expected topic appears in the top results.

### Milestone 4: grounded generation

Change the prompt pipeline from:

```text
Question → model
```

to:

```text
Question + retrieved chunks → model
```

Return source metadata and set `grounded: true` only when the answer is based on retrieved context.

### Milestone 5: backend integration

Add the authenticated Node API gateway. The frontend should call the Node API, not the Python service.

### Milestone 6: preparation data

Add interview roles, topics, and reviewed-topic progress to the main database through the normal backend/database workflow.

### Milestone 7: frontend integration

Connect the preparation page, topic views, question form, answer display, source references, and reviewed status.

### Milestone 8: evaluation and reliability

Test:

- Questions clearly covered by the documents.
- Questions covered by a different topic.
- Questions not covered by the knowledge base.
- Prompt-injection text inside documents.
- Empty and oversized questions.
- Provider failures and timeouts.
- Missing API key.
- Rate limits and unauthorized access.

## 13. Important current limitation

The current endpoint is a provider smoke test, not a production-ready public feature. It is useful because it proves the first external dependency and gives the team a stable foundation. The next meaningful AI work is not adding more model features; it is building a small, testable knowledge base and proving that retrieval selects the right evidence before generation.
