DROP INDEX IF EXISTS "rag_chunks_embedding_idx";

-- Existing 384-dimensional Gemini vectors are incompatible with Nomic v1.5.
TRUNCATE TABLE "rag_chunks";

ALTER TABLE "rag_chunks"
    ALTER COLUMN "embedding" TYPE vector(768)
    USING "embedding"::vector(768);

CREATE INDEX "rag_chunks_embedding_idx"
    ON "rag_chunks"
    USING hnsw ("embedding" vector_cosine_ops);
