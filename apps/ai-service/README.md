# AI/RAG service

This Python service will provide retrieval-augmented explanations for the interview-preparation feature.

The main Node API is the only public application boundary. The service must not make authorization decisions.

## Current milestone: OpenRouter connection

The first milestone is intentionally not RAG yet. It verifies that the service can:

1. Read `OPENROUTER_API_KEY` from the environment.
2. Send a question to OpenRouter's chat-completions API.
3. Return the model answer from `POST /v1/ask`.

The API key must stay in the root `.env` file or the process environment. Never put it in source files, frontend code, or committed documentation.

For local development, copy the root `.env.example` to `.env`, set `OPENROUTER_API_KEY`, and start the service through Compose. The development service is available at `http://127.0.0.1:8000`.

Example request:

```powershell
Invoke-RestMethod `
  -Uri http://127.0.0.1:8000/v1/ask `
  -Method Post `
  -ContentType "application/json" `
  -Body '{"question":"Explain the difference between a Docker image and a container."}'
```

The response currently has an empty `sources` list and `grounded: false` because document ingestion and retrieval are the next milestone.
