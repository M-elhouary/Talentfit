"""Deterministic Markdown chunking with section metadata."""

from dataclasses import dataclass
import re


_HEADING = re.compile(r"^#{1,6}\s+(.+?)\s*#*\s*$")


@dataclass(frozen=True)
class TextChunk:
    content: str
    section: str | None


def chunk_markdown(
    text: str,
    chunk_size: int,
    chunk_overlap: int,
) -> list[TextChunk]:
    if chunk_size < 1 or not 0 <= chunk_overlap < chunk_size:
        raise ValueError("Chunk overlap must be non-negative and smaller than size")

    sections: list[tuple[str | None, str]] = []
    current_section: str | None = None
    current_lines: list[str] = []
    for line in text.splitlines():
        heading = _HEADING.match(line.strip())
        if heading:
            sections.append((current_section, "\n".join(current_lines).strip()))
            current_section = heading.group(1).strip()
            current_lines = []
        else:
            current_lines.append(line)
    sections.append((current_section, "\n".join(current_lines).strip()))

    chunks: list[TextChunk] = []
    for section, body in sections:
        paragraphs = [
            part.strip() for part in re.split(r"\n\s*\n", body) if part.strip()
        ]
        buffered: list[str] = []
        buffered_length = 0

        def flush_buffer() -> None:
            nonlocal buffered_length
            if buffered:
                chunks.append(TextChunk("\n\n".join(buffered), section))
                buffered.clear()
                buffered_length = 0

        for paragraph in paragraphs:
            if len(paragraph) > chunk_size:
                flush_buffer()
                chunks.extend(
                    TextChunk(part, section)
                    for part in _split_long_text(paragraph, chunk_size, chunk_overlap)
                )
                continue

            next_length = buffered_length + (2 if buffered else 0) + len(paragraph)
            if buffered and next_length > chunk_size:
                flush_buffer()
            buffered.append(paragraph)
            buffered_length += (2 if buffered_length else 0) + len(paragraph)
        flush_buffer()

    return chunks


def _split_long_text(text: str, chunk_size: int, chunk_overlap: int) -> list[str]:
    pieces: list[str] = []
    start = 0
    while start < len(text):
        end = min(start + chunk_size, len(text))
        if end < len(text):
            boundary = text.rfind(" ", start, end)
            if boundary > start:
                end = boundary
        piece = text[start:end].strip()
        if piece:
            pieces.append(piece)
        if end >= len(text):
            break
        start = max(start + 1, end - chunk_overlap)
    return pieces
