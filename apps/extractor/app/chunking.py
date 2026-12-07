from typing import List


def chunk_text(
    text: str,
    *,
    chunk_size: int = 5000,
    overlap: int = 500,
) -> List[str]:
    """
    Uzun text'i sabit ve kontrollü chunk'lara böler.
    overlap sayesinde sınırdaki bilgi kaybolmaz.
    """
    clean = (text or "").strip()
    if not clean:
        return []

    if chunk_size <= 0:
        raise ValueError("chunk_size must be > 0")

    if overlap < 0:
        raise ValueError("overlap must be >= 0")

    if overlap >= chunk_size:
        raise ValueError("overlap must be smaller than chunk_size")

    chunks: List[str] = []
    start = 0
    text_len = len(clean)

    while start < text_len:
        end = min(start + chunk_size, text_len)
        chunk = clean[start:end].strip()
        if chunk:
            chunks.append(chunk)

        if end >= text_len:
            break

        start = end - overlap

    return chunks