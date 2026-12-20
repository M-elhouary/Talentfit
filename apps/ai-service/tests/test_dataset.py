from pathlib import Path

from app.config import load_settings
from app.rag.chunking import chunk_markdown
from app.rag.ingest import parse_document


def test_interview_dataset() -> None:
    dataset = Path(__file__).resolve().parents[1] / "documents" / "dataset"
    files = [p for p in dataset.rglob("*.md") if p.name.lower() != "readme.md"]
    assert files
    settings = load_settings()
    for path in files:
        document = parse_document(path)
        assert chunk_markdown(document.content, settings.rag_chunk_size, settings.rag_chunk_overlap), path
