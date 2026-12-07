from __future__ import annotations

from typing import Optional


def _import_pdf_extract_module():
    try:
        import app.pdf_extract as pdf_extract_module
        return pdf_extract_module
    except Exception as e:
        raise ImportError(f"Could not import app.pdf_extract: {e}") from e


def _extract_pdf_text(file_bytes: bytes) -> str:
    pdf_extract_module = _import_pdf_extract_module()

    print("DEBUG pdf_extract module =>", pdf_extract_module)
    print("DEBUG pdf_extract file =>", getattr(pdf_extract_module, "__file__", None))
    print("DEBUG pdf_extract dir =>", dir(pdf_extract_module))

    candidate_names = (
        "extract_text_from_pdf_bytes",
        "extract_pdf_text_from_bytes",
        "extract_text_from_pdf",
        "extract_pdf_text",
    )

    for fn_name in candidate_names:
        fn = getattr(pdf_extract_module, fn_name, None)
        print("DEBUG checking:", fn_name, fn)
        if callable(fn):
            text = fn(file_bytes)
            if text is None:
                return ""
            return str(text)

    raise AttributeError(
        "No supported PDF extraction function found in app.pdf_extract. "
        "Expected one of: extract_text_from_pdf_bytes, "
        "extract_pdf_text_from_bytes, extract_text_from_pdf, extract_pdf_text"
    )


def _extract_plain_text(file_bytes: bytes) -> str:
    for enc in ("utf-8", "utf-8-sig", "cp1254", "latin-1"):
        try:
            return file_bytes.decode(enc, errors="ignore").strip()
        except Exception:
            continue
    return ""


def _extract_docx_text(file_bytes: bytes) -> str:
    try:
        from io import BytesIO
        from docx import Document  # type: ignore
    except Exception:
        return ""

    try:
        doc = Document(BytesIO(file_bytes))
        parts = []
        for para in doc.paragraphs:
            txt = (para.text or "").strip()
            if txt:
                parts.append(txt)
        return "\n".join(parts).strip()
    except Exception:
        return ""


def _normalize_extension(filename: Optional[str]) -> str:
    if not filename:
        return ""
    filename = filename.lower().strip()
    if "." not in filename:
        return ""
    return filename.rsplit(".", 1)[-1]


def extract_text_from_bytes(
    file_bytes: bytes,
    *,
    filename: Optional[str] = None,
    mime_type: Optional[str] = None,
) -> str:
    """
    Main entry point used by main.py.
    Supports:
      - PDF
      - DOCX
      - TXT / generic text
    """
    ext = _normalize_extension(filename)
    mt = (mime_type or "").lower().strip()

    # PDF
    if mt == "application/pdf" or ext == "pdf":
        text = _extract_pdf_text(file_bytes)
        return text.strip()

    # DOCX
    if (
        mt == "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        or ext == "docx"
    ):
        text = _extract_docx_text(file_bytes)
        return text.strip()

    # Plain text / fallback
    text = _extract_plain_text(file_bytes)
    return text.strip()