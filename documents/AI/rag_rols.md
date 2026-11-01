# RAG Roles

This is the short implementation checklist for the RAG interview-preparation feature. It excludes DevOps for now.

## Shared target flow

```text
Frontend
   ↓
Backend API
   ↓
AI service
   ├── searches PostgreSQL + pgvector
   └── calls OpenRouter
   ↓
Backend
   ↓
Frontend
```

The browser must never call OpenRouter, PostgreSQL, or the AI service directly.

## 1. Database role

The database owner implements the storage used by RAG.

### Exact deliverables

1. Enable the PostgreSQL extension:

   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```

2. Create a migration for `rag_documents`.

   Required data:

   ```text
   id
   title
   topic
   source_url
   license_note
   content_hash
   embedding_model
   created_at
   updated_at
   ```

3. Create a migration for `rag_chunks`.

   Required data:

   ```text
   id
   document_id
   chunk_index
   content
   embedding vector(384)
   metadata JSONB
   created_at
   ```

4. Add a foreign key:

   ```text
   rag_chunks.document_id → rag_documents.id
   ```

5. Delete chunks automatically when their document is deleted.

6. Add indexes for:

   - `rag_chunks.document_id`
   - `rag_documents.topic`
   - `rag_documents.content_hash`

7. Support cosine similarity queries using pgvector.

8. Document how the AI service connects to PostgreSQL.

### Important decisions

The first embedding model is:

```text
sentence-transformers/all-MiniLM-L6-v2
```

It creates 384-dimensional vectors:

```text
embedding vector(384)
```

Use cosine similarity. If the embedding model changes later, all stored embeddings must be regenerated.

### Database does not implement

- Document reading.
- Text chunking.
- Embedding generation.
- OpenRouter calls.
- User authentication.
- Frontend endpoints.

## 2. Backend role

The backend is the trusted public API. It protects the user and communicates with the internal AI service.

### Exact deliverables

Implement:

```text
POST /api/preparation/questions
```

### Request body

```json
{
  "role": "junior-devops",
  "topic": "docker",
  "question": "What is the difference between a Docker image and a container?"
}
```

### Backend must do

1. Check that the user is authenticated.
2. Validate `role`.
3. Validate `topic`.
4. Trim and validate `question`.
5. Reject empty questions.
6. Set a maximum question length, for example 4,000 characters.
7. Apply a rate limit.
8. Call the AI service internally:

   ```text
   http://ai-service:8000/v1/ask
   ```

9. Return the AI response to the frontend.
10. Convert AI-service failures into clear HTTP errors.
11. Log failures with a request ID without logging API keys.

### Response body

```json
{
  "answer": "A Docker image is a read-only template...",
  "grounded": true,
  "sources": [
    {
      "title": "Docker Images and Containers",
      "section": "Images and Containers",
      "url": "https://example.com/source"
    }
  ]
}
```

### Suggested error behavior

```text
400  Invalid question or unsupported topic
401  User is not authenticated
403  User is not allowed
429  Rate limit exceeded
502  AI provider failure
503  AI service unavailable
```

### Backend does not implement

- Embedding generation.
- Vector similarity logic.
- OpenRouter credentials.
- Prompt design.
- Document ingestion.
- Direct frontend-to-OpenRouter access.

## 3. Frontend role

The frontend creates the student preparation experience.

### Exact location

```text
apps/frontend/src/app/features/preparation/
```

### Exact deliverables

1. Create a preparation page.
2. Show the selected role:

   ```text
   Junior DevOps Engineer
   ```

3. Show the supported topics:

   ```text
   Linux
   Networking
   Git
   Docker
   CI/CD
   Cloud
   Infrastructure as Code
   Monitoring
   Kubernetes
   ```

4. Add a topic selector.
5. Add a question input.
6. Send questions only to:

   ```text
   POST /api/preparation/questions
   ```

7. Show a loading state while waiting.
8. Show the answer.
9. Show whether the answer is grounded.
10. Show source title, section, and link.
11. Show useful error messages.
12. Prevent duplicate submissions while a request is running.

### Required UI states

```text
Empty
Loading
Success
Invalid question
Authentication error
AI service unavailable
No supporting source
```

If the response contains:

```json
"grounded": false
```

display a clear message that the answer was not supported by the current knowledge base.

### Frontend does not implement

- Authentication decisions.
- Database access.
- PostgreSQL queries.
- Embeddings.
- OpenRouter calls.
- API keys.

## 4. AI/RAG role

The AI owner implements the service under:

```text
apps/ai-service/
```

### Exact deliverables

1. Add curated documents under:

   ```text
   apps/ai-service/documents/devops/
   ```

2. Implement document loading.
3. Implement text chunking.
4. Generate embeddings with:

   ```text
   sentence-transformers/all-MiniLM-L6-v2
   ```

5. Implement the ingestion command:

   ```text
   python -m app.rag.ingest
   ```

6. Store documents and chunks in PostgreSQL.
7. Search chunks with pgvector.
8. Filter retrieval by topic when provided.
9. Send retrieved context to OpenRouter.
10. Return answers with source metadata.
11. Set `grounded: false` when relevant context is not found.
12. Never invent citations.

### AI service endpoint

```text
POST /v1/ask
```

It receives:

```json
{
  "role": "junior-devops",
  "topic": "docker",
  "question": "What is the difference between a Docker image and a container?"
}
```

It returns:

```json
{
  "answer": "A Docker image is a read-only template...",
  "grounded": true,
  "sources": [
    {
      "title": "Docker Images and Containers",
      "section": "Images and Containers",
      "url": "https://example.com/source"
    }
  ]
}
```

### AI does not implement

- User authentication.
- User authorization.
- Frontend pages.
- Preparation progress database rules.
- Hiring decisions.

## 5. Shared contract

The request and response types should be documented in:

```text
packages/contracts/http/preparation.ts
packages/contracts/schemas/preparation.ts
```

## 6. Definition of done

The first RAG feature is ready when:

- The database has `pgvector`.
- RAG documents and chunks can be stored.
- The AI ingestion command works.
- A question retrieves relevant chunks.
- OpenRouter receives the question and retrieved context.
- The backend protects the endpoint.
- The frontend displays the answer and sources.
- Unsupported questions do not receive invented citations.
- No API key appears in frontend code or responses.