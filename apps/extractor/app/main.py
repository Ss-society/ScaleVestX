import json
import re
import traceback
from typing import Any, Dict, List, Optional, Set, Tuple

from app.chunking import chunk_text
from app.db import (
    complete_startup_document_job,
    fail_startup_document_job,
    get_startup_document_by_id,
    take_one_startup_document_job,
)
from app.ollama_client import OllamaClient
from app.prompts import build_extraction_prompt
from app.schemas import (
    merge_llm_outputs,
    normalize_llm_output_to_insight_payload,
)
from app.storage import download_file_bytes
from app.template_source_text import build_text_from_template_answers
from app.text_extractors import extract_text_from_bytes


ALLOWED_DOC_TYPES = {
    "pitch_deck",
    "financials",
    "traction_report",
    "cap_table",
    "one_pager",
    "data_room_other",
}

PASS_ALLOWED_FIELDS: Dict[str, Set[str]] = {
    "identity_core": {"identity", "summary"},
    "problem_solution_product": {"problem_solution", "product"},
    "market_business": {"market", "business_model", "go_to_market"},
    "traction_financials": {"traction", "financials", "fundraising"},
    "team_competition_risk": {"team", "competition", "risks", "supporting_points"},
    "strategy_roadmap": {"strategy", "summary"},
}

PASS_DROP_PRIORITY = [
    "strategy_roadmap",
    "team_competition_risk",
    "traction_financials",
    "market_business",
    "problem_solution_product",
    "identity_core",
]

PASS_TARGET_CHUNK_COUNTS: Dict[str, int] = {
    "identity_core": 2,
    "problem_solution_product": 3,
    "market_business": 3,
    "traction_financials": 3,
    "team_competition_risk": 3,
    "strategy_roadmap": 3,
}

PASS_MIN_SCORE_TO_INCLUDE: Dict[str, int] = {
    "identity_core": 2,
    "problem_solution_product": 3,
    "market_business": 3,
    "traction_financials": 3,
    "team_competition_risk": 3,
    "strategy_roadmap": 3,
}

PASS_KEYWORDS: Dict[str, List[str]] = {
    "identity_core": [
        "about", "overview", "startup", "company", "platform", "one-liner", "tagline",
        "vision", "mission", "identity", "girişim", "şirket", "platform", "hakkında",
        "özet", "vizyon", "misyon", "seed", "pre-seed", "stage", "founded", "kuruldu",
        "hq", "headquarters", "website", "founded in", "founded by",
    ],
    "problem_solution_product": [
        "problem", "pain", "solution", "product", "workflow", "engine", "system",
        "feature", "architecture", "xai", "ai", "llm", "decision", "matchscore",
        "ürün", "çözüm", "sorun", "özellik", "mimari", "motor", "karar", "algoritma",
        "platform", "module", "engine", "pipeline", "explainability", "transparency",
    ],
    "market_business": [
        "market", "tam", "sam", "som", "customer", "segment", "buyer", "pricing",
        "revenue", "business model", "go-to-market", "gtm", "channel", "distribution",
        "sales", "partnership", "pazar", "müşteri", "segment", "gelir", "fiyat",
        "iş modeli", "dağıtım", "kanal", "satış", "ortaklık", "pricing model",
        "monetization", "commercial", "enterprise", "subscription", "commission",
    ],
    "traction_financials": [
        "traction", "growth", "users", "customers", "pilot", "beta", "validation",
        "loi", "design partner", "mrr", "arr", "gmv", "burn", "runway", "raise",
        "fundraising", "round", "ask", "çekirdek metrik", "büyüme", "kullanıcı",
        "müşteri", "pilot", "gelir", "yatırım turu", "yatırım", "fonlama",
        "revenue", "monthly", "annual recurring", "waitlist", "signed", "converted",
    ],
    "team_competition_risk": [
        "team", "founder", "co-founder", "advisor", "leadership", "competition",
        "competitor", "incumbent", "risk", "dependency", "compliance", "founding team",
        "kurucu", "ekip", "danışman", "rakip", "rekabet", "risk", "bağımlılık",
        "uyumluluk", "regulatory", "legal", "execution", "moat", "defensibility",
    ],
    "strategy_roadmap": [
        "roadmap", "phase", "milestone", "rollout", "expansion", "priority",
        "strategy", "market entry", "category leadership", "institutional expansion",
        "yol haritası", "aşama", "kilometre taşı", "genişleme", "öncelik", "strateji",
        "next", "future", "timeline", "quarter", "q1", "q2", "q3", "q4",
    ],
}

PASS_HEADINGS: Dict[str, List[str]] = {
    "identity_core": [
        "about", "overview", "company", "startup", "summary", "hakkında", "özet",
        "who we are", "identity", "company overview",
    ],
    "problem_solution_product": [
        "problem", "solution", "product", "technology", "architecture",
        "karar akışı", "çözüm", "ürün", "teknoloji", "mimari", "how it works",
        "workflow", "product architecture",
    ],
    "market_business": [
        "market", "size of market", "tam", "sam", "som", "iş modeli",
        "business model", "go to market", "pazara giriş", "pazar", "pricing",
        "revenue model", "commercial model",
    ],
    "traction_financials": [
        "traction", "financials", "revenue", "mrr", "arr", "runway",
        "fundraising", "gelir", "finansal", "yatırım turu", "metrics",
        "growth", "customers", "validation",
    ],
    "team_competition_risk": [
        "team", "ekip", "founder", "kurucu", "competition", "rakip", "risk",
        "leadership", "advisors", "defensibility",
    ],
    "strategy_roadmap": [
        "roadmap", "yol haritası", "phase", "aşama", "strategy", "strateji", "milestone",
        "timeline", "next steps", "priorities",
    ],
}


def _safe_json_preview(value: Any, max_chars: int = 1400) -> str:
    try:
        text = json.dumps(value, ensure_ascii=False, indent=2)
    except Exception:
        text = str(value)
    if len(text) > max_chars:
        return text[:max_chars] + "\n...<truncated>"
    return text


def _normalize_doc_type(doc_type: Optional[str]) -> str:
    if not isinstance(doc_type, str):
        return "data_room_other"

    value = doc_type.strip()
    if value in ALLOWED_DOC_TYPES:
        return value

    if value in {"other", "general", "misc", "miscellaneous"}:
        return "data_room_other"

    return "data_room_other"


def _normalize_job(raw_job: Any) -> Optional[Dict[str, Any]]:
    if raw_job is None:
        return None

    if isinstance(raw_job, dict):
        return raw_job

    if isinstance(raw_job, list):
        if len(raw_job) == 0:
            return None
        first = raw_job[0]
        if isinstance(first, dict):
            return first
        raise TypeError(f"Job list first item is not dict: {type(first)}")

    raise TypeError(f"Unexpected job payload type: {type(raw_job)}")


def _clean_text(text: str) -> str:
    text = text or ""
    text = text.replace("\x00", " ")
    text = re.sub(r"\r\n?", "\n", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _normalize_line(line: str) -> str:
    line = line or ""
    line = line.strip()
    line = re.sub(r"\s+", " ", line)
    return line


def _split_lines(chunk: str) -> List[str]:
    return [_normalize_line(x) for x in (chunk or "").splitlines() if _normalize_line(x)]


def _word_count(text: str) -> int:
    return len((text or "").split())


def _looks_like_money_or_metric(text: str) -> bool:
    t = (text or "").lower()
    if not t:
        return False
    return any(
        token in t
        for token in [
            "$", "€", "₺", "usd", "eur", "try", "tl", "mrr", "arr", "gmv",
            "million", "billion", "milyon", "milyar", "%", "k", "m", "bn",
        ]
    )


def _looks_like_heading(line: str) -> bool:
    text = (line or "").strip()
    if not text:
        return False

    if len(text) <= 40 and text == text.upper():
        return True

    if len(text.split()) <= 8 and not text.endswith("."):
        lowered = text.casefold()
        heading_tokens = [
            "problem", "solution", "product", "market", "team", "traction", "financials",
            "roadmap", "risk", "competition", "business model", "go to market",
            "özet", "hakkında", "ürün", "çözüm", "problem", "pazar", "ekip",
            "yatırım", "finansal", "yol haritası", "strateji", "rekabet",
        ]
        if any(token in lowered for token in heading_tokens):
            return True

    return False


def _contains_phase_like_signal(text: str) -> bool:
    lowered = (text or "").casefold()
    return any(
        token in lowered
        for token in [
            "phase", "milestone", "roadmap", "timeline", "next step", "quarter",
            "q1", "q2", "q3", "q4", "aşama", "kilometre taşı", "yol haritası",
            "faz", "sonraki adım",
        ]
    )


def _contains_multi_section_signal(text: str) -> bool:
    lowered = (text or "").casefold()
    hits = 0
    for token in [
        "problem", "solution", "market", "team", "roadmap", "competition",
        "financial", "fundraising", "go to market", "iş modeli", "ekip",
        "yol haritası", "rekabet", "yatırım", "ürün", "çözüm", "pazar",
    ]:
        if token in lowered:
            hits += 1
    return hits >= 4


def _is_probable_dump(value: str) -> bool:
    if not isinstance(value, str):
        return False

    text = value.strip()
    if not text:
        return False

    if len(text) > 650:
        return True

    if _word_count(text) > 85:
        return True

    if _contains_multi_section_signal(text) and _word_count(text) > 35:
        return True

    line_count = len([ln for ln in text.splitlines() if ln.strip()])
    if line_count >= 6 and _word_count(text) > 35:
        return True

    return False


def _trim_short_warning_list(warnings: Any) -> List[str]:
    if not isinstance(warnings, list):
        return []

    out: List[str] = []
    seen: Set[str] = set()

    for item in warnings:
        if not isinstance(item, str):
            continue
        w = item.strip()
        if not w:
            continue
        if len(w) > 120:
            continue
        if w in seen:
            continue
        seen.add(w)
        out.append(w)

    return out[:12]


def _light_trim_value(value: Any) -> Any:
    if isinstance(value, str):
        text = value.strip()
        if not text:
            return None
        if _is_probable_dump(text):
            return None
        return text

    if isinstance(value, list):
        out = []
        for item in value:
            trimmed = _light_trim_value(item)
            if trimmed in (None, "", [], {}):
                continue
            out.append(trimmed)
        return out

    if isinstance(value, dict):
        out = {}
        for k, v in value.items():
            trimmed = _light_trim_value(v)
            if trimmed in (None, "", [], {}):
                continue
            out[k] = trimmed
        return out

    return value


def _get_pass_sequence(doc_type: str) -> List[str]:
    doc_type = _normalize_doc_type(doc_type)

    if doc_type == "financials":
        return ["identity_core", "traction_financials", "market_business"]

    if doc_type == "traction_report":
        return ["identity_core", "traction_financials", "team_competition_risk", "market_business"]

    if doc_type == "cap_table":
        return ["identity_core", "team_competition_risk", "traction_financials"]

    if doc_type in {"one_pager", "data_room_other"}:
        return [
            "identity_core",
            "problem_solution_product",
            "market_business",
            "team_competition_risk",
            "strategy_roadmap",
        ]

    return [
        "identity_core",
        "problem_solution_product",
        "market_business",
        "traction_financials",
        "team_competition_risk",
        "strategy_roadmap",
    ]


def _get_chunk_config(doc_type: str, text_len: int) -> Dict[str, int]:
    doc_type = _normalize_doc_type(doc_type)

    if doc_type == "cap_table":
        return {"chunk_size": 4200, "overlap": 220, "max_chunks": 6}

    if doc_type == "financials":
        return {"chunk_size": 6200, "overlap": 300, "max_chunks": 7}

    if doc_type == "traction_report":
        return {"chunk_size": 6000, "overlap": 280, "max_chunks": 7}

    if doc_type in {"one_pager", "data_room_other"}:
        return {"chunk_size": 5800, "overlap": 280, "max_chunks": 7 if text_len > 32000 else 6}

    return {"chunk_size": 6400, "overlap": 320, "max_chunks": 8 if text_len > 26000 else 7}


def _get_call_budget(doc_type: str) -> int:
    doc_type = _normalize_doc_type(doc_type)

    if doc_type == "cap_table":
        return 10
    if doc_type in {"financials", "traction_report"}:
        return 16
    if doc_type in {"one_pager", "data_room_other"}:
        return 17
    return 20


def _get_prompt_text_cap(doc_type: str) -> int:
    doc_type = _normalize_doc_type(doc_type)

    if doc_type == "cap_table":
        return 7500
    if doc_type in {"financials", "traction_report"}:
        return 11000
    if doc_type in {"one_pager", "data_room_other"}:
        return 11500
    return 13500


def _truncate_chunks(chunks: List[str], max_chunks: int) -> List[str]:
    if max_chunks <= 0:
        return chunks
    if len(chunks) <= max_chunks:
        return chunks
    return chunks[:max_chunks]


def _build_chunks(*, extracted_text: str, doc_type: str) -> Tuple[List[str], Dict[str, int]]:
    cfg = _get_chunk_config(doc_type, len(extracted_text))

    chunks = chunk_text(
        extracted_text,
        chunk_size=cfg["chunk_size"],
        overlap=cfg["overlap"],
    )

    if not chunks:
        raise ValueError("Chunking produced no chunks")

    chunks = [_clean_text(c) for c in chunks if _clean_text(c)]
    if not chunks:
        raise ValueError("Chunking produced only empty chunks")

    chunks = _truncate_chunks(chunks, cfg["max_chunks"])
    return chunks, cfg


def _estimated_selected_calls(pass_sequence: List[str], chunk_count: int) -> int:
    if chunk_count <= 0:
        return 0

    total = 0
    for pass_name in pass_sequence:
        wanted = PASS_TARGET_CHUNK_COUNTS.get(pass_name, 1)
        total += min(wanted, chunk_count)
    return total


def _apply_call_budget(
    *,
    doc_type: str,
    pass_sequence: List[str],
    chunks: List[str],
) -> Tuple[List[str], List[str]]:
    budget = _get_call_budget(doc_type)

    if not pass_sequence:
        raise ValueError("Pass sequence is empty")
    if not chunks:
        raise ValueError("Chunks are empty")

    trimmed_passes = list(pass_sequence)
    current_chunk_count = len(chunks)

    min_chunk_floor_by_doc = {
        "cap_table": 4,
        "financials": 5,
        "traction_report": 5,
        "one_pager": 5,
        "data_room_other": 5,
        "pitch_deck": 6,
    }
    min_chunk_floor = min_chunk_floor_by_doc.get(_normalize_doc_type(doc_type), 5)

    while (
        _estimated_selected_calls(trimmed_passes, current_chunk_count) > budget
        and current_chunk_count > min_chunk_floor
    ):
        current_chunk_count -= 1

    while _estimated_selected_calls(trimmed_passes, current_chunk_count) > budget:
        removable = None
        for candidate in PASS_DROP_PRIORITY:
            if candidate in trimmed_passes and candidate not in {"identity_core", "problem_solution_product"}:
                removable = candidate
                break
        if removable is None:
            break
        trimmed_passes.remove(removable)

    return trimmed_passes, chunks[:current_chunk_count]


def _line_heading_score(pass_name: str, line: str) -> int:
    line_cf = line.casefold().strip()
    if not line_cf:
        return 0

    score = 0
    for heading in PASS_HEADINGS.get(pass_name, []):
        h = heading.casefold()
        if line_cf == h:
            score += 12
        elif line_cf.startswith(h):
            score += 9
        elif f" {h} " in f" {line_cf} ":
            score += 4

    if _looks_like_heading(line):
        score += 2

    return score


def _keyword_frequency_score(pass_name: str, chunk: str) -> int:
    text = (chunk or "").casefold()
    score = 0

    for kw in PASS_KEYWORDS.get(pass_name, []):
        freq = text.count(kw.casefold())
        if freq <= 0:
            continue

        if freq == 1:
            score += 2
        elif freq == 2:
            score += 4
        elif freq == 3:
            score += 5
        else:
            score += 6

    return score


def _heading_density_score(pass_name: str, chunk: str) -> int:
    lines = _split_lines(chunk)
    if not lines:
        return 0

    score = 0
    relevant_heading_hits = 0
    foreign_heading_hits = 0

    own_headings = {h.casefold() for h in PASS_HEADINGS.get(pass_name, [])}
    all_other_headings = set()
    for other_pass, headings in PASS_HEADINGS.items():
        if other_pass == pass_name:
            continue
        all_other_headings.update(h.casefold() for h in headings)

    for ln in lines[:28]:
        ln_cf = ln.casefold().strip()
        if not ln_cf:
            continue

        if any(h == ln_cf or ln_cf.startswith(h) for h in own_headings):
            relevant_heading_hits += 1
        elif any(h == ln_cf or ln_cf.startswith(h) for h in all_other_headings):
            foreign_heading_hits += 1

    score += relevant_heading_hits * 5
    score -= foreign_heading_hits * 2
    return score


def _entity_signal_score(pass_name: str, chunk: str) -> int:
    text = chunk or ""
    lowered = text.casefold()
    score = 0

    if pass_name == "team_competition_risk":
        person_like = re.findall(
            r"\b[A-ZÇĞİÖŞÜ][a-zçğıöşü]{1,24}(?:\s+[A-ZÇĞİÖŞÜ][a-zçğıöşü]{1,24}){1,3}\b",
            text,
        )
        score += min(len(person_like), 4) * 2

        if any(x in lowered for x in ["founder", "co-founder", "kurucu", "advisor", "danışman", "ceo", "cto", "cfo"]):
            score += 5

        if any(x in lowered for x in ["crunchbase", "pitchbook", "angellist", "competitor", "competition", "rakip", "risk", "legal", "regulatory"]):
            score += 4

    if pass_name == "market_business":
        if re.search(r"(?i)\bTAM\b|\bSAM\b|\bSOM\b", text):
            score += 8
        if any(x in lowered for x in ["subscription", "commission", "pricing", "revenue model", "iş modeli", "pazara giriş", "gtm", "channel", "distribution"]):
            score += 5

    if pass_name == "traction_financials":
        if _looks_like_money_or_metric(text):
            score += 6
        if any(x in lowered for x in ["pilot", "beta", "users", "customers", "validation", "waitlist", "loi", "signed", "converted", "revenue", "fundraising", "round"]):
            score += 5

    if pass_name == "strategy_roadmap":
        if _contains_phase_like_signal(text):
            score += 8
        if re.search(r"(?i)\b(?:phase|aşama)\s*[1-9]\b", text):
            score += 6

    if pass_name == "problem_solution_product":
        if any(x in lowered for x in ["problem", "solution", "product", "architecture", "workflow", "engine", "platform", "xai", "matchscore", "çözüm", "ürün", "karar motoru"]):
            score += 6

    if pass_name == "identity_core":
        if any(x in lowered for x in ["startup", "company", "platform", "overview", "about", "website", "hq", "stage", "pre-seed", "seed", "girişim", "şirket"]):
            score += 5

    return score


def _metric_signal_score(pass_name: str, chunk: str) -> int:
    text = (chunk or "").casefold()
    score = 0

    if pass_name == "traction_financials":
        if any(k in text for k in ["mrr", "arr", "gmv", "burn", "runway", "%", "pilot", "beta", "fundraising", "round", "revenue"]):
            score += 8
        if _looks_like_money_or_metric(chunk):
            score += 4

    if pass_name == "market_business":
        if any(k in text for k in ["tam", "sam", "som", "pricing", "revenue", "gtm", "go-to-market", "iş modeli", "pazara giriş", "subscription", "commission"]):
            score += 8
        if _looks_like_money_or_metric(chunk):
            score += 2

    if pass_name == "strategy_roadmap":
        if _contains_phase_like_signal(chunk):
            score += 8

    if pass_name == "team_competition_risk":
        if any(x in text for x in ["ekip", "team", "founder", "kurucu", "advisor", "danışman"]):
            score += 6
        if any(x in text for x in ["competition", "rakip", "risk", "regulatory", "legal", "dependency"]):
            score += 5

    if pass_name == "problem_solution_product":
        if any(x in text for x in ["problem", "solution", "product", "xai", "architecture", "matchscore", "çözüm", "ürün", "workflow", "engine"]):
            score += 7

    if pass_name == "identity_core":
        if any(x in text for x in ["about", "overview", "company", "startup", "platform", "website", "hq", "stage", "founded"]):
            score += 5

    return score


def _position_score(pass_name: str, chunk_index: int, total_chunks: int) -> int:
    score = 0

    if pass_name == "identity_core":
        if chunk_index == 0:
            score += 10
        elif chunk_index == 1:
            score += 5

    if pass_name in {"strategy_roadmap", "traction_financials"}:
        if chunk_index >= max(total_chunks - 2, 0):
            score += 2

    return score


def _cross_pass_penalty(pass_name: str, chunk: str) -> int:
    lowered = (chunk or "").casefold()
    penalty = 0

    if pass_name == "team_competition_risk":
        if any(x in lowered for x in ["tam", "sam", "som", "pricing", "go to market", "iş modeli"]) and not any(
            x in lowered for x in ["team", "founder", "kurucu", "competition", "rakip", "risk"]
        ):
            penalty += 6

    if pass_name == "market_business":
        if any(x in lowered for x in ["founder", "kurucu", "advisor", "team summary"]) and not any(
            x in lowered for x in ["tam", "sam", "som", "pricing", "business model", "gtm", "pazar"]
        ):
            penalty += 6

    if pass_name == "strategy_roadmap":
        if any(x in lowered for x in ["team", "founder", "competition", "pricing"]) and not _contains_phase_like_signal(chunk):
            penalty += 5

    if pass_name == "problem_solution_product":
        if any(x in lowered for x in ["fundraising", "runway", "arr", "mrr", "gmv"]) and not any(
            x in lowered for x in ["problem", "solution", "product", "architecture", "workflow"]
        ):
            penalty += 5

    return penalty


def _penalty_score(chunk: str) -> int:
    score = 0
    lines = _split_lines(chunk)

    if len(lines) >= 20 and sum(1 for ln in lines if _looks_like_heading(ln)) >= 6:
        score += 4

    if _contains_multi_section_signal(chunk):
        score += 4

    if _is_probable_dump(chunk):
        score += 6

    return score


def _score_chunk_for_pass(pass_name: str, chunk: str, chunk_index: int, total_chunks: int) -> int:
    lines = _split_lines(chunk)

    heading_score = sum(_line_heading_score(pass_name, ln) for ln in lines[:24])
    heading_density_score = _heading_density_score(pass_name, chunk)
    keyword_score = _keyword_frequency_score(pass_name, chunk)
    entity_score = _entity_signal_score(pass_name, chunk)
    metric_score = _metric_signal_score(pass_name, chunk)
    pos_score = _position_score(pass_name, chunk_index, total_chunks)
    structural_penalty = _penalty_score(chunk)
    cross_penalty = _cross_pass_penalty(pass_name, chunk)

    return (
        heading_score
        + heading_density_score
        + keyword_score
        + entity_score
        + metric_score
        + pos_score
        - structural_penalty
        - cross_penalty
    )


def _select_chunks_for_pass(*, pass_name: str, chunks: List[str]) -> List[Tuple[int, str]]:
    if not chunks:
        return []

    scored: List[Tuple[int, int, str]] = []
    total_chunks = len(chunks)

    for idx, chunk in enumerate(chunks):
        score = _score_chunk_for_pass(pass_name, chunk, idx, total_chunks)
        scored.append((score, idx, chunk))

    scored.sort(key=lambda x: (x[0], -x[1]), reverse=True)

    max_keep = min(PASS_TARGET_CHUNK_COUNTS.get(pass_name, 1), len(chunks))
    min_score = PASS_MIN_SCORE_TO_INCLUDE.get(pass_name, 0)

    selected = [(score, idx, chunk) for score, idx, chunk in scored if score >= min_score][:max_keep]

    if not selected:
        fallback_idx = 0 if pass_name == "identity_core" else scored[0][1]
        selected = [(0, fallback_idx, chunks[fallback_idx])]

    enriched: List[Tuple[int, int, str]] = list(selected)
    selected_indices = {idx for _, idx, _ in selected}

    if len(enriched) < max_keep:
        anchor_indices = [idx for _, idx, _ in selected]
        for idx in anchor_indices:
            for neighbor in (idx - 1, idx + 1):
                if neighbor < 0 or neighbor >= len(chunks):
                    continue
                if neighbor in selected_indices:
                    continue

                neighbor_score = _score_chunk_for_pass(pass_name, chunks[neighbor], neighbor, total_chunks)
                if neighbor_score >= max(min_score, scored[0][0] - 6):
                    enriched.append((neighbor_score, neighbor, chunks[neighbor]))
                    selected_indices.add(neighbor)
                    if len(enriched) >= max_keep:
                        break
            if len(enriched) >= max_keep:
                break

    enriched.sort(key=lambda x: x[1])
    if len(enriched) > 2:
        compact: List[Tuple[int, int, str]] = [enriched[0]]
        for item in enriched[1:]:
            prev_idx = compact[-1][1]
            if abs(item[1] - prev_idx) <= 2 or len(compact) < 2:
                compact.append(item)
            if len(compact) >= max_keep:
                break
        enriched = compact

    enriched.sort(key=lambda x: x[1])
    return [(idx, chunk) for _, idx, chunk in enriched[:max_keep]]


def _empty_allowed_extracted(fields: Set[str]) -> Dict[str, Any]:
    data: Dict[str, Any] = {}
    for field in fields:
        data[field] = None if field == "summary" else {}
    return data


def _sanitize_pass_output(
    *,
    pass_name: str,
    llm_json: Dict[str, Any],
    doc_type: str,
) -> Dict[str, Any]:
    allowed_fields = PASS_ALLOWED_FIELDS[pass_name]
    extracted = llm_json.get("extracted", {})
    if not isinstance(extracted, dict):
        extracted = {}

    clean_extracted = _empty_allowed_extracted(allowed_fields)
    for field in allowed_fields:
        if field in extracted:
            clean_extracted[field] = _light_trim_value(extracted[field])

    warnings = _trim_short_warning_list(llm_json.get("warnings"))

    confidence = llm_json.get("confidence", 0.0)
    try:
        confidence = float(confidence)
    except Exception:
        confidence = 0.0
    confidence = max(0.0, min(1.0, confidence))

    return {
        "doc_type": doc_type,
        "extracted": clean_extracted,
        "confidence": confidence,
        "warnings": warnings,
    }


def _unique_preserve_order(items: List[str]) -> List[str]:
    out: List[str] = []
    seen: Set[str] = set()
    for item in items:
        key = item.strip()
        if not key or key in seen:
            continue
        seen.add(key)
        out.append(key)
    return out


def _trim_words(text: str, max_words: int) -> str:
    words = (text or "").split()
    if len(words) <= max_words:
        return text.strip()
    return " ".join(words[:max_words]).strip()


def _assemble_source_text_from_passes(
    *,
    pass_selected_chunks: Dict[str, List[str]],
    ordered_passes: List[str],
    max_words: int,
) -> Optional[str]:
    collected: List[str] = []

    for pass_name in ordered_passes:
        pass_chunks = pass_selected_chunks.get(pass_name, [])
        if not pass_chunks:
            continue

        per_pass_limit = 2 if pass_name in {"problem_solution_product", "market_business", "strategy_roadmap"} else 1

        kept = 0
        for chunk in pass_chunks:
            c = chunk.strip()
            if not c:
                continue
            if _is_probable_dump(c):
                continue

            collected.append(c)
            kept += 1
            if kept >= per_pass_limit:
                break

    collected = _unique_preserve_order(collected)
    if not collected:
        return None

    joined = "\n\n".join(collected).strip()
    if not joined:
        return None

    joined = _trim_words(joined, max_words=max_words)
    return joined or None


def _get_normalization_source_pass_order(doc_type: str) -> List[str]:
    doc_type = _normalize_doc_type(doc_type)

    if doc_type == "financials":
        return [
            "identity_core",
            "traction_financials",
            "market_business",
        ]

    if doc_type == "traction_report":
        return [
            "identity_core",
            "traction_financials",
            "team_competition_risk",
            "market_business",
        ]

    if doc_type == "cap_table":
        return [
            "identity_core",
            "team_competition_risk",
            "traction_financials",
        ]

    if doc_type in {"one_pager", "data_room_other"}:
        return [
            "identity_core",
            "problem_solution_product",
            "market_business",
            "team_competition_risk",
            "strategy_roadmap",
        ]

    return [
        "identity_core",
        "problem_solution_product",
        "market_business",
        "traction_financials",
        "team_competition_risk",
        "strategy_roadmap",
    ]


def _get_safe_normalization_source_text(
    *,
    doc_type: str,
    pass_selected_chunks: Dict[str, List[str]],
) -> Optional[str]:
    ordered_passes = _get_normalization_source_pass_order(doc_type)
    return _assemble_source_text_from_passes(
        pass_selected_chunks=pass_selected_chunks,
        ordered_passes=ordered_passes,
        max_words=700,
    )


def _get_debug_source_text(
    *,
    pass_selected_chunks: Dict[str, List[str]],
) -> Optional[str]:
    return _assemble_source_text_from_passes(
        pass_selected_chunks=pass_selected_chunks,
        ordered_passes=[
            "identity_core",
            "problem_solution_product",
            "market_business",
            "traction_financials",
            "team_competition_risk",
            "strategy_roadmap",
        ],
        max_words=1400,
    )


def _run_multi_pass_extraction(
    *,
    ollama: OllamaClient,
    doc_type: str,
    file_name: str,
    extracted_text: str,
) -> Tuple[Dict[str, Any], Optional[str], Optional[str]]:
    doc_type = _normalize_doc_type(doc_type)

    pass_sequence = _get_pass_sequence(doc_type)
    chunks, chunk_cfg = _build_chunks(extracted_text=extracted_text, doc_type=doc_type)

    initial_calls = _estimated_selected_calls(pass_sequence, len(chunks))
    print(f"INITIAL PASS SEQUENCE => {pass_sequence}")
    print(
        f"INITIAL CHUNK CONFIG => chunk_size={chunk_cfg['chunk_size']} "
        f"overlap={chunk_cfg['overlap']} max_chunks={chunk_cfg['max_chunks']}"
    )
    print(f"INITIAL CHUNK COUNT => {len(chunks)}")
    print(f"INITIAL ESTIMATED LLM CALLS => {initial_calls}")

    pass_sequence, chunks = _apply_call_budget(
        doc_type=doc_type,
        pass_sequence=pass_sequence,
        chunks=chunks,
    )

    final_calls = _estimated_selected_calls(pass_sequence, len(chunks))
    print(f"FINAL PASS SEQUENCE => {pass_sequence}")
    print(f"FINAL CHUNK COUNT => {len(chunks)}")
    print(f"FINAL ESTIMATED LLM CALLS => {final_calls}")
    print(f"CALL BUDGET => {_get_call_budget(doc_type)}")

    prompt_text_cap = _get_prompt_text_cap(doc_type)
    print(f"PROMPT TEXT CAP => {prompt_text_cap}")

    pass_outputs: List[Dict[str, Any]] = []
    pass_selected_chunks: Dict[str, List[str]] = {}

    for pass_name in pass_sequence:
        selected = _select_chunks_for_pass(pass_name=pass_name, chunks=chunks)
        pass_selected_chunks[pass_name] = [chunk for _, chunk in selected]

        print(f"PASS => {pass_name}")
        print(f"PASS RELEVANT CHUNKS => {[idx + 1 for idx, _ in selected]}")

        local_outputs: List[Dict[str, Any]] = []

        for idx, chunk in selected:
            print(f"PASS CHUNK => {pass_name} [{idx + 1}/{len(chunks)}] LEN={len(chunk)}")

            prompt = build_extraction_prompt(
                pass_name=pass_name,
                db_doc_type=doc_type,
                file_name=file_name,
                extracted_text=chunk,
                chunk_index=idx,
                total_chunks=len(chunks),
                max_text_chars=prompt_text_cap,
            )

            print(f"PROMPT LEN => {len(prompt)}")
            llm_json = ollama.extract_json(prompt)

            print(f"RAW PASS OUTPUT => {pass_name} / chunk {idx + 1}")
            print(_safe_json_preview(llm_json, max_chars=1800))

            clean_llm_json = _sanitize_pass_output(
                pass_name=pass_name,
                llm_json=llm_json,
                doc_type=doc_type,
            )

            print(f"SANITIZED PASS OUTPUT => {pass_name} / chunk {idx + 1}")
            print(_safe_json_preview(clean_llm_json, max_chars=1800))
            local_outputs.append(clean_llm_json)

        if local_outputs:
            merged_pass_output = merge_llm_outputs(
                llm_outputs=local_outputs,
                fallback_doc_type=doc_type,
            )

            # MERGED çıktıya ikinci kez agresif trim uygulama.
            # Çünkü chunk-level sanitize zaten yapıldı.
            merged_pass_output = {
                "doc_type": doc_type,
                "extracted": merged_pass_output.get("extracted", {}) if isinstance(merged_pass_output.get("extracted"), dict) else {},
                "confidence": max(0.0, min(1.0, float(merged_pass_output.get("confidence", 0.0) or 0.0))),
                "warnings": _trim_short_warning_list(merged_pass_output.get("warnings")),
            }

            print(f"MERGED PASS OUTPUT => {pass_name}")
            print(_safe_json_preview(merged_pass_output, max_chars=2000))
            pass_outputs.append(merged_pass_output)

    merged = merge_llm_outputs(
        llm_outputs=pass_outputs,
        fallback_doc_type=doc_type,
    )

    print("FINAL MULTI PASS MERGED OUTPUT =>")
    print(_safe_json_preview(merged, max_chars=2400))

    safe_source_text = _get_safe_normalization_source_text(
        doc_type=doc_type,
        pass_selected_chunks=pass_selected_chunks,
    )

    debug_source_text = _get_debug_source_text(
        pass_selected_chunks=pass_selected_chunks,
    )

    if safe_source_text:
        print(f"SAFE NORMALIZATION SOURCE WORDS => {_word_count(safe_source_text)}")
    else:
        print("SAFE NORMALIZATION SOURCE WORDS => 0")

    return merged, safe_source_text, debug_source_text


def process_one_job() -> bool:
    raw_job = None
    job = None

    try:
        raw_job = take_one_startup_document_job()
        job = _normalize_job(raw_job)

        print(f"JOB => {raw_job}")
        print(f"JOB TYPE => {type(raw_job)}")

        if not job:
            print("No pending jobs.")
            return False

        job_id = job["job_id"]
        startup_document_id = job["startup_document_id"]
        startup_id = job["startup_id"]

        print("STEP 1: loading startup_documents row")
        doc = get_startup_document_by_id(startup_document_id)
        print("STEP 2: startup_documents row loaded")
        print(f"DOC => {doc}")

        if not doc:
            raise ValueError(f"startup_documents row not found for id={startup_document_id}")

        file_path = doc["file_path"]
        file_name = doc.get("file_name") or "document"
        raw_doc_type = doc.get("doc_type")
        doc_type = _normalize_doc_type(raw_doc_type)

        print("STEP 3: downloading file from storage")
        print(f"FILE PATH => {file_path}")
        file_bytes = download_file_bytes(file_path)
        print("STEP 4: file downloaded")
        print(f"FILE SIZE => {len(file_bytes)}")
        print(f"FILENAME => {file_name}")
        print(f"RAW DOC TYPE => {raw_doc_type}")
        print(f"NORMALIZED DOC TYPE => {doc_type}")

        print("STEP 5: extracting text")
        doc_source = (doc.get("source") or "").strip().lower()

        if doc_source == "template":
            print("STEP 5A: template source detected -> building text from startup_template_answers")
            extracted_text = build_text_from_template_answers(
                startup_id=str(startup_id),
                doc_type=str(doc_type),
            )
        else:
            print("STEP 5A: binary document source detected -> extracting text from file bytes")
            extracted_text = extract_text_from_bytes(
                file_bytes=file_bytes,
                filename=file_name,
                mime_type=doc.get("mime_type"),
            )

        print("STEP 6: text extracted")
        print(f"TEXT LEN => {len(extracted_text)}")

        if not extracted_text or not extracted_text.strip():
            raise ValueError("Extracted text is empty")

        cleaned_text = _clean_text(extracted_text)
        if len(cleaned_text) < 300:
            raise ValueError("Extracted text is too short for reliable extraction")

        print("STEP 7: sending to ollama")
        ollama = OllamaClient()

        print("STEP 8: multi-pass extraction")
        merged_llm_json, safe_source_text, debug_source_text = _run_multi_pass_extraction(
            ollama=ollama,
            doc_type=doc_type,
            file_name=file_name,
            extracted_text=cleaned_text,
        )

        if debug_source_text:
            print("DEBUG SOURCE TEXT PREVIEW =>")
            print(_safe_json_preview(debug_source_text, max_chars=2000))

        print("STEP 9: normalizing merged output")
        insight_payload = normalize_llm_output_to_insight_payload(
            llm_json=merged_llm_json,
            startup_document_id=startup_document_id,
            startup_id=startup_id,
            job_id=job_id,
            fallback_doc_type=doc_type,
            model_name=ollama.model,
            prompt_version="v14-pass-scoped-source-text-main",
            source_text=safe_source_text,
        )

        print("STEP 10: final payload preview")
        print(_safe_json_preview(insight_payload, max_chars=2600))

        print("STEP 11: completing job")
        complete_startup_document_job(
            job_id=job_id,
            startup_document_id=startup_document_id,
            startup_id=startup_id,
            insight_payload=insight_payload,
        )

        print(f"Job completed: {job_id}")
        return True

    except Exception as e:
        print(f"ERROR TYPE => {type(e).__name__}")
        print(f"ERROR MSG => {e}")
        traceback.print_exc()

        try:
            safe_job = _normalize_job(raw_job) if raw_job is not None else job
            if safe_job and isinstance(safe_job, dict) and safe_job.get("job_id"):
                fail_startup_document_job(
                    job_id=safe_job["job_id"],
                    message=str(e),
                    code=type(e).__name__,
                )
                print(f"Job failed: {safe_job['job_id']} -> {e}")
            else:
                print("Failed to mark job error: normalized job is missing/invalid")
        except Exception as mark_err:
            print(f"Failed to mark job error: {mark_err}")
            traceback.print_exc()

        return False


def main() -> None:
    processed = 0

    while True:
        ok = process_one_job()
        if not ok:
            break
        processed += 1

    print(f"Done. processed={processed}")


if __name__ == "__main__":
    main()