# AI service

The FastAPI service provides grounded interview-preparation answers. It embeds
curated Markdown documents and questions with Gemini, retrieves topic-matched
chunks from PostgreSQL/pgvector, and sends the question and retrieved context
to OpenRouter for answer generation.

## Required configuration

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Gemini embedding API key |
| `OPENROUTER_API_KEY` | OpenRouter answer-generation API key |
| `DATABASE_URL` | PostgreSQL connection string for the RAG tables |

Optional settings are `GEMINI_EMBEDDING_MODEL` (defaults to
`gemini-embedding-001`), `OPENROUTER_MODEL`, `OPENROUTER_SITE_URL`,
`OPENROUTER_APP_NAME`, `RAG_TOP_K` (defaults to `5`),
`RAG_MIN_SIMILARITY` (defaults to `0.25`), `RAG_CHUNK_SIZE` (defaults to
`1200`), and `RAG_CHUNK_OVERLAP` (defaults to `150`).

The Gemini embedding request asks for 384 dimensions. The database schema must
therefore provide a `vector(384)` column. Database migrations and table
ownership remain with the database role; this service does not create tables.
The database role must provide generated IDs for both tables.
It expects:

- `rag_documents`: `id`, `title`, `topic`, `source_url`, `license_note`,
  `content_hash`, `embedding_model`, `created_at`, and `updated_at`.
- `rag_chunks`: `id`, `document_id`, `chunk_index`, `content`, `embedding`,
  `metadata`, and `created_at`.

## Adding knowledge sources

Place licensed or original Markdown reference files under
`documents/devops/`. Each source needs frontmatter with a title, topic, and
license note; a source URL is optional:

```markdown
---
title: Docker Images and Containers
topic: docker
source_url: https://docs.example.org/containers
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
source metadata, and a `grounded` flag. If no chunk passes the configured
similarity threshold, the service returns an unsupported-answer message without
calling OpenRouter.
