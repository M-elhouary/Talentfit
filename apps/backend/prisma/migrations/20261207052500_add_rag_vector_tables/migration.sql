CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE "rag_documents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "license_note" TEXT,
    "content_hash" TEXT NOT NULL,
    "embedding_model" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rag_documents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "rag_chunks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "document_id" UUID NOT NULL,
    "chunk_index" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "embedding" vector(384) NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rag_chunks_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "rag_documents_title_topic_key"
    ON "rag_documents"("title", "topic");
CREATE INDEX "rag_documents_topic_idx"
    ON "rag_documents"("topic");
CREATE UNIQUE INDEX "rag_chunks_document_id_chunk_index_key"
    ON "rag_chunks"("document_id", "chunk_index");
CREATE INDEX "rag_chunks_embedding_idx"
    ON "rag_chunks"
    USING hnsw ("embedding" vector_cosine_ops);

ALTER TABLE "rag_chunks"
    ADD CONSTRAINT "rag_chunks_document_id_fkey"
    FOREIGN KEY ("document_id")
    REFERENCES "rag_documents"("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE;
