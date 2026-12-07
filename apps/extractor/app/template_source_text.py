from __future__ import annotations

from typing import Any, Dict, List

from app.db import get_supabase


def _clean(v: Any) -> str:
    if v is None:
        return ""
    if isinstance(v, (int, float, bool)):
        return str(v)
    if isinstance(v, list):
        return ", ".join([str(x).strip() for x in v if str(x).strip()])
    return str(v).strip()


def _add_block(lines: List[str], title: str, value: Any) -> None:
    val = _clean(value)
    if not val:
        return
    lines.append(f"{title}:\n{val}\n")


def _fetch_latest_template_answer_rows(startup_id: str, doc_type: str) -> List[Dict[str, Any]]:
    supabase = get_supabase()

    sub_res = (
        supabase.table("startup_template_submissions")
        .select("id, doc_type, updated_at")
        .eq("startup_id", startup_id)
        .eq("doc_type", doc_type)
        .order("updated_at", desc=True)
        .limit(1)
        .execute()
    )

    submissions = sub_res.data or []
    if not submissions:
        raise RuntimeError(
            f"No startup_template_submissions row found for startup_id={startup_id}, doc_type={doc_type}"
        )

    submission_id = submissions[0]["id"]

    ans_res = (
        supabase.table("startup_template_answers")
        .select("field_key, value_json, normalized_value, is_missing, is_valid")
        .eq("submission_id", submission_id)
        .execute()
    )

    rows = ans_res.data or []
    if not rows:
        raise RuntimeError(
            f"No startup_template_answers rows found for submission_id={submission_id}"
        )

    return rows


def build_text_from_template_answers(startup_id: str, doc_type: str) -> str:
    """
    Fetch latest template answers for (startup_id, doc_type) and build
    deterministic LLM-safe source text.
    """
    rows = _fetch_latest_template_answer_rows(startup_id=startup_id, doc_type=doc_type)

    data: Dict[str, Any] = {}
    for r in rows:
        key = r.get("field_key")
        if not key:
            continue
        # normalized_value varsa onu kullan, yoksa value_json fallback
        val = r.get("normalized_value")
        if val in (None, "", []):
            val = r.get("value_json")
        data[str(key)] = val

    lines: List[str] = []

    lines.append(f"DOCUMENT TYPE: {str(doc_type).upper()}\n")

    _add_block(lines, "STARTUP NAME", data.get("startup_name"))
    _add_block(lines, "TAGLINE", data.get("tagline"))
    _add_block(lines, "WEBSITE", data.get("website"))
    _add_block(lines, "LOCATION", data.get("hq_location"))
    _add_block(lines, "SECTOR", data.get("sector"))
    _add_block(lines, "STAGE", data.get("stage"))

    _add_block(lines, "PROBLEM", data.get("problem"))
    _add_block(lines, "SOLUTION", data.get("solution"))
    _add_block(lines, "PRODUCT", data.get("product"))

    _add_block(lines, "TARGET CUSTOMER", data.get("target_customer"))
    _add_block(lines, "MARKET SIZE", data.get("market_size"))
    _add_block(lines, "COMPETITION", data.get("competition"))

    _add_block(lines, "BUSINESS MODEL", data.get("business_model"))
    _add_block(lines, "GO TO MARKET", data.get("go_to_market"))

    _add_block(lines, "TRACTION SUMMARY", data.get("traction_summary"))

    lines.append("FUNDRAISING INFORMATION:\n")
    _add_block(lines, "FUNDRAISING STATUS", data.get("fundraising_status"))
    _add_block(lines, "ASK AMOUNT USD", data.get("ask_amount"))
    _add_block(lines, "USE OF FUNDS", data.get("use_of_funds"))

    _add_block(lines, "TEAM SUMMARY", data.get("team_summary"))
    _add_block(lines, "WHY NOW", data.get("why_now"))

    text = "\n".join(lines).strip()
    if not text:
        raise RuntimeError(
            f"Template answers were found but produced empty text for startup_id={startup_id}, doc_type={doc_type}"
        )

    return text