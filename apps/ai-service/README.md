# AI service

The FastAPI service provides grounded interview-preparation answers. It embeds
curated Markdown documents and questions with local Ollama embeddings, retrieves
topic-matched chunks from PostgreSQL/pgvector, and sends the question and
retrieved context to OpenRouter for answer generation.

## Required configuration

| Variable | Purpose |
| --- | --- |
| `OLLAMA_BASE_URL` | Ollama HTTP URL (default `http://ollama:11434`) |
| `OLLAMA_EMBEDDING_MODEL` | Embedding model (default `nomic-embed-text:v1.5`) |
| `OPENROUTER_API_KEY` | OpenRouter answer-generation API key |
| `DATABASE_URL` | PostgreSQL connection string for the RAG tables |
| `LOG_FILE` | Optional JSON log file path; logs are always written to stdout |

Optional settings are `OPENROUTER_MODEL`, `OPENROUTER_SITE_URL`,
`OPENROUTER_APP_NAME`, `RAG_TOP_K` (defaults to `5`),
`RAG_MIN_SIMILARITY` (defaults to `0.25`), `RAG_CHUNK_SIZE` (defaults to
`1200`), and `RAG_CHUNK_OVERLAP` (defaults to `150`).

The service writes one JSON log event per line to stdout. When `LOG_FILE` is
set, it also appends the same events to that file. HTTP request logs preserve a
valid incoming `X-Request-Id` (or generate one) and return it in the response
header. Logs include request status and latency plus safe provider, retrieval,
and generation metadata; they never include prompts, answers, retrieved text,
or credentials.

Ollama uses the `search_document:` and `search_query:` prefixes required by
Nomic and returns 768-dimensional vectors. The database must therefore provide
a `vector(768)` column; coordinate the required schema migration with Backend.
This service does not create tables. Both tables need database-generated IDs.
It expects:

- `rag_documents`: `id`, `title`, `topic`, `license_note`, `content_hash`,
  `embedding_model`, `created_at`, and `updated_at`.
- `rag_chunks`: `id`, `document_id`, `chunk_index`, `content`, `embedding`,
  `metadata`, and `created_at`.

## Adding knowledge sources

Place licensed or original Markdown reference files under
`documents/devops/`. Each source needs frontmatter with a title and topic.
`license_note` is optional. Source URLs are not part of the ingestion or
citation contract:

```markdown
---
title: Docker Images and Containers
topic: docker
license_note: Used under the source documentation license.
---

Reference material goes here.
```

From `apps/ai-service`, run the ingestion command:

```text
python -m app.rag.ingest
```

Ingestion is repeatable: unchanged documents using the same embedding model
are skipped, while changed documents have their stored chunks replaced.

## API

`POST /v1/ask` accepts `role`, `topic`, and `question`. It returns an answer,
source metadata (`title` and `section`), and a `grounded` flag. If no chunk
passes the configured similarity threshold, the service returns an
unsupported-answer message without calling OpenRouter.
