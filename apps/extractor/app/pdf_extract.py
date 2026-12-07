from __future__ import annotations

from io import BytesIO
from typing import Optional


def _try_pypdf(file_bytes: bytes) -> str:
    try:
        from pypdf import PdfReader
        print("DEBUG pypdf import => OK")
    except Exception as e:
        print("DEBUG pypdf import => FAILED", repr(e))
        return ""

    try:
        reader = PdfReader(BytesIO(file_bytes))
        parts: list[str] = []
        for page in reader.pages:
            try:
                txt = page.extract_text() or ""
            except Exception:
                txt = ""
            if txt:
                parts.append(txt)
        return "\n".join(parts).strip()
    except Exception as e:
        print("DEBUG pypdf read => FAILED", repr(e))
        return ""


def _try_pymupdf(file_bytes: bytes) -> str:
    try:
        import fitz
        print("DEBUG fitz import => OK")
    except Exception as e:
        print("DEBUG fitz import => FAILED", repr(e))
        return ""

    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        parts: list[str] = []
        for page in doc:
            try:
                txt = page.get_text("text") or ""
            except Exception:
                txt = ""
            if txt:
                parts.append(txt)
        return "\n".join(parts).strip()
    except Exception as e:
        print("DEBUG fitz read => FAILED", repr(e))
        return ""


def _extract_pdf_text_core(file_bytes: bytes) -> str:
    text = _try_pymupdf(file_bytes)
    if text:
        return text

    text = _try_pypdf(file_bytes)
    if text:
        return text

    raise RuntimeError(
        "PDF text extraction failed. Install at least one supported backend: "
        "PyMuPDF (fitz) or pypdf."
    )


# ------------------------------------------------------------------
# Compatibility aliases expected by text_extractors.py / main.py
# ------------------------------------------------------------------

def extract_text_from_pdf_bytes(file_bytes: bytes) -> str:
    return _extract_pdf_text_core(file_bytes)


def extract_pdf_text_from_bytes(file_bytes: bytes) -> str:
    return _extract_pdf_text_core(file_bytes)


def extract_text_from_pdf(file_bytes: bytes) -> str:
    return _extract_pdf_text_core(file_bytes)


def extract_pdf_text(file_bytes: bytes) -> str:
    return _extract_pdf_text_core(file_bytes)