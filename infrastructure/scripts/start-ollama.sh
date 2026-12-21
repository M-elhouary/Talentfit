#!/bin/sh
set -eu

model=${OLLAMA_EMBEDDING_MODEL:?Embedding model is required}

ollama serve &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null && wait "$server_pid" || true' EXIT
trap 'exit 0' TERM INT 

until ollama list >/dev/null 2>&1; do
    kill -0 "$server_pid"
    sleep 2
done

ollama show "$model" >/dev/null 2>&1 || ollama pull "$model"
wait "$server_pid"
