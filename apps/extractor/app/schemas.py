from __future__ import annotations

import re
import unicodedata
from copy import deepcopy
from typing import Any, Dict, List, Literal, Optional, Set, Tuple

from pydantic import BaseModel, Field


DocType = Literal[
    "pitch_deck",
    "financials",
    "traction_report",
    "cap_table",
    "one_pager",
    "data_room_other",
]

ALLOWED_DOC_TYPES: Set[str] = {
    "pitch_deck",
    "financials",
    "traction_report",
    "cap_table",
    "one_pager",
    "data_room_other",
}

NULL_LIKE_VALUES = {
    "",
    "-",
    "--",
    "n/a",
    "na",
    "none",
    "null",
    "nil",
    "unknown",
    "not provided",
    "not specified",
    "not available",
    "tbd",
    "n.a.",
    "n / a",
    "na.",
    "yok",
    "belirtilmedi",
    "bilinmiyor",
}

PLACEHOLDER_VALUES = {
    "fill-with-current-model-name",
    "unknown-model",
}

WARNING_CANONICAL_MAP = {
    "document text is noisy and contains mixed language (turkish and english).": "Mixed-language content detected.",
    "document contains turkish and english text.": "Mixed-language content detected.",
    "text contains turkish and english mixed, potentially impacting extraction accuracy.": "Mixed-language content detected.",
    "ocr quality may be impacting extraction accuracy.": "OCR quality may be impacting extraction accuracy.",
    "text is noisy and potentially ocr-damaged.": "OCR quality may be impacting extraction accuracy.",
    "text is noisy and contains ocr errors.": "OCR quality may be impacting extraction accuracy.",
    "information is presented in a descriptive manner, lacking concrete details.": "Document is descriptive and lacks concrete details.",
    "information is presented in a descriptive manner, lacking concrete metrics.": "Document is descriptive and lacks concrete details.",
    "text is largely descriptive and lacks specific metrics or data.": "Document is descriptive and lacks concrete details.",
    "low confidence due to fragmented text and ocr issues.": "OCR quality may be impacting extraction accuracy.",
    "text is noisy and fragmented, impacting confidence.": "OCR quality may be impacting extraction accuracy.",
    "some information is fragmented and ocr-damaged.": "OCR quality may be impacting extraction accuracy.",
    "summary field is repeated from chunk title": "Summary appears derived from a heading/title fragment.",
    "one-liner is missing": "Short positioning line was not found explicitly.",
    "marketing-heavy language without concrete support": "Document is descriptive and lacks concrete details.",
    "marketing_heavy_language": "Document is descriptive and lacks concrete details.",
    "slide_fragmented": "Slide fragments may have reduced extraction precision.",
    "team information is present but should not be included in this pass": "Pass contamination signal detected in model output.",
    "heading contamination risk": "Heading contamination risk detected.",
    "fragmentary headings": "Fragmentary headings detected.",
    "numbers lack units or labels": "Numbers lack units or labels.",
    "chunk may be incomplete for this field": "Chunk may be incomplete for this field.",
    "chunk_incomplete": "Chunk may be incomplete for this field.",
    "content appears highly aspirational rather than currently evidenced": "Content appears highly aspirational rather than currently evidenced.",
    "market size summary exists without structured tam/sam/som values": "Market size summary exists without structured TAM/SAM/SOM values.",
    "market size summary exists without structured tam/sam/som values.": "Market size summary exists without structured TAM/SAM/SOM values.",
    "revenue summary exists without structured arr/mrr/gmv values": "Revenue summary exists without structured ARR/MRR/GMV values.",
    "revenue summary exists without structured arr/mrr/gmv values.": "Revenue summary exists without structured ARR/MRR/GMV values.",
}

ALL_EXTRACTED_FIELDS: List[str] = [
    "identity",
    "problem_solution",
    "product",
    "market",
    "business_model",
    "go_to_market",
    "traction",
    "financials",
    "fundraising",
    "competition",
    "team",
    "risks",
    "strategy",
    "supporting_points",
    "summary",
]

ROLE_CANONICAL_MAP = {
    "ceo": "CEO",
    "chief executive officer": "CEO",
    "cto": "CTO",
    "chief technology officer": "CTO",
    "cfo": "CFO",
    "chief financial officer": "CFO",
    "coo": "COO",
    "chief operating officer": "COO",
    "cmo": "CMO",
    "chief marketing officer": "CMO",
    "founder": "Founder",
    "co-founder": "Co-Founder",
    "cofounder": "Co-Founder",
    "kurucu": "Founder",
    "kurucu ortak": "Co-Founder",
    "finance": "Finance",
    "financial": "Finance",
    "finans": "Finance",
    "marketing": "Marketing",
    "brand": "Marketing",
    "marka": "Marketing",
    "pazarlama": "Marketing",
    "growth": "Growth",
    "product": "Product",
    "legal": "Legal",
    "operations": "Operations",
    "advisor": "Advisor",
    "danışman": "Advisor",
    "danisman": "Advisor",
    "strategy": "Strategy",
    "content production": "Content Production",
    "social media": "Content Production",
    "content": "Content Production",
}

VALID_ROLE_HINTS = set(ROLE_CANONICAL_MAP.keys()) | set(ROLE_CANONICAL_MAP.values())
GENERIC_ROLE_BLOCKLIST = {"Founder", "Co-Founder"}

HEADING_BLACKLIST = {
    "problem statement",
    "problem",
    "solution",
    "business model",
    "market size",
    "go to market",
    "competition",
    "team",
    "summary",
    "roadmap",
    "what changes",
    "enterprise access",
    "category leadership",
    "core value proposition",
    "support depth explainability",
    "decision validation phase",
    "market entry phase",
    "institutional expansion phase",
    "phase 1",
    "phase 2",
    "phase 3",
    "phase 4",
    "impact",
    "why now",
    "strategy",
    "product value",
    "decision flow",
    "technology architecture",
    "market",
    "traction",
    "financials",
    "fundraising",
    "use of funds",
    "pricing",
    "revenue model",
    "ürünün pazardaki değeri",
    "farklı kılan noktalar",
    "neden bu pazar",
    "neden şimdi",
    "yol haritası",
    "kurumsal erişim",
    "içgörü lisanslama",
    "temel değer önerisi",
    "destek derinliği açıklanabilirlik",
    "rakip ortamı",
    "pazara giriş stratejisi",
    "ekip",
    "teşekkürler",
}

PROCESS_STEP_TERMS = {
    "hazırlama",
    "geliştirme",
    "geliştirilmesi",
    "toplama",
    "oluşturulması",
    "oluşturma",
    "test",
    "pilot",
    "lansman",
    "ön lansman",
    "kampanya",
    "kurulum",
    "entegrasyon",
    "optimizasyon",
    "doğrulama",
    "validasyon",
    "uygulama",
    "çalışma paketi",
    "iş paketi",
    "roadmap",
    "phase",
    "milestone",
    "akış",
    "karar akışı",
    "karar",
    "analiz",
    "giriş",
    "expansion",
}

BAD_KEY_ROLE_TERMS = {
    "xai-powered architecture",
    "data-driven decision infrastructure",
    "support depth explainability",
    "core value proposition",
    "decision support depth explainability",
    "subscriptions data",
    "insights licensing",
    "strategic partnerships",
    "product value",
    "market dynamics",
    "traction signals",
    "strategic alignment",
    "risk profile",
    "team strength",
    "category leadership",
    "decision flow",
    "roadmap",
    "açıklanabilir yapay zeka",
    "veri doğrulama",
    "zenginleştirme",
}

BAD_PERSON_PHRASES = {
    "problem statement",
    "strategic partnerships",
    "core value proposition",
    "support depth explainability",
    "market entry phase",
    "institutional expansion phase",
    "decision validation phase",
    "category leadership",
    "business model",
    "market size",
    "roadmap",
    "what changes",
    "enterprise access",
    "çubuk grafiği iş paketi",
    "proje hazırlama",
    "ön lansman",
    "karar akışı",
    "kurucu ortak",
    "kurucu",
    "finans uzmanı",
    "marka uzmanı",
    "ürünün pazardaki değeri",
    "farklı kılan noktalar",
    "neden bu pazar",
    "neden şimdi",
    "kurumsal erişim",
    "içgörü lisanslama",
    "birleşmiş milletler",
}

MARKET_DRIVER_BANNED_TERMS = {
    "frontend",
    "backend",
    "veri toplama",
    "algoritma",
    "arayüz",
    "geliştirme",
    "test",
    "lansman",
    "pilot kullanıcı testi",
    "kurulum",
    "modül",
    "feature",
    "özellik",
    "hazırlama",
    "roadmap",
    "yol haritası",
}

FEATURE_BANNED_TERMS = {
    "roadmap",
    "phase",
    "milestone",
    "test",
    "lansman",
    "kampanya",
    "hazırlama",
    "süreç",
    "process",
    "go to market",
    "market entry",
    "institutional expansion",
    "category leadership",
    "yol haritası",
    "ön lansman",
    "resmi lansman",
}

VAGUE_GEO_TERMS = {
    "global",
    "worldwide",
    "remote",
    "international",
    "us",
    "usa",
    "europe",
    "avrupa",
    "middle east",
    "mena",
    "world",
    "united nations",
    "birleşmiş milletler",
}

ABSTRACT_NAME_TOKENS = {
    "transformation",
    "intuition",
    "efficiency",
    "fasterscreening",
    "intelligence",
    "decision",
    "layer",
    "strategic",
    "partnerships",
    "success",
    "based",
    "commissions",
    "subscriptions",
    "data",
    "insights",
    "licensing",
    "investors",
    "different",
    "core",
    "value",
    "proposition",
    "adaptation",
    "crunchbase",
    "startup",
    "monetization",
    "aggregated",
    "landscape",
    "support",
    "depth",
    "explainability",
    "risk",
    "profile",
    "market",
    "dynamics",
    "traction",
    "signals",
    "alignment",
    "behavior",
    "learning",
    "matrix",
    "analysis",
    "screening",
    "infrastructure",
    "platform",
    "product",
    "solution",
    "model",
    "strategy",
    "finance",
    "financial",
    "marketing",
    "brand",
    "management",
    "experience",
    "achievements",
    "operator",
    "enterprise",
    "access",
    "leadership",
    "phase",
    "validation",
    "entry",
    "institutional",
    "category",
}

DETAILS_BANNED_TOKENS = {
    "roadmap",
    "market",
    "go to market",
    "fundraising",
    "financials",
    "product architecture",
    "decision flow",
    "technology architecture",
    "distribution",
    "accelerators",
    "venture funds",
    "investment ecosystem",
    "core value proposition",
    "support depth explainability",
    "competitor landscape",
    "where scalevestx is different",
}

ROLE_CONTEXT_BLOCKLIST = {
    "experience",
    "expertise",
    "background",
    "management",
    "achievements",
    "achievement",
    "başarıları",
    "deneyimi",
    "deneyim",
    "tecrübe",
}

PERSON_ROLE_NOISE_TOKENS = {
    "icerik",
    "içerik",
    "uretimi",
    "üretimi",
    "sosyal",
    "medya",
    "content",
    "production",
    "finance",
    "financial",
    "marketing",
    "product",
    "growth",
    "media",
    "brand",
    "operations",
    "strategy",
    "legal",
    "designer",
    "design",
}

PERSON_SUFFIX_ROLE_PHRASES = {
    "icerik uretimi",
    "içerik üretimi",
    "sosyal medya",
    "content production",
    "social media",
    "brand management",
    "is gelistirme",
    "iş geliştirme",
    "business development",
}

FOUNDER_HINT_TERMS = {
    "founder",
    "co-founder",
    "cofounder",
    "kurucu",
    "kurucu ortak",
}

TRUNCATED_LAST_TOKEN_BLOCKLIST = {
    "ve",
    "ile",
    "icin",
    "için",
    "gibi",
    "uzerinden",
    "üzerinden",
    "olarak",
    "degerlendirme",
    "değerlendirme",
    "altyapisi",
    "altyapısı",
    "erisim",
    "erişim",
    "dogrulama",
    "doğrulama",
}

IDENTITY_SUMMARY_BANNED_TERMS = {
    "founding structure",
    "team offers",
    "international experience",
    "finance",
    "marketing",
    "brand management",
    "team",
    "founder",
    "advisory",
}

ONE_LINER_BANNED_TERMS = {
    "distribution is led",
    "direct sales",
    "venture funds",
    "accelerators",
    "investment ecosystems",
    "partnerships with",
    "sales to",
}

ROADMAP_SUMMARY_HINTS = {
    "roadmap",
    "phase",
    "decision validation",
    "market entry",
    "institutional expansion",
    "category leadership",
    "aşama",
    "yol haritası",
}

STRICT_NULL_LIKE_VALUES = {
    "n.a",
    "not known",
    "not clear",
    "belirsiz",
    "belirtilmemis",
    "mevcut degil",
}

FIELD_TOPIC_BANNED_TERMS: Dict[str, Set[str]] = {
    "team.team_summary": {
        "go to market",
        "gtm",
        "market entry",
        "fundraising",
        "roadmap",
        "tam",
        "sam",
        "som",
        "pricing",
        "revenue model",
        "competition",
        "matchscore",
        "decision engine",
        "technology architecture",
    },
    "market.market_description": {
        "decision engine",
        "technology architecture",
        "matchscore",
        "xai",
        "founder",
        "kurucu",
        "advisor",
        "team",
        "fundraising",
    },
    "go_to_market.strategy_summary": {
        "crunchbase",
        "pitchbook",
        "angellist",
        "competitor",
        "competition",
        "rakip ortamı",
        "moat",
        "defensibility",
    },
    "competition.competition_summary": {
        "direct sales",
        "investor-led",
        "strategic partnerships",
        "go to market",
        "gtm",
        "pazara giriş",
    },
    "fundraising.use_of_funds": {
        "tam",
        "sam",
        "som",
        "market size",
        "competition",
        "rakip",
    },
    "strategy.roadmap_summary": {
        "arr",
        "mrr",
        "gmv",
        "runway",
        "burn",
    },
}

PROBLEM_SOLUTION_BANNED_TERMS = {
    "solution": {
        "abonelik",
        "subscription",
        "komisyon",
        "commission",
        "gelir modeli",
        "revenue model",
        "pricing",
        "ücretlendirme",
        "enterprise access",
        "kurumsal erişim",
        "licensing",
        "lisans",
        "monetization",
        "monetizasyon",
        "use of funds",
        "fon kullanımı",
    },
    "problem": {
        "abonelik",
        "subscription",
        "komisyon",
        "commission",
        "pricing",
        "enterprise access",
        "kurumsal erişim",
        "licensing",
        "lisans",
    },
}

BUSINESS_MODEL_REQUIRED_TERMS = {
    "abonelik",
    "subscription",
    "komisyon",
    "commission",
    "gelir",
    "revenue",
    "ücret",
    "pricing",
    "lisans",
    "licensing",
    "kurumsal erişim",
    "enterprise access",
    "fee",
    "transaction fee",
    "monetization",
    "monetizasyon",
    "iş modeli",
    "business model",
}

BUSINESS_MODEL_BANNED_TERMS = {
    "xai",
    "açıklanabilir yapay zeka",
    "decision engine",
    "karar motoru",
    "technology architecture",
    "veri doğrulama",
    "processing layer",
    "matching engine",
    "algoritma",
    "algorithm",
}

GTM_REQUIRED_TERMS = {
    "go to market",
    "gtm",
    "direct sales",
    "investor-led",
    "partner",
    "partnership",
    "channel",
    "distribution",
    "sales",
    "acquisition",
    "customer acquisition",
    "founder-led",
    "pilot rollout",
    "market entry",
    "pazara giriş",
    "dağıtım",
    "satış",
}

GTM_BANNED_PRODUCT_TERMS = {
    "xai",
    "açıklanabilir yapay zeka",
    "decision engine",
    "karar motoru",
    "technology architecture",
    "product architecture",
    "matching engine",
    "algorithm",
    "algoritma",
    "platformun sunduğu",
    "platform provides",
    "platform analyzes",
    "platform standardizes",
}

DETAILS_HARD_BANNED_PREFIXES = {
    "ludur",
    "olarak yer alan",
    "sorumludur",
    "üzerine kurmaktadır",
    "sayesinde",
}

WARNING_DROP_VALUES = {
    "fragmented evidence",
    "weak signal",
    "long slide text",
}

PROMPT_ARTIFACT_WARNING_TERMS = {
    "market size numbers do not count as arr/mrr/gmv",
    "tam, sam, som are all present, keep them separate",
    "funding status is explicitly stated, but other financial metrics are missing",
    "if a field is only implied but not explicit, leave it null",
    "absence of enterprise-grade metrics is normal in pre-seed / seed documents and must not be compensated with guesses",
    "for early-stage startups, preserve explicit weak signals as weak signals; do not up-convert them into mature proof",
    "gtm is phased, preserve phases separately",
    "roadmap is phased, preserve roadmap phases separately",
    "team members are named, capture all of them",
}

TRUNCATED_TAIL_TERMS = {
    "aracılığıyla",
    "üzerinden",
    "sayesinde",
    "ve",
    "ile",
    "olan",
    "olarak",
    "şeffaf olmayan",
    "gibi",
    "için",
    "değerlendirme",
    "altyapısı",
    "erişim",
    "doğrulama",
}

ROUND_LABEL_RE = re.compile(
    r"(?i)\b(pre[- ]?seed|seed|series\s*[a-z]|angel|bridge|round)\b"
)
PERCENT_RE = re.compile(r"(?i)\b\d+(?:[.,]\d+)?\s*%")
MONEY_RE = re.compile(
    r"(?i)(?:[$€₺]|usd|eur|tl|try)?\s*\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?\s*(?:k|m|mn|b|bn|million|billion|milyon|milyar)?(?:\s*(?:usd|eur|tl|try|arr))?"
)
MARKET_SIZE_RE = re.compile(
    r"(?i)(?:[$€₺]|usd|eur|tl|try)?\s*\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?\s*(?:m|mn|b|bn|million|billion|milyon|milyar)(?:\s*(?:usd|eur|tl|try|arr))?"
)
RUNWAY_RE = re.compile(r"(?i)\b\d+(?:[.,]\d+)?\s*(?:month|months|ay)\b")
NUMERIC_SIGNAL_RE = re.compile(
    r"(?i)(?:[$€₺]|usd|eur|tl|try|arr|mrr|gmv|revenue|gelir|ciro|runway|burn|\d+\s*%)"
)
PERSON_NAME_RE = re.compile(
    r"\b([A-ZÇĞİÖŞÜ][a-zçğıöşü]{1,24}(?:\s+[A-ZÇĞİÖŞÜ][a-zçğıöşü]{1,24}){1,3})\b"
)
TAM_RE = re.compile(r"(?i)\bTAM\b[^$€₺0-9]{0,20}((?:[$€₺]|usd|eur|tl|try)?\s*\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?\s*(?:m|mn|b|bn|million|billion|milyon|milyar)\+?(?:\s*(?:usd|eur|tl|try|arr))?)")
SAM_RE = re.compile(r"(?i)\bSAM\b[^$€₺0-9]{0,20}((?:[$€₺]|usd|eur|tl|try)?\s*\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?\s*(?:m|mn|b|bn|million|billion|milyon|milyar)\+?(?:\s*(?:usd|eur|tl|try|arr))?)")
SOM_RE = re.compile(r"(?i)\bSOM\b[^$€₺0-9]{0,20}((?:[$€₺]|usd|eur|tl|try)?\s*\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?\s*(?:m|mn|b|bn|million|billion|milyon|milyar)\+?(?:\s*(?:usd|eur|tl|try|arr))?)")

MRR_LABEL_RE = re.compile(r"(?i)\bmrr\b|aylik tekrarlayan gelir|aylık tekrarlayan gelir")
ARR_LABEL_RE = re.compile(r"(?i)\barr\b|yillik gelir|yıllık gelir")
BURN_LABEL_RE = re.compile(r"(?i)\bburn\b|aylik burn|aylık burn|monthly burn")
RUNWAY_LABEL_RE = re.compile(r"(?i)\brunway\b|runway \(ay\)|runway \(month\)|runway \(months\)|runway ay")
UNIT_ECON_LABEL_RE = re.compile(r"(?i)unit economics|unit economics ozeti|unit economics özeti")
REVENUE_DETAIL_LABEL_RE = re.compile(r"(?i)pricing.*gelir detayi|pricing.*gelir detayı|pricing detail|revenue detail")

TIME_BASED_PHASE_RE = re.compile(
    r"(?i)\b(?:ilk\s*\d+\s*ay|\d+\s*[-–]\s*\d+\s*ay|\d+\s*ay\s*[-–]\s*\d+\s*ay)\b"
)

def _extract_first_money_like(text: Optional[str]) -> Optional[str]:
    s = _clean_multiline_string(text)
    if not s:
        return None

    m = MONEY_RE.search(s)
    if m:
        return _clean_multiline_string(m.group(0))

    digits_only = re.sub(r"[^\d]", "", s)
    if digits_only and len(s.split()) <= 4:
        return s

    return None


def _extract_runway_like(text: Optional[str]) -> Optional[str]:
    s = _clean_multiline_string(text)
    if not s:
        return None

    if RUNWAY_RE.search(s):
        m = RUNWAY_RE.search(s)
        if m:
            return _clean_multiline_string(m.group(0))

    digits_only = re.sub(r"[^\d]", "", s)
    if digits_only:
        try:
            num = int(digits_only)
            if 1 <= num <= 60:
                return str(num)
        except ValueError:
            pass

    return None


def _fallback_extract_financial_metrics_from_text(source_text: Optional[str]) -> Dict[str, Optional[str]]:
    text = source_text or ""
    if not text:
        return {
            "arr": None,
            "mrr": None,
            "burn": None,
            "runway": None,
            "unit_economics_summary": None,
            "revenue_summary": None,
        }

    arr = _extract_numeric_metric_after_label(text, ARR_LABEL_RE)
    mrr = _extract_numeric_metric_after_label(text, MRR_LABEL_RE)
    burn = _extract_numeric_metric_after_label(text, BURN_LABEL_RE)
    runway = _extract_numeric_metric_after_label(text, RUNWAY_LABEL_RE)

    unit_economics_summary = None
    revenue_summary = None

    lines = re.split(r"[\n\r]+", text)

    for i, raw in enumerate(lines):
        line = _clean_multiline_string(raw)
        if not line:
            continue

        if unit_economics_summary is None and UNIT_ECON_LABEL_RE.search(line):
            buffer_lines: List[str] = []
            for j in range(i + 1, min(i + 8, len(lines))):
                candidate = _clean_multiline_string(lines[j])
                if not candidate:
                    continue
                if _looks_like_heading(candidate):
                    break
                buffer_lines.append(candidate)
            if buffer_lines:
                unit_economics_summary = _clean_scalar_by_field(
                    "financials.unit_economics_summary",
                    " ".join(buffer_lines)
                )

        if revenue_summary is None and REVENUE_DETAIL_LABEL_RE.search(line):
            buffer_lines = []
            for j in range(i + 1, min(i + 8, len(lines))):
                candidate = _clean_multiline_string(lines[j])
                if not candidate:
                    continue
                if _looks_like_heading(candidate):
                    break
                buffer_lines.append(candidate)
            if buffer_lines:
                revenue_summary = _clean_scalar_by_field(
                    "financials.revenue_summary",
                    " ".join(buffer_lines)
                )
        
        if not arr or not mrr:
            generic_money_hits = re.findall(MONEY_RE, text)
            generic_money_hits = [ _clean_multiline_string(x) for x in generic_money_hits if x ]

        if generic_money_hits:
            # ilk güçlü sinyali revenue olarak kabul et
            candidate = generic_money_hits[0]

            if not arr:
                arr = _clean_scalar_by_field("financials.arr", candidate)
            if not mrr:
                mrr = _clean_scalar_by_field("financials.mrr", candidate)

    return {
        "arr": _clean_scalar_by_field("financials.arr", arr),
        "mrr": _clean_scalar_by_field("financials.mrr", mrr),
        "burn": _clean_scalar_by_field("financials.burn", burn),
        "runway": _clean_scalar_by_field("financials.runway", runway),
        "unit_economics_summary": unit_economics_summary,
        "revenue_summary": revenue_summary,
    }


def _fallback_extract_financial_metrics_from_existing_sections(
    *,
    financials: Dict[str, Any],
    business_model: Dict[str, Any],
    traction: Dict[str, Any],
    fundraising: Dict[str, Any],
    supporting_points: Dict[str, Any],
) -> Dict[str, Optional[str]]:
    candidates: List[str] = []

    for value in [
        financials.get("revenue_summary"),
        financials.get("unit_economics_summary"),
        business_model.get("business_model_summary"),
        business_model.get("subscription_component"),
        business_model.get("commission_component"),
        business_model.get("pricing_model"),
        traction.get("traction_summary"),
        traction.get("growth_rate"),
        fundraising.get("use_of_funds"),
    ]:
        s = _clean_multiline_string(value)
        if s:
            candidates.append(s)

    if isinstance(supporting_points.get("evidence_snippets"), list):
        for item in supporting_points.get("evidence_snippets", []):
            s = _clean_multiline_string(item)
            if s:
                candidates.append(s)

    joined = " ".join(candidates)

    arr = None
    mrr = None
    burn = None
    runway = None

    if ARR_LABEL_RE.search(joined):
        arr = _extract_first_money_like(joined)

    if MRR_LABEL_RE.search(joined):
        mrr = _extract_first_money_like(joined)

    if BURN_LABEL_RE.search(joined):
        burn = _extract_first_money_like(joined)

    if RUNWAY_LABEL_RE.search(joined):
        runway = _extract_runway_like(joined)

    if not arr or not mrr:
        generic_money_hits = re.findall(MONEY_RE, joined)
        generic_money_hits = [_clean_multiline_string(x) for x in generic_money_hits if x]

        if generic_money_hits:
            candidate = generic_money_hits[0]

            if not arr:
                arr = _clean_scalar_by_field("financials.arr", candidate)
            if not mrr:
                mrr = _clean_scalar_by_field("financials.mrr", candidate)

    if not arr:
        arr = _clean_scalar_by_field("financials.arr", financials.get("arr"))
    if not mrr:
        mrr = _clean_scalar_by_field("financials.mrr", financials.get("mrr"))
    if not burn:
        burn = _clean_scalar_by_field("financials.burn", financials.get("burn"))
    if not runway:
        runway = _clean_scalar_by_field("financials.runway", financials.get("runway"))

    unit_economics_summary = _clean_scalar_by_field(
        "financials.unit_economics_summary",
        financials.get("unit_economics_summary"),
    )
    revenue_summary = _clean_scalar_by_field(
        "financials.revenue_summary",
        financials.get("revenue_summary"),
    )

    if not revenue_summary:
        revenue_summary = _clean_scalar_by_field(
            "financials.revenue_summary",
            business_model.get("business_model_summary")
            or traction.get("traction_summary"),
        )

    return {
        "arr": arr,
        "mrr": mrr,
        "burn": burn,
        "runway": runway,
        "unit_economics_summary": unit_economics_summary,
        "revenue_summary": revenue_summary,
    }
   
def _extract_numeric_metric_after_label(text: str, label_re: re.Pattern) -> Optional[str]:
    lines = re.split(r"[\n\r]+", text)

    for i, raw in enumerate(lines):
        line = _clean_multiline_string(raw)
        if not line:
            continue

        if not label_re.search(line):
            continue

        # aynı satırdan çek
        val = _extract_first_money_like(line)
        if val:
            return val

        # alt satırlardan çek
        for j in range(i + 1, min(i + 5, len(lines))):
            candidate = _clean_multiline_string(lines[j])
            if not candidate:
                continue

            # başka bir heading / label başladıysa kır
            if _looks_like_heading(candidate):
                break

            val = _extract_first_money_like(candidate)
            if val:
                return val

            # numeric-only structured template fallback
            if re.search(r"\d", candidate) and len(candidate.split()) <= 6:
                return candidate

    return None

PHASE_LINE_RE = re.compile(
    r"(?i)\b(?:phase|aşama)\s*([1-9])\b\s*[-—–:]*\s*([^\n\r]{2,160})"
)

COMPETITOR_HINTS = {
    "crunchbase",
    "pitchbook",
    "angellist",
}

GTM_BANNED_FROM_COMPETITION = {
    "yatırımcı odaklı",
    "pazara giriş",
    "startup pull effect",
    "investor-led",
    "direct sales",
    "adoption",
}

COMPETITION_BANNED_FROM_GTM = {
    "crunchbase",
    "pitchbook",
    "angellist",
    "rakip",
    "competitor",
    "competition",
    "analist odaklı",
    "manuel tarama",
}


class ExtractionResult(BaseModel):
    doc_type: DocType
    extracted: Dict[str, Any] = Field(default_factory=dict)
    missing_fields: List[str] = Field(default_factory=list)
    confidence: float = 0.0
    warnings: List[str] = Field(default_factory=list)
    model_name: str
    prompt_version: str = "v1"


def _ascii_fold(value: str) -> str:
    return "".join(
        ch
        for ch in unicodedata.normalize("NFKD", value)
        if not unicodedata.combining(ch)
    )


def _normalize_space(value: str) -> str:
    value = re.sub(r"\s*\n+\s*", " ", value)
    value = re.sub(r"[ \t]{2,}", " ", value)
    return value.strip()


def _fix_spaced_letters(value: str) -> str:
    return re.sub(
        r"(?:(?<=\b)[A-Za-zÇĞİÖŞÜçğıöşü]\s+){2,}[A-Za-zÇĞİÖŞÜçğıöşü](?=\b)",
        lambda m: m.group(0).replace(" ", ""),
        value,
    )


def _clean_string(value: Any) -> Optional[str]:
    if value is None:
        return None

    if not isinstance(value, str):
        value = str(value)

    v = _normalize_space(_fix_spaced_letters(value))
    if not v:
        return None

    v = v.strip(" \t\r\n-–—:;|,./")
    if not v:
        return None

    v_l = _ascii_fold(v.casefold())

    null_like = {_ascii_fold(x.casefold()) for x in NULL_LIKE_VALUES | STRICT_NULL_LIKE_VALUES}
    if v_l in null_like:
        return None

    stripped = "".join(ch for ch in v if ch.isalnum())
    if not stripped:
        return None

    if len(stripped) <= 2 and not any(ch.isdigit() for ch in stripped):
        return None

    if v_l in {_ascii_fold(x.casefold()) for x in PLACEHOLDER_VALUES}:
        return None

    return v


def _clean_multiline_string(value: Any) -> Optional[str]:
    s = _clean_string(value)
    if not s:
        return None
    s = _normalize_space(s)
    return s or None


def _word_count(value: Optional[str]) -> int:
    s = _clean_multiline_string(value)
    return len(s.split()) if s else 0


def _has_multi_clause_shape(value: Optional[str]) -> bool:
    s = _clean_multiline_string(value)
    if not s:
        return False

    if len(re.split(r"[;|•]", s)) > 2:
        return True
    if s.count(":") >= 2:
        return True
    if s.count(" - ") >= 2 or s.count(" — ") >= 2:
        return True
    if len(re.findall(r"(?i)\b(?:phase|aşama|tam|sam|som|problem|solution|team|competition|roadmap)\b", s)) >= 3:
        return True
    return False


def _casefold_ascii(value: Optional[str]) -> str:
    if not value:
        return ""
    return _ascii_fold(value.casefold()).strip()


def _looks_like_label_stack(value: Optional[str]) -> bool:
    s = _clean_multiline_string(value)
    if not s:
        return False

    s_norm = _casefold_ascii(s)
    label_terms = {
        "problem",
        "solution",
        "market",
        "competition",
        "team",
        "roadmap",
        "financials",
        "fundraising",
        "go to market",
        "business model",
        "traction",
        "pricing",
        "use of funds",
    }
    hits = sum(1 for term in label_terms if term in s_norm)
    return hits >= 3


def _field_has_topic_contamination(field_path: str, value: Optional[str]) -> bool:
    s = _clean_multiline_string(value)
    if not s:
        return False

    s_norm = _casefold_ascii(s)
    banned = FIELD_TOPIC_BANNED_TERMS.get(field_path, set())
    if any(_casefold_ascii(term) in s_norm for term in banned):
        return True

    if field_path == "identity.one_liner":
        if any(_casefold_ascii(term) in s_norm for term in ONE_LINER_BANNED_TERMS):
            return True

    if field_path == "identity.summary":
        if any(_casefold_ascii(term) in s_norm for term in IDENTITY_SUMMARY_BANNED_TERMS):
            return True

    return False

def _contains_any_term(text: Optional[str], terms: Set[str]) -> bool:
    s = _casefold_ascii(text)
    if not s:
        return False
    return any(_casefold_ascii(term) in s for term in terms)


def _count_matching_terms(text: Optional[str], terms: Set[str]) -> int:
    s = _casefold_ascii(text)
    if not s:
        return 0
    return sum(1 for term in terms if _casefold_ascii(term) in s)


def _looks_like_truncated_fragment(text: Optional[str]) -> bool:
    s = _clean_multiline_string(text)
    if not s:
        return False

    s_norm = _casefold_ascii(s)

    if s and s[0].islower() and len(s.split()) >= 3:
        return True

    if any(s_norm.startswith(_casefold_ascii(prefix)) for prefix in DETAILS_HARD_BANNED_PREFIXES):
        return True

    if re.match(r"^[a-zçğıöşü]{2,8}\.", s_norm):
        return True

    return False

def _looks_like_truncated_tail(text: Optional[str]) -> bool:
    s = _clean_multiline_string(text)
    if not s:
        return False

    s_norm = _casefold_ascii(s).rstrip(" .,:;")
    return any(s_norm.endswith(_casefold_ascii(x)) for x in TRUNCATED_TAIL_TERMS)


def _ascii_word_tokens(value: Optional[str]) -> List[str]:
    s = _clean_multiline_string(value)
    if not s:
        return []
    return re.findall(r"[a-z]+", _casefold_ascii(s))


def _coerce_doc_type(value: Optional[str], fallback_doc_type: str) -> str:
    if isinstance(value, str) and value in ALLOWED_DOC_TYPES:
        return value
    if isinstance(fallback_doc_type, str) and fallback_doc_type in ALLOWED_DOC_TYPES:
        return fallback_doc_type
    return "data_room_other"


def _coerce_confidence(value: Any) -> float:
    try:
        num = float(value)
    except (TypeError, ValueError):
        return 0.0
    if num < 0:
        return 0.0
    if num > 1:
        return 1.0
    return num


def _normalize_warnings(value: Any) -> List[str]:
    items: List[Any]
    if isinstance(value, list):
        items = value
    elif value is None:
        items = []
    else:
        items = [value]

    out: List[str] = []
    seen: Set[str] = set()

    summary_family_seen = False
    why_wins_family_seen = False

    def _canonical_warning_key(text: str) -> str:
        key = _casefold_ascii(text)
        key = key.rstrip(" .,:;!-")
        return key

    summary_family = {
        "summary_fragmented",
        "summary_compression",
        "summary_compression_risk",
        "soft_summary_compression",
        "summary_compression_used",
    }
    why_wins_family = {
        "why_wins_compression",
        "why_wins_fragmented",
        "why_wins_compression_risk",
    }

    for item in items:
        s = _clean_multiline_string(item)
        if not s:
            continue

        s_key = _canonical_warning_key(s)

        if s_key in {_canonical_warning_key(x) for x in WARNING_DROP_VALUES}:
            continue

        if s_key in {_canonical_warning_key(x) for x in PROMPT_ARTIFACT_WARNING_TERMS}:
            continue

        canonical = WARNING_CANONICAL_MAP.get(s_key, WARNING_CANONICAL_MAP.get(s_key + ".", s))
        canonical_key = _canonical_warning_key(canonical)

        if canonical_key in {
            "low-confidence extraction output",
            "low confidence extraction output",
        }:
            canonical = "Low-confidence extraction output."
            canonical_key = _canonical_warning_key(canonical)

        if s_key in summary_family or canonical_key in summary_family:
            if summary_family_seen:
                continue
            canonical = "Summary compression may have reduced extraction precision."
            canonical_key = _canonical_warning_key(canonical)
            summary_family_seen = True

        if s_key in why_wins_family or canonical_key in why_wins_family:
            if why_wins_family_seen:
                continue
            canonical = "Why-wins compression may have reduced extraction precision."
            canonical_key = _canonical_warning_key(canonical)
            why_wins_family_seen = True

        if canonical_key in seen:
            continue

        seen.add(canonical_key)
        out.append(canonical)

    return out


def _looks_like_heading(text: Optional[str]) -> bool:
    s = _clean_multiline_string(text)
    if not s:
        return False

    s_norm = _casefold_ascii(s)
    if s_norm in {_casefold_ascii(x) for x in HEADING_BLACKLIST}:
        return True

    if len(s.split()) <= 5 and s_norm in {_casefold_ascii(x) for x in BAD_PERSON_PHRASES}:
        return True

    if len(s.split()) <= 4 and s.isupper():
        return True

    return False


def _looks_like_process_step(text: Optional[str]) -> bool:
    s = _clean_multiline_string(text)
    if not s:
        return False
    s_norm = _casefold_ascii(s)
    return any(term in s_norm for term in {_casefold_ascii(x) for x in PROCESS_STEP_TERMS})


def _looks_like_feature_phrase(text: Optional[str]) -> bool:
    s = _clean_multiline_string(text)
    if not s:
        return False
    s_norm = _casefold_ascii(s)
    return any(term in s_norm for term in {_casefold_ascii(x) for x in FEATURE_BANNED_TERMS})


def _looks_like_org_or_institution_label(text: Optional[str]) -> bool:
    s = _clean_multiline_string(text)
    if not s:
        return False

    s_norm = _casefold_ascii(s)
    blocked = {
        "investment ecosystem",
        "accelerators",
        "institutions",
        "ecosystem partners",
        "angel investors",
        "venture funds",
        "early-stage funds",
        "birlesmis milletler",
    }
    return any(term in s_norm for term in {_casefold_ascii(x) for x in blocked})


def _looks_like_money(value: Optional[str]) -> bool:
    s = _clean_multiline_string(value)
    return bool(s and MONEY_RE.search(s))


def _looks_like_market_size(value: Optional[str]) -> bool:
    s = _clean_multiline_string(value)
    return bool(s and MARKET_SIZE_RE.search(s))


def _looks_like_percentage(value: Optional[str]) -> bool:
    s = _clean_multiline_string(value)
    return bool(s and PERCENT_RE.search(s))


def _looks_like_runway(value: Optional[str]) -> bool:
    s = _clean_multiline_string(value)
    if not s:
        return False

    if RUNWAY_RE.search(s):
        return True

    # Structured template'te runway bazen sadece "10" gibi düz sayı geliyor.
    digits_only = re.sub(r"[^\d]", "", s)
    if digits_only:
        try:
            num = int(digits_only)
            if 1 <= num <= 60:
                return True
        except ValueError:
            pass

    return False


def _looks_like_round_label(value: Optional[str]) -> bool:
    s = _clean_multiline_string(value)
    return bool(s and ROUND_LABEL_RE.search(s))


def _looks_like_business_phrase_as_name(value: Optional[str]) -> bool:
    s = _clean_multiline_string(value)
    if not s:
        return False

    s_norm = _casefold_ascii(s)
    tokens = _ascii_word_tokens(s)

    if not tokens:
        return True

    if len(tokens) >= 2 and sum(1 for t in tokens if t in ABSTRACT_NAME_TOKENS) >= 1:
        return True
    if len(tokens) >= 3 and sum(1 for t in tokens if t in ABSTRACT_NAME_TOKENS) >= 2:
        return True
    if any(tok in {"fromintuitionto", "fasterscreening", "fromintuition"} for tok in tokens):
        return True
    if any(phrase in s_norm for phrase in {_casefold_ascii(x) for x in BAD_PERSON_PHRASES}):
        return True
    if " data " in f" {s_norm} " or " strategy " in f" {s_norm} ":
        return True

    return False


def _looks_like_chunk_dump(text: Optional[str]) -> bool:
    s = _clean_multiline_string(text)
    if not s:
        return False

    words = s.split()
    s_norm = _casefold_ascii(s)

    if len(words) > 80:
        return True

    heading_hits = sum(
        1
        for h in HEADING_BLACKLIST
        if _casefold_ascii(h) in s_norm
    )
    if heading_hits >= 4:
        return True

    if s.count("—") >= 3 or s.count(" - ") >= 4:
        return True

    if len(re.findall(r"\b(?:tam|sam|som|phase|aşama)\b", s_norm)) >= 3 and len(words) > 35:
        return True

    if len(re.findall(r"[A-ZÇĞİÖŞÜ]{4,}", s)) >= 4 and len(words) > 30:
        return True

    if re.search(r"(?i)\b(?:problem|solution|market size|iş modeli|roadmap|yol haritası|ekip|competition|rakip)\b", s):
        if len(words) > 35:
            return True

    return False


def _trim_words(text: str, max_words: int) -> Optional[str]:
    s = _clean_multiline_string(text)
    if not s:
        return None
    words = s.split()
    if len(words) <= max_words:
        return s
    trimmed = " ".join(words[:max_words]).strip(" ,;:-")
    return trimmed or None

PROMPT_ARTIFACT_PREFIX_RE = re.compile(
    r"(?is)^\s*(?:DOCUMENT TYPE|BELGE TÜRÜ)\s*:\s*.*?(?=\b(?:PROBLEM|SORUN|ÇÖZÜM|COZUM|SOLUTION|WHY NOW|NEDEN ŞİMDİ|NEDEN SIMDI|PRODUCT|ÜRÜN|URUN|PRODUCT VALUE|ÜRÜN DEĞERİ|URUN DEGERI|COMPETITION|REKABET|WHY WINS|NEDEN KAZANIR|MARKET|PAZAR|BUSINESS MODEL|İŞ MODELİ|IS MODELI|GO TO MARKET|PAZARA GİRİŞ|PAZARA GIRIS|TEAM|EKİP|EKIP|TRACTION|ÇEKİŞ|CEKIS|FUNDRAISING|YATIRIM)\s*:)"
)

PROMPT_ARTIFACT_LABEL_RE = re.compile(
    r"(?is)\b(?:DOCUMENT TYPE|BELGE TÜRÜ|STARTUP NAME|GİRİŞİM ADI|GIRISIM ADI|TAGLINE|SLOGAN|WEBSITE|WEB SİTESİ|WEB SITESI|LOCATION|KONUM|SECTOR|SEKTÖR|SEKTOR|STAGE|AŞAMA|ASAMA)\s*:\s*.*?(?=\b(?:DOCUMENT TYPE|BELGE TÜRÜ|STARTUP NAME|GİRİŞİM ADI|GIRISIM ADI|TAGLINE|SLOGAN|WEBSITE|WEB SİTESİ|WEB SITESI|LOCATION|KONUM|SECTOR|SEKTÖR|SEKTOR|STAGE|AŞAMA|ASAMA|PROBLEM|SORUN|ÇÖZÜM|COZUM|SOLUTION|WHY NOW|NEDEN ŞİMDİ|NEDEN SIMDI|PRODUCT|ÜRÜN|URUN|PRODUCT VALUE|ÜRÜN DEĞERİ|URUN DEGERI|COMPETITION|REKABET|WHY WINS|NEDEN KAZANIR|MARKET|PAZAR|BUSINESS MODEL|İŞ MODELİ|IS MODELI|GO TO MARKET|PAZARA GİRİŞ|PAZARA GIRIS|TEAM|EKİP|EKIP|TRACTION|ÇEKİŞ|CEKIS|FUNDRAISING|YATIRIM)\s*:|$)"
)

FIELD_LEADING_LABEL_RE = {
    "problem_solution.problem": re.compile(
        r"(?is)^.*?\b(?:PROBLEM|SORUN)\s*:\s*"
    ),
    "problem_solution.solution": re.compile(
        r"(?is)^.*?\b(?:SOLUTION|ÇÖZÜM|COZUM)\s*:\s*"
    ),
    "problem_solution.why_now": re.compile(
        r"(?is)^.*?\b(?:WHY NOW|NEDEN ŞİMDİ|NEDEN SIMDI)\s*:\s*"
    ),
    "product.product": re.compile(
        r"(?is)^.*?\b(?:PRODUCT|ÜRÜN|URUN)\s*:\s*"
    ),
    "product.product_value": re.compile(
        r"(?is)^.*?\b(?:PRODUCT VALUE|ÜRÜN DEĞERİ|URUN DEGERI|ÜRÜNÜN PAZARDAKİ DEĞERİ|URUNUN PAZARDAKI DEGERI)\s*:\s*"
    ),
    "competition.competition_summary": re.compile(
        r"(?is)^.*?\b(?:COMPETITION|REKABET|RAKİP ORTAMI|RAKIP ORTAMI)\s*:\s*"
    ),
    "competition.why_wins": re.compile(
        r"(?is)^.*?\b(?:WHY WINS|NEDEN KAZANIR|FARKLI KILAN NOKTALAR)\s*:\s*"
    ),
    "go_to_market.strategy_summary": re.compile(
        r"(?is)^.*?\b(?:GO TO MARKET|PAZARA GİRİŞ|PAZARA GIRIS|PAZARA GİRİŞ STRATEJİSİ|PAZARA GIRIS STRATEJISI)\s*:\s*"
    ),
    "business_model.business_model_summary": re.compile(
        r"(?is)^.*?\b(?:BUSINESS MODEL|İŞ MODELİ|IS MODELI)\s*:\s*"
    ),
    "market.market_description": re.compile(
        r"(?is)^.*?\b(?:MARKET|PAZAR|NEDEN BU PAZAR)\s*:\s*"
    ),
    "strategy.roadmap_summary": re.compile(
        r"(?is)^.*?\b(?:ROADMAP|YOL HARİTASI|YOL HARITASI)\s*:\s*"
    ),
}

def _strip_prompt_artifact_noise(field_path: str, value: Optional[str]) -> Optional[str]:
    s = _clean_multiline_string(value)
    if not s:
        return None

    original = s

    s = PROMPT_ARTIFACT_PREFIX_RE.sub("", s)
    s = PROMPT_ARTIFACT_LABEL_RE.sub("", s).strip(" ,;:-")

    field_re = FIELD_LEADING_LABEL_RE.get(field_path)
    if field_re:
        s = field_re.sub("", s).strip(" ,;:-")

    s = _normalize_space(s or "")
    if not s:
        return None

    # Temizlik sonrası sadece kısa başlık kırıntısı kaldıysa kabul etme
    if len(s.split()) < 4 and original != s:
        return None

    return s


def _clean_scalar_by_field(field_path: str, value: Any) -> Optional[str]:
    s = _strip_prompt_artifact_noise(field_path, value)
    if not s:
        s = _clean_multiline_string(value)
    if not s:
        return None

    LONG_FORM_FIELDS = {
        "problem_solution.problem",
        "problem_solution.solution",
        "problem_solution.why_now",
        "market.market_description",
        "product.product_value",
        "business_model.business_model_summary",
        "go_to_market.strategy_summary",
        "competition.competition_summary",
        "competition.why_wins",
        "strategy.impact",
        "strategy.why_now",
        "strategy.product_value_proposition",
        "strategy.roadmap_summary",
        "summary",
        "identity.summary",
        "team.team_summary",
        "fundraising.use_of_funds",
        "traction.traction_summary",
    }

    TRUNCATION_SENSITIVE_FIELDS = {
        "problem_solution.problem",
        "problem_solution.solution",
        "problem_solution.why_now",
        "market.market_description",
        "product.product_value",
        "business_model.business_model_summary",
        "go_to_market.strategy_summary",
        "competition.competition_summary",
        "competition.why_wins",
        "strategy.impact",
        "strategy.why_now",
        "strategy.product_value_proposition",
        "strategy.roadmap_summary",
        "summary",
        "identity.summary",
        "team.team_summary",
        "fundraising.use_of_funds",
        "traction.traction_summary",
    }

    PROBLEM_SOLUTION_FIELDS = {
        "problem_solution.problem",
        "problem_solution.solution",
        "problem_solution.why_now",
    }

    ALLOW_TRUNCATED_BUT_TRIM_FIELDS = {
        "go_to_market.strategy_summary",
        "strategy.why_now",
        "strategy.product_value_proposition",
        "competition.competition_summary",
        "competition.why_wins",
        "fundraising.use_of_funds",
        "traction.traction_summary",
        "team.team_summary",
        "summary",
        "identity.summary",
    }

    if _looks_like_truncated_tail(s) and field_path in TRUNCATION_SENSITIVE_FIELDS:
        trimmed = s.rstrip(" ,;:-")
        if field_path in PROBLEM_SOLUTION_FIELDS:
            if _word_count(trimmed) < 8:
                return None
            s = trimmed
        elif field_path in ALLOW_TRUNCATED_BUT_TRIM_FIELDS:
            if _word_count(trimmed) < 8:
                return None
            s = trimmed
        else:
            return None

    if _looks_like_chunk_dump(s):
        if _word_count(s) < 20:
            return None
        if field_path in PROBLEM_SOLUTION_FIELDS and _word_count(s) > 70:
            s = _trim_words(s, 70)
            if not s:
                return None

    if _has_multi_clause_shape(s):
        if _word_count(s) < 10:
            return None

    if _looks_like_label_stack(s):
        return None

    if re.search(
        r"(?i)\b(?:document type|belge türü|startup name|girişim adı|girisim adi|tagline|slogan|website|web sitesi|location|konum|sector|sektör|sektor|stage|aşama|asama)\s*:",
        s,
    ):
        return None

    if _looks_like_heading(s) and field_path not in {
        "identity.startup_name",
        "identity.one_liner",
    }:
        return None

    max_words_by_field = {
        "identity.startup_name": 6,
        "identity.one_liner": 14,
        "identity.summary": 26,
        "identity.stage": 4,
        "identity.sector": 5,
        "identity.subsector": 6,
        "identity.hq_location": 10,
        "identity.website": 6,

        "problem_solution.problem": 55,
        "problem_solution.solution": 55,
        "problem_solution.why_now": 28,

        "product.product": 8,
        "product.product_value": 40,
        "product.decision_flow.learning_loop": 30,
        "product.technology_architecture.ai_type": 10,
        "product.technology_architecture.data_pipeline": 24,
        "product.technology_architecture.real_time_capability": 10,
        "product.technology_architecture.learning_mechanism": 16,
        "product.technology_architecture.explainability": 18,

        "market.market_description": 36,
        "market.target_customer": 18,
        "market.customer_segment": 18,
        "market.tam": 8,
        "market.sam": 8,
        "market.som": 8,
        "market.market_size_summary": 18,
        "market.timing_reason": 24,

        "business_model.business_model_summary": 30,
        "business_model.pricing_model": 14,
        "business_model.subscription_component": 14,
        "business_model.commission_component": 14,
        "business_model.enterprise_component": 14,
        "business_model.licensing_component": 14,

        "go_to_market.strategy_summary": 34,
        "go_to_market.distribution_model": 14,
        "go_to_market.sales_motion": 12,

        "traction.traction_summary": 32,
        "traction.users_or_customers": 16,
        "traction.growth_rate": 10,
        "traction.pilots": 18,
        "traction.partnerships": 18,

        "financials.revenue_summary": 22,
        "financials.arr": 8,
        "financials.mrr": 8,
        "financials.gmv": 8,
        "financials.burn": 8,
        "financials.runway": 8,
        "financials.unit_economics_summary": 22,

        "fundraising.fundraising_status": 8,
        "fundraising.ask_amount": 8,
        "fundraising.currency": 3,
        "fundraising.round": 5,
        "fundraising.use_of_funds": 28,
        "fundraising.timing": 10,

        "competition.competition_summary": 32,
        "competition.moat_or_defensibility": 24,
        "competition.why_wins": 28,

        "team.team_summary": 26,
        "team.hiring_plan": 18,

        "strategy.impact": 24,
        "strategy.why_now": 28,
        "strategy.product_value_proposition": 34,
        "strategy.roadmap_summary": 30,

        "summary": 26,
    }

    limit = max_words_by_field.get(field_path, 18)
    words = s.split()

    if len(words) > limit:
        if field_path in LONG_FORM_FIELDS:
            s = _trim_words(s, limit)
            if not s:
                return None
            if _looks_like_truncated_tail(s) and field_path in TRUNCATION_SENSITIVE_FIELDS:
                trimmed = s.rstrip(" ,;:-")
                if _word_count(trimmed) < 8:
                    return None
                s = trimmed
        else:
            return None

    if field_path == "identity.website":
        s_norm = _casefold_ascii(s)
        if not (re.search(r"(?i)\b(?:https?://|www\.)", s) or "." in s_norm):
            return None

    if field_path == "fundraising.currency":
        if _casefold_ascii(s) not in {"usd", "eur", "tl", "try", "$", "€", "₺"}:
            return None

    if field_path in {"market.tam", "market.sam", "market.som"}:
        if not _looks_like_market_size(s):
            return None

    if field_path == "fundraising.ask_amount":
        if not _looks_like_money(s):
            return None
        digits_only = re.sub(r"\D", "", s)
        if digits_only and len(digits_only) <= 3:
            return None

    if field_path == "financials.runway" and not _looks_like_runway(s):
        return None

    if field_path == "fundraising.round" and not _looks_like_round_label(s):
        return None

    if field_path == "identity.stage":
        if _casefold_ascii(s) not in {
            "pre-seed", "pre seed", "seed", "series a", "series b", "series c",
            "mvp", "fikir", "idea", "preseed"
        }:
            return None

    if field_path == "identity.startup_name":
        if _looks_like_business_phrase_as_name(s):
            return None
        if len(s.split()) > 4:
            return None

    if field_path == "identity.hq_location":
        s_norm = _casefold_ascii(s)
        if len(s.split()) > 10:
            return None
        if not re.search(r"[A-Za-zÇĞİÖŞÜçğıöşü]", s):
            return None
        if "," not in s and s_norm in {"turkey", "turkiye", "türkiye"}:
            return None

    if field_path == "market.market_description":
        s_norm = _casefold_ascii(s)
        banned_productish = {
            "matchscore",
            "decision engine",
            "karar motoru",
        }
        if any(term in s_norm for term in banned_productish):
            return None

    if field_path == "identity.summary":
        monetization_terms = {
            "abonelik",
            "subscription",
            "komisyon",
            "commission",
            "gelir",
            "revenue",
            "premium erişim",
            "enterprise access",
            "kurumsal erişim",
            "licensing",
            "lisans",
        }
        if _contains_any_term(s, monetization_terms):
            return None

    if field_path == "competition.competition_summary":
        s_norm = _casefold_ascii(s)
        if any(term in s_norm for term in {_casefold_ascii(x) for x in GTM_BANNED_FROM_COMPETITION}):
            if not any(h in s_norm for h in {_casefold_ascii(x) for x in COMPETITOR_HINTS}):
                if _word_count(s) < 8:
                    return None

    if field_path == "competition.why_wins":
        s_norm = _casefold_ascii(s)
        why_now_terms = {
            "neden şimdi",
            "why now",
            "timing",
            "şimdi",
            "zamanlama",
            "şeffaf olmayan",
            "manüel süreçler",
            "manual süreçler",
            "manual processes",
        }
        if _word_count(s) < 6:
            return None
        if any(_casefold_ascii(x) in s_norm for x in why_now_terms):
            if _word_count(s) < 10:
                return None

    if field_path == "problem_solution.problem":
        banned_hits = _count_matching_terms(s, PROBLEM_SOLUTION_BANNED_TERMS["problem"])
        if banned_hits >= 2:
            return None

    if field_path == "problem_solution.solution":
        banned_hits = _count_matching_terms(s, PROBLEM_SOLUTION_BANNED_TERMS["solution"])
        if banned_hits >= 2:
            return None

    if field_path == "business_model.business_model_summary":
        if _contains_any_term(s, BUSINESS_MODEL_BANNED_TERMS):
            return None

        monetization_hits = _count_matching_terms(s, BUSINESS_MODEL_REQUIRED_TERMS)

        if monetization_hits < 1:
            if _word_count(s) < 8:
                return None

        if _looks_like_truncated_tail(s):
            trimmed = s.rstrip(" ,;:-")
            if _word_count(trimmed) < 8:
                return None
            s = trimmed

    if field_path in {
        "business_model.subscription_component",
        "business_model.commission_component",
        "business_model.enterprise_component",
        "business_model.licensing_component",
        "business_model.pricing_model",
    }:
        if _contains_any_term(s, BUSINESS_MODEL_BANNED_TERMS):
            return None

        if _word_count(s) < 2:
            return None

    if field_path == "go_to_market.strategy_summary":
        if _contains_any_term(s, GTM_BANNED_PRODUCT_TERMS):
            return None

    if field_path in {"go_to_market.distribution_model", "go_to_market.sales_motion"}:
        if _contains_any_term(s, GTM_BANNED_PRODUCT_TERMS):
            return None

    if field_path == "team.team_summary":
        if _contains_any_term(s, BUSINESS_MODEL_REQUIRED_TERMS | GTM_REQUIRED_TERMS | GTM_BANNED_PRODUCT_TERMS):
            return None

    if field_path == "competition.moat_or_defensibility":
        if _contains_any_term(s, GTM_REQUIRED_TERMS):
            return None

    if field_path == "strategy.roadmap_summary":
        if _contains_any_term(s, BUSINESS_MODEL_REQUIRED_TERMS):
            return None

    contamination_sensitive_but_keepable = {
        "problem_solution.problem",
        "problem_solution.solution",
        "problem_solution.why_now",
        "product.product_value",
        "strategy.product_value_proposition",
        "market.market_description",
        "go_to_market.strategy_summary",
        "strategy.why_now",
    }
    if _field_has_topic_contamination(field_path, s):
        if field_path not in contamination_sensitive_but_keepable:
            return None

    return s


def _scalar_quality_score(field_path: str, value: Optional[str]) -> int:
    s = _clean_scalar_by_field(field_path, value)
    if not s:
        return -10_000

    score = 0
    wc = _word_count(s)

    if wc <= 3:
        score += 14
    elif wc <= 8:
        score += 10
    elif wc <= 16:
        score += 4
    elif wc <= 30:
        score -= 4
    else:
        score -= 16

    if len(s) <= 40:
        score += 6
    elif len(s) <= 90:
        score += 2
    elif len(s) > 180:
        score -= 10

    if _has_multi_clause_shape(s):
        score -= 14

    if _looks_like_label_stack(s):
        score -= 18

    if _looks_like_heading(s):
        score -= 12

    if _field_has_topic_contamination(field_path, s):
        score -= 20

    if _looks_like_chunk_dump(s):
        score -= 30

    if field_path == "identity.website":
        s_norm = _casefold_ascii(s)
        if re.search(r"(?i)\b(?:https?://|www\.)", s) or "." in s_norm:
            score += 20
        else:
            score -= 25

    if field_path == "fundraising.currency":
        s_norm = _casefold_ascii(s)
        if s_norm in {"usd", "eur", "try", "tl", "gbp", "$", "€", "₺"}:
            score += 18
        else:
            score -= 15

    if field_path in {"market.tam", "market.sam", "market.som"}:
        if _looks_like_market_size(s):
            score += 18
        else:
            score -= 18

    if field_path in {"financials.arr", "financials.mrr", "financials.gmv", "financials.burn", "fundraising.ask_amount"}:
        if _looks_like_money(s):
            score += 18
        else:
            score -= 18

    if field_path == "financials.runway":
        if _looks_like_runway(s):
            score += 18
        else:
            score -= 18

    if field_path == "identity.stage":
        if _casefold_ascii(s) in {
            "pre-seed", "pre seed", "seed", "series a", "series b", "series c",
            "mvp", "fikir", "idea", "preseed"
        }:
            score += 16
        else:
            score -= 14

    if field_path == "identity.startup_name":
        if not _looks_like_business_phrase_as_name(s) and len(s.split()) <= 4:
            score += 22
        else:
            score -= 24

    if field_path == "identity.hq_location":
        # "Kayseri, Türkiye" gibi spesifik lokasyonlar tek kelimelik ülke adından daha değerli.
        if "," in s:
            score += 16
        elif len(s.split()) == 1 and _casefold_ascii(s) in {"turkey", "türkiye"}:
            score += 2
        else:
            score += 6

    if field_path == "identity.summary":
        s_norm = _casefold_ascii(s)
        monetization_terms = {
            "abonelik",
            "subscription",
            "komisyon",
            "commission",
            "gelir",
            "revenue",
            "premium erişim",
            "enterprise access",
            "kurumsal erişim",
            "licensing",
            "lisans",
        }
        if any(_casefold_ascii(x) in s_norm for x in monetization_terms):
            score -= 30

    if field_path in {
        "problem_solution.why_now",
        "strategy.why_now",
        "market.market_description",
        "competition.competition_summary",
        "go_to_market.strategy_summary",
        "strategy.product_value_proposition",
        "product.product_value",
    }:
        if _looks_like_truncated_tail(s):
            if field_path == "problem_solution.why_now" and _word_count(s) >= 8:
                score -= 8
            else:
                score -= 25

    if field_path == "business_model.business_model_summary":
        s_norm = _casefold_ascii(s)
        monetization_terms = {
            "abonelik", "subscription", "komisyon", "commission", "gelir", "revenue",
            "ücret", "fee", "pricing", "price", "lisans", "licensing", "enterprise",
            "monetization", "monetizasyon", "iş modeli", "business model",
        }
        if any(term in s_norm for term in monetization_terms):
            score += 18
        elif _word_count(s) >= 8:
            score += 4
        else:
            score -= 22

    if field_path == "go_to_market.strategy_summary":
        s_norm = _casefold_ascii(s)
        gtm_terms = {
            "kanal", "channel", "sales", "satış", "distribution", "dağıtım",
            "partner", "partnership", "growth", "edinim", "acquisition",
            "go-to-market", "gtm", "launch", "rollout",
        }
        if any(term in s_norm for term in gtm_terms):
            score += 16
        else:
            score -= 20

    if field_path == "problem_solution.solution":
        s_norm = _casefold_ascii(s)
        solution_terms = {
            "platform", "ürün", "product", "sistem", "system",
            "altyapı", "engine", "motor", "eşleştir", "analyze",
            "analiz", "xai", "explainable",
        }
        if any(term in s_norm for term in solution_terms):
            score += 14
        else:
            score -= 18

    if field_path == "market.market_description":
        s_norm = _casefold_ascii(s)
        contamination_terms = {
            "yatırım kararlarını doğrulama",
            "açıklanabilir yapay zeka",
            "matchscore",
            "karar motoru",
        }
        hit_count = sum(1 for term in contamination_terms if term in s_norm)
        if hit_count >= 2:
            score -= 22

    return score


def _merge_scalar(field_path: str, left: Any, right: Any) -> Any:
    left_clean = _clean_scalar_by_field(field_path, left)
    right_clean = _clean_scalar_by_field(field_path, right)

    if left_clean is None and right_clean is None:
        return None
    if left_clean is None:
        return right_clean
    if right_clean is None:
        return left_clean

    if _casefold_ascii(left_clean) == _casefold_ascii(right_clean):
        return left_clean

    LONG_FORM_FIELDS = {
        "problem_solution.problem",
        "problem_solution.solution",
        "problem_solution.why_now",
        "market.market_description",
        "product.product_value",
        "business_model.business_model_summary",
        "go_to_market.strategy_summary",
        "competition.competition_summary",
        "competition.why_wins",
        "strategy.impact",
        "strategy.why_now",
        "strategy.product_value_proposition",
        "strategy.roadmap_summary",
        "summary",
        "identity.summary",
        "team.team_summary",
        "fundraising.use_of_funds",
        "traction.traction_summary",
    }

    NUMERIC_PRIORITY_FIELDS = {
        "market.tam",
        "market.sam",
        "market.som",
        "financials.arr",
        "financials.mrr",
        "financials.gmv",
        "financials.burn",
        "financials.runway",
        "fundraising.ask_amount",
        "fundraising.round",
        "fundraising.currency",
        "identity.stage",
        "identity.website",
    }

    left_score = _scalar_quality_score(field_path, left_clean)
    right_score = _scalar_quality_score(field_path, right_clean)

    left_norm = _casefold_ascii(left_clean)
    right_norm = _casefold_ascii(right_clean)

    left_wc = _word_count(left_clean)
    right_wc = _word_count(right_clean)

    if field_path in NUMERIC_PRIORITY_FIELDS:
        if right_score > left_score:
            return right_clean
        if left_score > right_score:
            return left_clean
        if left_wc < right_wc:
            return left_clean
        if right_wc < left_wc:
            return right_clean
        return left_clean

    if field_path in LONG_FORM_FIELDS:
        # biri diğerini kapsıyorsa ve uzun olan bariz kirli değilse, uzun olanı koru
        if left_norm and right_norm and left_norm != right_norm:
            if left_norm in right_norm and not _looks_like_chunk_dump(right_clean):
                return right_clean
            if right_norm in left_norm and not _looks_like_chunk_dump(left_clean):
                return left_clean

        left_bad = sum([
            1 if _looks_like_label_stack(left_clean) else 0,
            1 if _looks_like_heading(left_clean) else 0,
            1 if _field_has_topic_contamination(field_path, left_clean) else 0,
            1 if _looks_like_chunk_dump(left_clean) else 0,
        ])
        right_bad = sum([
            1 if _looks_like_label_stack(right_clean) else 0,
            1 if _looks_like_heading(right_clean) else 0,
            1 if _field_has_topic_contamination(field_path, right_clean) else 0,
            1 if _looks_like_chunk_dump(right_clean) else 0,
        ])

        if left_bad < right_bad:
            return left_clean
        if right_bad < left_bad:
            return right_clean

        left_trunc = _looks_like_truncated_tail(left_clean) or _looks_like_truncated_fragment(left_clean)
        right_trunc = _looks_like_truncated_tail(right_clean) or _looks_like_truncated_fragment(right_clean)

        if left_trunc and not right_trunc:
            return right_clean
        if right_trunc and not left_trunc:
            return left_clean

        # long-form alanlarda daha bilgilendirici olanı koru
        if right_score > left_score + 4:
            return right_clean
        if left_score > right_score + 4:
            return left_clean

        # burada kısa olanı değil, daha zengin olanı tercih ediyoruz
        if left_wc >= right_wc:
            return left_clean
        return right_clean

    if right_score > left_score:
        return right_clean
    if left_score > right_score:
        return left_clean

    if left_wc < right_wc:
        return left_clean
    if right_wc < left_wc:
        return right_clean

    if len(left_clean) < len(right_clean):
        return left_clean
    if len(right_clean) < len(left_clean):
        return right_clean

    return left_clean

def _is_valid_risk_item(s: str) -> bool:
    s = _clean_multiline_string(s)
    if not s:
        return False

    s_l = _casefold_ascii(s)
    if len(s.split()) < 2:
        return False

    banned_substrings = [
        "decision engine",
        "data-rich",
        "multi parameter",
        "multi-parameter",
        "platform",
        "product",
        "solution",
        "market fit",
        "pazar uyumu",
    ]
    if any(_casefold_ascii(x) in s_l for x in banned_substrings):
        return False

    risk_keywords = [
        "risk", "loss", "losses", "bias", "biased", "uncertain",
        "uncertainty", "failure", "threat", "missed", "mismatch",
        "inefficient", "inefficiency", "manual", "opaque",
        "incorrect", "wrong", "dependency", "constraint",
        "bottleneck", "eroding trust", "elevated risk",
        "wasted capital", "compliance", "regulatory", "legal",
        "execution", "runway", "burn", "competition", "adoption",
        "kayıp", "risk", "yanlış", "hatalı",
    ]
    if any(_casefold_ascii(k) in s_l for k in risk_keywords):
        return True

    return False


def _is_valid_claim_item(s: str) -> bool:
    s = _clean_multiline_string(s)
    if not s:
        return False

    words = s.split()
    s_l = _casefold_ascii(s)

    if len(words) < 7:
        return False

    weak_starts = [
        "yüksek ",
        "güçlü ",
        "modüler ",
        "ölçeklenebilir ",
        "platform ",
    ]
    if any(s_l.startswith(_casefold_ascii(x)) for x in weak_starts):
        return False

    indicative_terms = [
        "is", "are", "does", "enables", "provides", "uses",
        "replaces", "improves", "analyzes", "transforms",
        "supports", "creates", "delivers", "helps",
        "sağlar", "oluşturur", "sunar", "analiz eder",
        "iyileştirir", "dönüştürür", "mümkün kılar",
    ]
    if not any(_casefold_ascii(t) in s_l for t in indicative_terms):
        return False

    if _looks_like_chunk_dump(s):
        return False

    return True


def _canonicalize_role(role: Optional[str]) -> Optional[str]:
    s = _clean_multiline_string(role)
    if not s:
        return None

    s_norm = _casefold_ascii(s)
    tokens = _ascii_word_tokens(s)

    EXEC_ROLE_TOKENS = {
        "ceo", "cto", "cfo", "coo", "cmo", "cpo",
        "chief executive officer",
        "chief technology officer",
        "chief financial officer",
        "chief operating officer",
        "chief marketing officer",
        "chief product officer",
    }

    is_explicit_exec_role = s_norm in {_casefold_ascii(x) for x in EXEC_ROLE_TOKENS}

    if s_norm in {_casefold_ascii(x) for x in BAD_KEY_ROLE_TERMS}:
        return None

    if not is_explicit_exec_role:
        if _looks_like_heading(s) or _looks_like_process_step(s) or _looks_like_feature_phrase(s):
            return None

    if any(tok in {_casefold_ascii(x) for x in ROLE_CONTEXT_BLOCKLIST} for tok in tokens):
        return None

    boundary_map = [
        # Founder + executive combined roles
        (r"\bco[- ]founder\b[\s/&,\-]*\bceo\b", "CEO"),
        (r"\bco[- ]founder\b[\s/&,\-]*\bcto\b", "CTO"),
        (r"\bco[- ]founder\b[\s/&,\-]*\bcfo\b", "CFO"),
        (r"\bco[- ]founder\b[\s/&,\-]*\bcoo\b", "COO"),
        (r"\bco[- ]founder\b[\s/&,\-]*\bcmo\b", "CMO"),
        (r"\bco[- ]founder\b[\s/&,\-]*\bcpo\b", "CPO"),

        (r"\bkurucu ortak\b[\s/&,\-]*\bceo\b", "CEO"),
        (r"\bkurucu ortak\b[\s/&,\-]*\bcto\b", "CTO"),
        (r"\bkurucu ortak\b[\s/&,\-]*\bcfo\b", "CFO"),
        (r"\bkurucu ortak\b[\s/&,\-]*\bcoo\b", "COO"),
        (r"\bkurucu ortak\b[\s/&,\-]*\bcmo\b", "CMO"),
        (r"\bkurucu ortak\b[\s/&,\-]*\bcpo\b", "CPO"),

        (r"\bkurucu\/\s*ceo\b", "CEO"),
        (r"\bkurucu\/\s*cto\b", "CTO"),
        (r"\bkurucu\/\s*cfo\b", "CFO"),
        (r"\bkurucu\/\s*coo\b", "COO"),
        (r"\bkurucu\/\s*cmo\b", "CMO"),
        (r"\bkurucu\/\s*cpo\b", "CPO"),

        (r"\bkurucu ortak\/\s*ceo\b", "CEO"),
        (r"\bkurucu ortak\/\s*cto\b", "CTO"),
        (r"\bkurucu ortak\/\s*cfo\b", "CFO"),
        (r"\bkurucu ortak\/\s*coo\b", "COO"),
        (r"\bkurucu ortak\/\s*cmo\b", "CMO"),
        (r"\bkurucu ortak\/\s*cpo\b", "CPO"),

        (r"\bfounder\b[\s/&,\-]*\bceo\b", "CEO"),
        (r"\bfounder\b[\s/&,\-]*\bcto\b", "CTO"),
        (r"\bfounder\b[\s/&,\-]*\bcfo\b", "CFO"),
        (r"\bfounder\b[\s/&,\-]*\bcoo\b", "COO"),
        (r"\bfounder\b[\s/&,\-]*\bcmo\b", "CMO"),
        (r"\bfounder\b[\s/&,\-]*\bcpo\b", "CPO"),

        (r"\bkurucu\b[\s/&,\-]*\bceo\b", "CEO"),
        (r"\bkurucu\b[\s/&,\-]*\bcto\b", "CTO"),
        (r"\bkurucu\b[\s/&,\-]*\bcfo\b", "CFO"),
        (r"\bkurucu\b[\s/&,\-]*\bcoo\b", "COO"),
        (r"\bkurucu\b[\s/&,\-]*\bcmo\b", "CMO"),
        (r"\bkurucu\b[\s/&,\-]*\bcpo\b", "CPO"),

        # Founders / C-level
        (r"\bchief executive officer\b", "CEO"),
        (r"\bceo\b", "CEO"),
        (r"\bchief technology officer\b", "CTO"),
        (r"\bcto\b", "CTO"),
        (r"\bchief financial officer\b", "CFO"),
        (r"\bcfo\b", "CFO"),
        (r"\bchief operating officer\b", "COO"),
        (r"\bcoo\b", "COO"),
        (r"\bchief marketing officer\b", "CMO"),
        (r"\bcmo\b", "CMO"),
        (r"\bchief product officer\b", "CPO"),
        (r"\bcpo\b", "CPO"),

        (r"\bco[- ]founder\b", "Co-Founder"),
        (r"\bkurucu ortak\b", "Co-Founder"),
        (r"\bfounder\b", "Founder"),
        (r"\bkurucu\b", "Founder"),

        # Product
        (r"\bhead of product\b", "Head of Product"),
        (r"\bproduct lead\b", "Head of Product"),
        (r"\bproduct manager\b", "Product Manager"),
        (r"\bpm\b", "Product Manager"),

        # Engineering / Tech
        (r"\bbackend developer\b", "Software Engineer"),
        (r"\bfrontend developer\b", "Software Engineer"),
        (r"\bfull[- ]stack developer\b", "Software Engineer"),
        (r"\bsoftware engineer\b", "Software Engineer"),
        (r"\bdata scientist\b", "Data Scientist"),
        (r"\bml engineer\b", "ML Engineer"),
        (r"\bmachine learning engineer\b", "ML Engineer"),
        (r"\bdevops engineer\b", "DevOps Engineer"),
        (r"\bdevops\b", "DevOps Engineer"),
        (r"\bdeveloper\b", "Software Engineer"),

        # Growth / Marketing
        (r"\bhead of growth\b", "Head of Growth"),
        (r"\bgrowth lead\b", "Head of Growth"),
        (r"\bgrowth manager\b", "Growth Manager"),
        (r"\bmarketing manager\b", "Marketing Manager"),
        (r"\bperformance marketing\b", "Performance Marketing"),
        (r"\bbrand manager\b", "Brand Manager"),
        (r"\bmarketing\b", "Marketing"),
        (r"\bpazarlama\b", "Marketing"),
        (r"\bbrand\b", "Marketing"),
        (r"\bmarka\b", "Marketing"),

        # Business / Sales
        (r"\bbusiness development\b", "Business Development"),
        (r"\bsales manager\b", "Sales Manager"),
        (r"\baccount manager\b", "Account Manager"),

        # Operations
        (r"\boperations manager\b", "Operations Manager"),
        (r"\boperations\b", "Operations"),
        (r"\bsupply chain\b", "Supply Chain"),
        (r"\blogistics\b", "Logistics"),

        # Finance / Legal
        (r"\bfinance\b", "Finance"),
        (r"\bfinancial\b", "Finance"),
        (r"\bfinans\b", "Finance"),
        (r"\blegal\b", "Legal"),

        # Customer
        (r"\bcustomer success\b", "Customer Success"),
        (r"\bcustomer support\b", "Customer Support"),
        (r"\bsupport\b", "Customer Support"),

        # Advisor
        (r"\badvisor\b", "Advisor"),
        (r"\bdanisman\b", "Advisor"),
        (r"\bdanışman\b", "Advisor"),

        # Content / Media
        (r"\bcontent production\b", "Content Production"),
        (r"\bsocial media\b", "Content Production"),
        (r"\bsosyal medya\b", "Content Production"),
        (r"\bcontent\b", "Content Production"),
    ]

    for pattern, canonical in boundary_map:
        if re.search(pattern, s_norm, flags=re.IGNORECASE):
            return canonical

    if len(s.split()) <= 4 and s in VALID_ROLE_HINTS:
        return ROLE_CANONICAL_MAP.get(_casefold_ascii(s), s)

    return None


def _is_valid_key_role_item(s: str) -> bool:
    role = _canonicalize_role(s)
    if not role:
        return False
    # Keep executive titles in key_roles; only bucket labels are too generic.
    if role in {"Founder", "Co-Founder"}:
        return False
    return True


def _is_valid_market_driver(item: str) -> bool:
    s = _clean_multiline_string(item)
    if not s:
        return False

    s_norm = _casefold_ascii(s)
    if _looks_like_heading(s) or _looks_like_process_step(s) or _looks_like_feature_phrase(s):
        return False
    if any(_casefold_ascii(x) in s_norm for x in MARKET_DRIVER_BANNED_TERMS):
        return False
    return True


def _is_valid_feature(item: str) -> bool:
    s = _clean_multiline_string(item)
    if not s:
        return False
    if _looks_like_heading(s) or _looks_like_process_step(s):
        return False
    if _looks_like_chunk_dump(s):
        return False
    s_norm = _casefold_ascii(s)
    if any(_casefold_ascii(x) in s_norm for x in FEATURE_BANNED_TERMS):
        return False
    if "genliğini gözlemlemez" in s_norm:
        return False
    return True


def _coerce_list_of_strings(value: Any, *, item_filter=None, item_mapper=None, max_items: int = 12) -> List[str]:
    if not isinstance(value, list):
        return []

    result: List[str] = []
    seen: Set[str] = set()

    for item in value:
        s = _clean_multiline_string(item)
        if not s:
            continue

        if item_mapper:
            s = item_mapper(s)
            if not s:
                continue

        if _looks_like_chunk_dump(s):
            continue

        if item_filter and not item_filter(s):
            continue

        key = _casefold_ascii(s)
        if key in seen:
            continue

        seen.add(key)
        result.append(s)
        if len(result) >= max_items:
            break

    return result


def _merge_list_unique_strings(old_value: Any, new_value: Any, *, item_filter=None, item_mapper=None, max_items: int = 12) -> List[str]:
    merged: List[str] = []
    seen: Set[str] = set()

    old_list = old_value if isinstance(old_value, list) else []
    new_list = new_value if isinstance(new_value, list) else []

    for item in old_list + new_list:
        s = _clean_multiline_string(item)
        if not s:
            continue

        if item_mapper:
            s = item_mapper(s)
            if not s:
                continue

        if _looks_like_chunk_dump(s):
            continue

        if item_filter and not item_filter(s):
            continue

        key = _casefold_ascii(s)
        if key in seen:
            continue

        seen.add(key)
        merged.append(s)
        if len(merged) >= max_items:
            break

    return merged


def _coerce_list_of_dicts(value: Any) -> List[Dict[str, Any]]:
    if not isinstance(value, list):
        return []
    return [item for item in value if isinstance(item, dict)]


def _dict_marker(item: Dict[str, Any]) -> str:
    normalized: List[Tuple[str, Any]] = []
    for k, v in sorted(item.items()):
        if isinstance(v, str):
            normalized.append((k, _casefold_ascii(v)))
        else:
            normalized.append((k, v))
    return str(normalized)


def _dedupe_dict_list(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    deduped: List[Dict[str, Any]] = []
    seen: Set[str] = set()

    for item in items:
        marker = _dict_marker(item)
        if marker in seen:
            continue
        seen.add(marker)
        deduped.append(item)

    return deduped


def _merge_list_of_dicts(old_value: Any, new_value: Any) -> List[Dict[str, Any]]:
    old_list = _coerce_list_of_dicts(old_value)
    new_list = _coerce_list_of_dicts(new_value)
    return _dedupe_dict_list(old_list + new_list)


def _empty_extracted_template() -> Dict[str, Any]:
    return {
        "identity": {
            "startup_name": None,
            "one_liner": None,
            "summary": None,
            "sector": None,
            "subsector": None,
            "category_tags": [],
            "stage": None,
            "hq_location": None,
            "website": None,
            "geography_focus": [],
        },
        "problem_solution": {
            "problem": None,
            "solution": None,
            "why_now": None,
            "pain_points": [],
            "urgency_signals": [],
        },
        "product": {
            "product": None,
            "product_value": None,
            "core_features": [],
            "decision_flow": {
                "inputs": [],
                "processing_layers": [],
                "outputs": [],
                "learning_loop": None,
            },
            "technology_architecture": {
                "core_components": [],
                "ai_type": None,
                "data_pipeline": None,
                "real_time_capability": None,
                "learning_mechanism": None,
                "explainability": None,
            },
        },
        "market": {
            "market_description": None,
            "target_customer": None,
            "customer_segment": None,
            "tam": None,
            "sam": None,
            "som": None,
            "market_size_summary": None,
            "market_drivers": [],
            "timing_reason": None,
        },
        "business_model": {
            "business_model_summary": None,
            "revenue_streams": [],
            "pricing_model": None,
            "subscription_component": None,
            "commission_component": None,
            "enterprise_component": None,
            "licensing_component": None,
        },
        "go_to_market": {
            "strategy_summary": None,
            "phases": [],
            "channels": [],
            "distribution_model": None,
            "sales_motion": None,
            "partnerships": [],
        },
        "traction": {
            "traction_summary": None,
            "users_or_customers": None,
            "growth_rate": None,
            "pilots": None,
            "partnerships": None,
            "milestones": [],
            "validation_signals": [],
            "named_customers_or_logos": [],
        },
        "financials": {
            "revenue_summary": None,
            "arr": None,
            "mrr": None,
            "gmv": None,
            "burn": None,
            "runway": None,
            "unit_economics_summary": None,
        },
        "fundraising": {
            "fundraising_status": None,
            "ask_amount": None,
            "currency": None,
            "round": None,
            "use_of_funds": None,
            "timing": None,
        },
        "competition": {
            "competition_summary": None,
            "named_competitors": [],
            "alternatives": [],
            "differentiators": [],
            "moat_or_defensibility": None,
            "why_wins": None,
        },
        "team": {
            "team_summary": None,
            "founders": [],
            "team_members": [],
            "advisors": [],
            "key_roles": [],
            "hiring_plan": None,
            "team_strength_signals": [],
            "team_gaps": [],
        },
        "risks": {
            "explicit_risks": [],
            "risk_signals": [],
            "dependencies": [],
            "regulatory_or_legal": [],
            "execution_risks": [],
            "market_risks": [],
        },
        "strategy": {
            "impact": None,
            "why_now": None,
            "product_value_proposition": None,
            "roadmap_summary": None,
            "roadmap_phases": [],
            "strategic_priorities": [],
        },
        "supporting_points": {
            "claims": [],
            "evidence_snippets": [],
        },
        "summary": None,
    }


def _is_valid_person_name(name: Optional[str]) -> bool:
    s = _clean_multiline_string(name)
    if not s:
        return False

    s_norm = _casefold_ascii(s)
    tokens = s.split()
    ascii_tokens = _ascii_word_tokens(s)

    if _looks_like_heading(s) or _looks_like_process_step(s) or _looks_like_feature_phrase(s):
        return False
    if s_norm in {_casefold_ascii(x) for x in BAD_PERSON_PHRASES}:
        return False
    if _looks_like_org_or_institution_label(s):
        return False
    if len(tokens) < 2 or len(tokens) > 4:
        return False
    if _looks_like_business_phrase_as_name(s):
        return False

    banned_keywords = [
        "problem", "market", "roadmap", "phase", "plan", "geliştirme",
        "hazırlama", "strateji", "model", "veri", "algoritma", "sistem",
        "platform", "grafik", "iş paketi", "lansman", "kampanya", "akış",
        "karar", "analiz", "summary", "competition", "traction", "financials",
        "erişim", "lisanslama", "değeri", "noktalar",
    ]
    if any(_casefold_ascii(k) in s_norm for k in banned_keywords):
        return False

    # burada önceki kadar agresif davranmıyoruz
    abstract_hits = sum(1 for tok in ascii_tokens if tok in ABSTRACT_NAME_TOKENS)
    if abstract_hits >= 2:
        return False

    for phrase in PERSON_SUFFIX_ROLE_PHRASES:
        if s_norm.endswith(_casefold_ascii(phrase)):
            return False

    if s in {"Kurucu", "Kurucu Ortak", "Founder", "Co-Founder"}:
        return False

    if not all(re.match(r"^[A-ZÇĞİÖŞÜ][a-zçğıöşü]+$", tok) for tok in tokens):
        return False

    return True


def _sanitize_person_details(name: Optional[str], details: Any) -> Optional[str]:
    s = _clean_multiline_string(details)
    clean_name = _clean_multiline_string(name)

    if not s:
        return None

    if clean_name and _casefold_ascii(s) == _casefold_ascii(clean_name):
        return None

    if _looks_like_truncated_fragment(s):
        return None

    if len(s.split()) > 10:
        s = _trim_words(s, 10)
    if not s:
        return None

    s_norm = _casefold_ascii(s)

    if any(_casefold_ascii(term) in s_norm for term in DETAILS_BANNED_TOKENS):
        return None

    if _looks_like_heading(s) or _looks_like_process_step(s) or _looks_like_feature_phrase(s):
        return None

    if _looks_like_chunk_dump(s):
        return None

    if _has_multi_clause_shape(s):
        return None

    if _looks_like_label_stack(s):
        return None

    names_in_details = _extract_names_from_text(s)
    if clean_name:
        other_names = [n for n in names_in_details if _casefold_ascii(n) != _casefold_ascii(clean_name)]
        if other_names:
            return None
    elif len(names_in_details) > 1:
        return None

    if re.search(r"(?i)\b(and|ve)\b", s) and len(names_in_details) > 1:
        return None

    banned_context = {
        "fundraising",
        "go to market",
        "market size",
        "competition",
        "roadmap",
        "business model",
        "pricing",
        "revenue",
        "komisyon",
        "abonelik",
    }
    if _contains_any_term(s, banned_context):
        return None

    return s

def _looks_like_founder_role(role: Optional[str]) -> bool:
    r = _canonicalize_role(role)
    return r in {"Founder", "Co-Founder"}

def _looks_like_exec_or_core_role(role: Optional[str]) -> bool:
    r = _canonicalize_role(role)
    return r in {"CEO", "CTO", "CFO", "COO", "CMO", "Product", "Growth", "Backend Developer", "Full-Stack Developer", "Frontend Developer", "Strategy"}

def _promote_founders_from_team_members(
    founders: List[Dict[str, Any]],
    team_members: List[Dict[str, Any]],
    team_summary: Optional[str] = None,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    founder_map: Dict[str, Dict[str, Any]] = {
        _casefold_ascii(item.get("name")): item
        for item in founders
        if item.get("name")
    }

    promoted_keys: Set[str] = set()
    summary_cf = _casefold_ascii(team_summary)

    for idx, member in enumerate(team_members):
        name = _clean_multiline_string(member.get("name"))
        if not _is_valid_person_name(name):
            continue

        role = _canonicalize_role(member.get("role"))
        details = _sanitize_person_details(name, member.get("details"))
        key = _casefold_ascii(name)

        should_promote = False

        if _looks_like_founder_role(role):
            should_promote = True
        elif idx == 0 and role == "CEO":
            should_promote = True
        elif summary_cf and any(term in summary_cf for term in {"kurucu", "founder", "co-founder", "cofounder"}):
            if idx == 0 and role == "CEO":
                should_promote = True

        if not should_promote:
            continue

        promoted_keys.add(key)
        if key not in founder_map:
            founder_map[key] = {
                "name": name,
                "role": role if role not in {"Founder", "Co-Founder"} else None,
                "details": details,
            }
        else:
            founder_map[key]["role"] = _merge_team_role(founder_map[key].get("role"), role)
            founder_map[key]["details"] = _sanitize_person_details(
                name,
                _merge_scalar("team.details", founder_map[key].get("details"), details),
            )

    cleaned_team_members: List[Dict[str, Any]] = []
    for member in team_members:
        name = _clean_multiline_string(member.get("name"))
        if not name:
            continue
        if _casefold_ascii(name) in promoted_keys:
            continue
        cleaned_team_members.append(member)

    founders_out = _dedupe_dict_list(list(founder_map.values()))
    return founders_out, cleaned_team_members


def _normalize_named_entity_list(value: Any) -> List[Dict[str, Any]]:
    items = _coerce_list_of_dicts(value)
    out: List[Dict[str, Any]] = []

    for item in items:
        raw_name = _clean_multiline_string(item.get("name"))
        role = _canonicalize_role(item.get("role"))

        if raw_name and not _is_valid_person_name(raw_name):
            extracted_names = _extract_names_from_text(raw_name)
            raw_name = extracted_names[0] if extracted_names else None

        details = _sanitize_person_details(raw_name, item.get("details"))

        normalized_item = {
            "name": raw_name,
            "role": role,
            "details": details,
        }

        if not normalized_item["name"]:
            continue

        out.append(normalized_item)

    return _dedupe_dict_list(out)


def _clean_phase_field(field_name: str, value: Any) -> Optional[str]:
    s = _clean_multiline_string(value)
    if not s:
        return None
    if _looks_like_chunk_dump(s):
        return None

    limits = {
        "phase": 8,
        "target_segment": 14,
        "strategy": 20,
        "milestone": 20,
        "description": 24,
    }
    max_words = limits.get(field_name, 16)
    words = s.split()
    if len(words) > max_words:
        s = _trim_words(s, max_words)
    if not s:
        return None

    if field_name == "phase":
        if len(s.split()) > 8:
            return None
        if any(x in _casefold_ascii(s) for x in {
            "problem", "solution", "market size", "iş modeli", "karar akışı"
        }):
            return None

    if len(re.split(r"[;|•]", s)) > 2:
        return None

    return s


def _normalize_phase_list(value: Any) -> List[Dict[str, Any]]:
    items = _coerce_list_of_dicts(value)
    out: List[Dict[str, Any]] = []

    for item in items:
        normalized_item = {
            "phase": _clean_phase_field("phase", item.get("phase")),
            "target_segment": _clean_phase_field("target_segment", item.get("target_segment")),
            "strategy": _clean_phase_field("strategy", item.get("strategy")),
            "milestone": _clean_phase_field("milestone", item.get("milestone")),
            "description": _clean_phase_field("description", item.get("description")),
        }

        filled = [v for v in normalized_item.values() if v]
        if not filled:
            continue

        total_words = sum(len(v.split()) for v in filled)
        if total_words > 32:
            continue

        phase_label = normalized_item.get("phase")
        if phase_label:
            phase_norm = _casefold_ascii(phase_label)
            if _has_multi_clause_shape(phase_label):
                continue
            if _looks_like_label_stack(phase_label):
                continue
            if " - " in phase_label or " — " in phase_label or ":" in phase_label:
                # phase field must be a short label, not an entire line.
                continue
            if len(phase_label.split()) > 6:
                continue
            if any(token in phase_norm for token in {
                "problem", "solution", "market size", "business model", "go to market",
                "competition", "financials", "fundraising", "traction", "team",
                "what changes", "core value proposition", "support depth explainability"
            }):
                continue

        # Avoid objects that are effectively long pasted lines with a tiny phase prefix.
        long_fields = [
            v for k, v in normalized_item.items()
            if k != "phase" and v and len(v.split()) > 16
        ]
        if long_fields:
            continue

        # Require at least a real phase label or two short corroborating fields.
        if not phase_label:
            short_fields = [v for v in filled if len(v.split()) <= 8]
            if len(short_fields) < 2:
                continue

        out.append(normalized_item)

    return _dedupe_dict_list(out)

def _extract_names_from_text(text: Optional[str]) -> List[str]:
    text = _clean_multiline_string(text)
    if not text:
        return []

    found = PERSON_NAME_RE.findall(text)
    out: List[str] = []
    seen: Set[str] = set()

    suffix_patterns = [
        r"(?i)\s+(İçerik Üretimi|Icerik Uretimi|Sosyal Medya|Content Production|Social Media)$",
        r"(?i)\s+(Finance|Financial|Marketing|Product Manager|Head of Product|Growth Manager|Head of Growth|Legal|Operations Manager|Operations|Business Development|Sales Manager|Account Manager|Software Engineer|Data Scientist|ML Engineer|DevOps Engineer|Customer Success|Customer Support|Strategy)$",
        r"(?i)\s+(CEO|CTO|CFO|COO|CMO|CPO|Founder|Co-Founder|Kurucu|Kurucu Ortak)$",
    ]

    for raw_name in found:
        cleaned = _clean_multiline_string(raw_name)
        if not cleaned:
            continue

        candidate = cleaned

        if not _is_valid_person_name(candidate):
            shortened = candidate
            for pattern in suffix_patterns:
                shortened = re.sub(pattern, "", shortened).strip()

            if shortened != candidate and _is_valid_person_name(shortened):
                candidate = shortened
            else:
                parts = candidate.split()
                fallback_candidates: List[str] = []
                if len(parts) >= 2:
                    fallback_candidates.append(" ".join(parts[:2]))
                if len(parts) >= 3:
                    fallback_candidates.append(" ".join(parts[:3]))

                repaired = None
                for fc in fallback_candidates:
                    if _is_valid_person_name(fc):
                        repaired = fc
                        break

                if repaired:
                    candidate = repaired
                else:
                    continue

        key = _casefold_ascii(candidate)
        if key in seen:
            continue

        seen.add(key)
        out.append(candidate)

    return out


def _split_source_lines(source_text: Optional[str]) -> List[str]:
    text = source_text or ""
    if not text:
        return []

    raw_lines = re.split(r"[\n\r]+", text)
    out: List[str] = []

    for raw in raw_lines:
        line = _clean_multiline_string(raw)
        if not line:
            continue
        if len(line.split()) < 2:
            continue
        if _looks_like_chunk_dump(line):
            continue
        out.append(line)

    return out


def _extract_role_from_line(line: Optional[str]) -> Optional[str]:
    s = _clean_multiline_string(line)
    if not s:
        return None

    role = _canonicalize_role(s)
    if role:
        return role

    s_norm = _casefold_ascii(s)

    role_patterns = [
        (r"\bchief executive officer\b|\bceo\b", "CEO"),
        (r"\bchief technology officer\b|\bcto\b", "CTO"),
        (r"\bchief financial officer\b|\bcfo\b", "CFO"),
        (r"\bchief operating officer\b|\bcoo\b", "COO"),
        (r"\bchief marketing officer\b|\bcmo\b", "CMO"),
        (r"\bchief product officer\b|\bcpo\b", "CPO"),

        (r"\bco[- ]founder\b|\bkurucu ortak\b", "Co-Founder"),
        (r"\bfounder\b|\bkurucu\b", "Founder"),

        (r"\bhead of product\b|\bproduct lead\b", "Head of Product"),
        (r"\bproduct manager\b|\bpm\b", "Product Manager"),

        (r"\bsoftware engineer\b|\bdeveloper\b|\bengineer\b", "Software Engineer"),
        (r"\bdata scientist\b", "Data Scientist"),
        (r"\bml engineer\b|\bmachine learning engineer\b", "ML Engineer"),
        (r"\bdevops\b|\bdevops engineer\b", "DevOps Engineer"),

        (r"\bhead of growth\b|\bgrowth lead\b", "Head of Growth"),
        (r"\bgrowth manager\b", "Growth Manager"),
        (r"\bmarketing manager\b", "Marketing Manager"),
        (r"\bperformance marketing\b", "Performance Marketing"),
        (r"\bbrand manager\b", "Brand Manager"),
        (r"\bmarketing\b|\bpazarlama\b|\bbrand\b|\bmarka\b", "Marketing"),

        (r"\bbusiness development\b", "Business Development"),
        (r"\bsales manager\b", "Sales Manager"),
        (r"\baccount manager\b", "Account Manager"),

        (r"\boperations manager\b", "Operations Manager"),
        (r"\boperations\b", "Operations"),
        (r"\bsupply chain\b", "Supply Chain"),
        (r"\blogistics\b", "Logistics"),

        (r"\bfinance\b|\bfinancial\b|\bfinans\b", "Finance"),
        (r"\blegal\b", "Legal"),

        (r"\bcustomer success\b", "Customer Success"),
        (r"\bcustomer support\b|\bsupport\b", "Customer Support"),

        (r"\badvisor\b|\bdanışman\b|\bdanisman\b", "Advisor"),
    ]

    for pattern, mapped in role_patterns:
        if re.search(pattern, s_norm, flags=re.IGNORECASE):
            return mapped

    return None


def _extract_person_role_pairs_from_line(line: Optional[str]) -> List[Dict[str, Any]]:
    s = _clean_multiline_string(line)
    if not s:
        return []

    out: List[Dict[str, Any]] = []
    names = _extract_names_from_text(s)
    if not names:
        return []

    role = _extract_role_from_line(s)

    for name in names:
        if not _is_valid_person_name(name):
            continue

        details = s
        details = re.sub(re.escape(name), "", details, flags=re.IGNORECASE).strip(" ,;:-|/")
        details = _sanitize_person_details(name, details)

        out.append({
            "name": name,
            "role": role,
            "details": details,
        })

    return _dedupe_dict_list(out)


def _looks_like_founder_role(role: Optional[str]) -> bool:
    r = _canonicalize_role(role)
    return r in {"Founder", "Co-Founder"}

def _looks_like_exec_or_core_role(role: Optional[str]) -> bool:
    if not role:
        return False
    r = _canonicalize_role(role)
    return r in {"CEO", "CTO", "CFO", "COO", "CMO", "CPO"}


def _looks_like_core_team_role(role: Optional[str]) -> bool:
    if not role:
        return False
    r = _canonicalize_role(role)
    return r in {
        "CEO", "CTO", "CFO", "COO", "CMO", "CPO",
        "Head of Product", "Product Manager",
        "Head of Growth", "Growth Manager",
        "Software Engineer", "ML Engineer", "Data Scientist", "DevOps Engineer",
        "Business Development", "Operations Manager",
        "Marketing Manager", "Finance", "Legal"
    }

def _promote_founders_from_team_members(
    founders: List[Dict[str, Any]],
    team_members: List[Dict[str, Any]],
    team_summary: Optional[str] = None,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    founder_map: Dict[str, Dict[str, Any]] = {
        _casefold_ascii(item.get("name")): item
        for item in founders
        if item.get("name")
    }

    promoted_keys: Set[str] = set()
    summary_cf = _casefold_ascii(team_summary)

    for idx, member in enumerate(team_members):
        name = _clean_multiline_string(member.get("name"))
        if not _is_valid_person_name(name):
            continue

        role = _canonicalize_role(member.get("role"))
        details = _sanitize_person_details(name, member.get("details"))
        key = _casefold_ascii(name)

        should_promote = False

        if _looks_like_founder_role(role):
            should_promote = True
        elif idx == 0 and role == "CEO":
            should_promote = True
        elif summary_cf and any(term in summary_cf for term in {"kurucu", "founder", "co-founder", "cofounder", "kurucu ortak"}):
            if idx == 0 and role == "CEO":
                should_promote = True

        if not should_promote:
            continue

        promoted_keys.add(key)
        if key not in founder_map:
            founder_map[key] = {
                "name": name,
                "role": role if role not in {"Founder", "Co-Founder"} else None,
                "details": details,
            }
        else:
            founder_map[key]["role"] = _merge_team_role(founder_map[key].get("role"), role)
            founder_map[key]["details"] = _sanitize_person_details(
                name,
                _merge_scalar("team.details", founder_map[key].get("details"), details),
            )

    cleaned_team_members: List[Dict[str, Any]] = []
    for member in team_members:
        name = _clean_multiline_string(member.get("name"))
        if not name:
            continue
        if _casefold_ascii(name) in promoted_keys:
            continue
        cleaned_team_members.append(member)

    founders_out = _dedupe_dict_list(list(founder_map.values()))
    return founders_out, cleaned_team_members


def _fallback_extract_team_from_source_text(source_text: Optional[str]) -> Dict[str, Any]:
    lines = _split_source_lines(source_text)

    founders: List[Dict[str, Any]] = []
    team_members: List[Dict[str, Any]] = []
    advisors: List[Dict[str, Any]] = []
    key_roles: List[str] = []
    summary_parts: List[str] = []

    role_terms = {
        "team", "ekip", "founder", "co-founder", "cofounder", "kurucu",
        "advisor", "danışman", "ceo", "cto", "cfo", "coo", "cmo", "cpo",
        "product manager", "head of product", "software engineer", "data scientist",
        "ml engineer", "devops", "head of growth", "growth manager",
        "marketing manager", "performance marketing", "brand manager",
        "business development", "sales manager", "account manager",
        "operations manager", "operations", "supply chain", "logistics",
        "finance", "finans", "legal", "customer success", "customer support",
    }

    for line in lines:
        line_cf = _casefold_ascii(line)

        if not any(term in line_cf for term in role_terms):
            continue

        pairs = _extract_person_role_pairs_from_line(line)
        if not pairs:
            continue

        if len(summary_parts) < 3:
            summary_parts.append(line)

        for pair in pairs:
            role = _canonicalize_role(pair.get("role"))
            if role and role not in key_roles and role not in {"Founder", "Co-Founder"}:
                key_roles.append(role)

            if role == "Advisor":
                advisors.append(pair)
            elif role in {"Founder", "Co-Founder"}:
                founders.append(pair)
            else:
                team_members.append(pair)

    founders = _dedupe_dict_list(founders)
    team_members = _dedupe_dict_list(team_members)
    advisors = _dedupe_dict_list(advisors)

    founders, team_members = _promote_founders_from_team_members(
        founders,
        team_members,
        " ".join(summary_parts) if summary_parts else None,
    )

    team_summary = None
    if summary_parts:
        team_summary = _clean_scalar_by_field(
            "team.team_summary",
            " ".join(summary_parts[:2])
        )

    return {
        "founders": founders,
        "team_members": team_members,
        "advisors": advisors,
        "key_roles": key_roles[:8],
        "team_summary": team_summary,
    }



def _merge_team_role(left: Any, right: Any) -> Optional[str]:
    l = _canonicalize_role(left)
    r = _canonicalize_role(right)
    if not l:
        return r
    if not r:
        return l
    if l == r:
        return l

    specific_priority = {
        "CEO": 10,
        "CTO": 10,
        "CFO": 9,
        "COO": 9,
        "CMO": 9,
        "CPO": 9,

        "Head of Product": 8,
        "Product Manager": 7,

        "Head of Growth": 8,
        "Growth Manager": 7,
        "Marketing Manager": 7,
        "Performance Marketing": 7,
        "Brand Manager": 7,
        "Marketing": 6,

        "Software Engineer": 7,
        "Data Scientist": 7,
        "ML Engineer": 7,
        "DevOps Engineer": 7,

        "Business Development": 7,
        "Sales Manager": 7,
        "Account Manager": 6,

        "Operations Manager": 7,
        "Operations": 6,
        "Supply Chain": 6,
        "Logistics": 6,

        "Finance": 6,
        "Legal": 6,
        "Customer Success": 6,
        "Customer Support": 5,

        "Advisor": 5,
        "Founder": 2,
        "Co-Founder": 3,
        "Content Production": 4,
    }
    return l if specific_priority.get(l, 1) >= specific_priority.get(r, 1) else r


def _merge_named_entity_lists(old_value: Any, new_value: Any) -> List[Dict[str, Any]]:
    combined = _merge_list_of_dicts(old_value, new_value)
    by_name: Dict[str, Dict[str, Any]] = {}

    for item in combined:
        name = _clean_multiline_string(item.get("name"))
        if not _is_valid_person_name(name):
            extracted_names = _extract_names_from_text(name)
            name = extracted_names[0] if extracted_names else None
        if not _is_valid_person_name(name):
            continue

        role = _canonicalize_role(item.get("role"))
        details = _sanitize_person_details(name, item.get("details"))

        key = _casefold_ascii(name)
        if key not in by_name:
            by_name[key] = {"name": name, "role": role, "details": details}
            continue

        existing = by_name[key]
        existing["role"] = _merge_team_role(existing.get("role"), role)
        merged_details = _merge_scalar("team.details", existing.get("details"), details)
        existing["details"] = _sanitize_person_details(name, merged_details)

    return _dedupe_dict_list(list(by_name.values()))


def _fallback_extract_tam_sam_som(source_text: Optional[str]) -> Dict[str, Optional[str]]:
    text = _clean_multiline_string(source_text)
    if not text:
        return {"tam": None, "sam": None, "som": None}

    tam = None
    sam = None
    som = None

    m = TAM_RE.search(text)
    if m:
        tam = _clean_scalar_by_field("market.tam", m.group(1))
    m = SAM_RE.search(text)
    if m:
        sam = _clean_scalar_by_field("market.sam", m.group(1))
    m = SOM_RE.search(text)
    if m:
        som = _clean_scalar_by_field("market.som", m.group(1))

    if not (tam and sam and som):
        pairs = re.findall(
            r"(?i)\b(TAM|SAM|SOM)\b[^$€₺0-9]{0,30}((?:[$€₺]|usd|eur|tl|try)?\s*\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?\s*(?:m|mn|b|bn|million|billion|milyon|milyar)\+?(?:\s*(?:usd|eur|tl|try|arr))?)",
            text,
        )
        for label, val in pairs:
            label_norm = _casefold_ascii(label)
            clean_val = _clean_multiline_string(val)
            if label_norm == "tam" and not tam:
                tam = _clean_scalar_by_field("market.tam", clean_val)
            elif label_norm == "sam" and not sam:
                sam = _clean_scalar_by_field("market.sam", clean_val)
            elif label_norm == "som" and not som:
                som = _clean_scalar_by_field("market.som", clean_val)

    return {"tam": tam, "sam": sam, "som": som}

def _extract_numeric_metric_after_label(source_text: Optional[str], label_re: re.Pattern[str]) -> Optional[str]:
    text = source_text or ""
    if not text:
        return None

    lines = re.split(r"[\n\r]+", text)

    for i, raw in enumerate(lines):
        line = _clean_multiline_string(raw)
        if not line:
            continue

        if label_re.search(line):
            # aynı satırda sayı varsa
            money_match = MONEY_RE.search(line)
            if money_match:
                return _clean_multiline_string(money_match.group(0))

            pct_match = PERCENT_RE.search(line)
            if pct_match:
                return _clean_multiline_string(pct_match.group(0))

            # sonraki kısa satır düz sayı olabilir
            if i + 1 < len(lines):
                next_line = _clean_multiline_string(lines[i + 1])
                if next_line:
                    if MONEY_RE.search(next_line):
                        m = MONEY_RE.search(next_line)
                        if m:
                            return _clean_multiline_string(m.group(0))

                    digits_only = re.sub(r"[^\d]", "", next_line)
                    if digits_only and len(next_line.split()) <= 4:
                        return next_line

    return None


def _fallback_extract_financial_metrics(source_text: Optional[str]) -> Dict[str, Optional[str]]:
    text = source_text or ""
    if not text:
        return {
            "arr": None,
            "mrr": None,
            "burn": None,
            "runway": None,
            "unit_economics_summary": None,
            "revenue_summary": None,
        }

    arr = _extract_numeric_metric_after_label(text, ARR_LABEL_RE)
    mrr = _extract_numeric_metric_after_label(text, MRR_LABEL_RE)
    burn = _extract_numeric_metric_after_label(text, BURN_LABEL_RE)
    runway = _extract_numeric_metric_after_label(text, RUNWAY_LABEL_RE)

    unit_economics_summary = None
    revenue_summary = None

    lines = re.split(r"[\n\r]+", text)

    for i, raw in enumerate(lines):
        line = _clean_multiline_string(raw)
        if not line:
            continue

        if unit_economics_summary is None and UNIT_ECON_LABEL_RE.search(line):
            buffer_lines: List[str] = []
            for j in range(i + 1, min(i + 6, len(lines))):
                candidate = _clean_multiline_string(lines[j])
                if not candidate:
                    continue
                if _looks_like_heading(candidate):
                    break
                buffer_lines.append(candidate)
            if buffer_lines:
                unit_economics_summary = _clean_scalar_by_field(
                    "financials.unit_economics_summary",
                    " ".join(buffer_lines)
                )

        if revenue_summary is None and REVENUE_DETAIL_LABEL_RE.search(line):
            buffer_lines = []
            for j in range(i + 1, min(i + 5, len(lines))):
                candidate = _clean_multiline_string(lines[j])
                if not candidate:
                    continue
                if _looks_like_heading(candidate):
                    break
                buffer_lines.append(candidate)
            if buffer_lines:
                revenue_summary = _clean_scalar_by_field(
                    "financials.revenue_summary",
                    " ".join(buffer_lines)
                )

    return {
        "arr": _clean_scalar_by_field("financials.arr", arr),
        "mrr": _clean_scalar_by_field("financials.mrr", mrr),
        "burn": _clean_scalar_by_field("financials.burn", burn),
        "runway": _clean_scalar_by_field("financials.runway", runway),
        "unit_economics_summary": unit_economics_summary,
        "revenue_summary": revenue_summary,
    }

def _phase_line_is_gtm(line: Optional[str]) -> bool:
    s = _clean_multiline_string(line)
    if not s:
        return False

    s_norm = _casefold_ascii(s)

    gtm_terms = {
        "go to market",
        "gtm",
        "market entry",
        "pazara giris",
        "pazara giriş",
        "distribution",
        "dagitim",
        "dağıtım",
        "channel",
        "kanal",
        "sales",
        "satis",
        "satış",
        "acquisition",
        "edinim",
        "customer acquisition",
        "partner",
        "partnership",
        "ortaklik",
        "ortaklık",
        "launch",
        "rollout",
    }

    strategy_terms = {
        "roadmap",
        "yol haritasi",
        "yol haritası",
        "milestone",
        "technology",
        "product",
        "urun",
        "ürün",
        "feature",
        "ozellik",
        "özellik",
        "team",
        "ekip",
        "fundraising",
        "yatirim",
        "yatırım",
    }

    gtm_hits = sum(1 for term in gtm_terms if term in s_norm)
    strategy_hits = sum(1 for term in strategy_terms if term in s_norm)

    return gtm_hits > strategy_hits

def _fallback_extract_phase_lines(source_text: Optional[str]) -> Dict[str, List[Dict[str, Any]]]:
    text = source_text or ""
    if not text:
        return {"strategy": [], "gtm": []}

    lines = re.split(r"[\n\r]+", text)
    strategy_out: List[Dict[str, Any]] = []
    gtm_out: List[Dict[str, Any]] = []
    seen: Set[str] = set()

    for raw in lines:
        line = _clean_multiline_string(raw)
        if not line:
            continue
        if _looks_like_chunk_dump(line):
            continue

        m = PHASE_LINE_RE.search(line)
        if m:
            num = m.group(1)
            title = _clean_multiline_string(m.group(2))
            if not title:
                continue

            short_title = " ".join(title.split()[:6]).strip(" ,:-")
            if not short_title:
                continue
            if _looks_like_heading(short_title) or _looks_like_feature_phrase(short_title):
                continue

            phase_label = _clean_phase_field("phase", f"Aşama {num}")
            if not phase_label:
                continue

            key = _casefold_ascii(f"{phase_label} {short_title}")
            if key in seen:
                continue
            seen.add(key)

            entry = {
                "phase": phase_label,
                "target_segment": None,
                "strategy": None,
                "milestone": _clean_phase_field("milestone", short_title),
                "description": None,
            }

            if _phase_line_is_gtm(line):
                gtm_out.append(entry)
            else:
                strategy_out.append(entry)
            continue

        # NEW: time-based roadmap lines
        m2 = TIME_BASED_PHASE_RE.search(line)
        if m2:
            phase_label = _clean_phase_field("phase", m2.group(0))
            if not phase_label:
                continue

            milestone = re.sub(TIME_BASED_PHASE_RE, "", line, flags=re.IGNORECASE).strip(" -–—:;,")
            milestone = _clean_phase_field("milestone", milestone[:120]) if milestone else None

            key = _casefold_ascii(f"{phase_label} {milestone or ''}")
            if key in seen:
                continue
            seen.add(key)

            entry = {
                "phase": phase_label,
                "target_segment": None,
                "strategy": None,
                "milestone": milestone,
                "description": None,
            }

            strategy_out.append(entry)

        if len(strategy_out) >= 5 and len(gtm_out) >= 4:
            break

    return {"strategy": strategy_out[:5], "gtm": gtm_out[:4]}


def _fallback_extract_competitors(source_text: Optional[str]) -> List[str]:
    text = _clean_multiline_string(source_text)
    if not text:
        return []

    found: List[str] = []
    seen: Set[str] = set()
    canonical = {
        "crunchbase": "Crunchbase",
        "pitchbook": "PitchBook",
        "angellist": "AngelList",
    }

    for hint in COMPETITOR_HINTS:
        if hint in _casefold_ascii(text):
            val = canonical[hint]
            if hint not in seen:
                seen.add(hint)
                found.append(val)

    return found


def _normalize_extracted_dict(src: Dict[str, Any], *, source_text: Optional[str] = None) -> Dict[str, Any]:
    src = src if isinstance(src, dict) else {}
    normalized = _empty_extracted_template()

    identity = src.get("identity") if isinstance(src.get("identity"), dict) else {}
    normalized["identity"] = {
        "startup_name": _clean_scalar_by_field("identity.startup_name", identity.get("startup_name")),
        "one_liner": _clean_scalar_by_field("identity.one_liner", identity.get("one_liner")),
        "summary": _clean_scalar_by_field("identity.summary", identity.get("summary")),
        "sector": _clean_scalar_by_field("identity.sector", identity.get("sector")),
        "subsector": _clean_scalar_by_field("identity.subsector", identity.get("subsector")),
        "category_tags": _coerce_list_of_strings(identity.get("category_tags"), max_items=8),
        "stage": _clean_scalar_by_field("identity.stage", identity.get("stage")),
        "hq_location": _clean_scalar_by_field("identity.hq_location", identity.get("hq_location")),
        "website": _clean_scalar_by_field("identity.website", identity.get("website")),
        "geography_focus": _coerce_list_of_strings(identity.get("geography_focus"), max_items=8),
    }

    problem_solution = src.get("problem_solution") if isinstance(src.get("problem_solution"), dict) else {}
    normalized["problem_solution"] = {
        "problem": _clean_scalar_by_field("problem_solution.problem", problem_solution.get("problem")),
        "solution": _clean_scalar_by_field("problem_solution.solution", problem_solution.get("solution")),
        "why_now": _clean_scalar_by_field("problem_solution.why_now", problem_solution.get("why_now")),
        "pain_points": _coerce_list_of_strings(problem_solution.get("pain_points"), max_items=10),
        "urgency_signals": _coerce_list_of_strings(problem_solution.get("urgency_signals"), max_items=8),
    }

    product = src.get("product") if isinstance(src.get("product"), dict) else {}
    decision_flow = product.get("decision_flow") if isinstance(product.get("decision_flow"), dict) else {}
    technology_architecture = product.get("technology_architecture") if isinstance(product.get("technology_architecture"), dict) else {}
    normalized["product"] = {
        "product": _clean_scalar_by_field("product.product", product.get("product")),
        "product_value": _clean_scalar_by_field("product.product_value", product.get("product_value")),
        "core_features": _coerce_list_of_strings(product.get("core_features"), item_filter=_is_valid_feature, max_items=10),
        "decision_flow": {
            "inputs": _coerce_list_of_strings(decision_flow.get("inputs"), max_items=12),
            "processing_layers": _coerce_list_of_strings(decision_flow.get("processing_layers"), max_items=10),
            "outputs": _coerce_list_of_strings(decision_flow.get("outputs"), max_items=8),
            "learning_loop": _clean_scalar_by_field("product.decision_flow.learning_loop", decision_flow.get("learning_loop")),
        },
        "technology_architecture": {
            "core_components": _coerce_list_of_strings(technology_architecture.get("core_components"), item_filter=_is_valid_feature, max_items=10),
            "ai_type": _clean_scalar_by_field("product.technology_architecture.ai_type", technology_architecture.get("ai_type")),
            "data_pipeline": _clean_scalar_by_field("product.technology_architecture.data_pipeline", technology_architecture.get("data_pipeline")),
            "real_time_capability": _clean_scalar_by_field("product.technology_architecture.real_time_capability", technology_architecture.get("real_time_capability")),
            "learning_mechanism": _clean_scalar_by_field("product.technology_architecture.learning_mechanism", technology_architecture.get("learning_mechanism")),
            "explainability": _clean_scalar_by_field("product.technology_architecture.explainability", technology_architecture.get("explainability")),
        },
    }

    market = src.get("market") if isinstance(src.get("market"), dict) else {}
    normalized["market"] = {
        "market_description": _clean_scalar_by_field("market.market_description", market.get("market_description")),
        "target_customer": _clean_scalar_by_field("market.target_customer", market.get("target_customer")),
        "customer_segment": _clean_scalar_by_field("market.customer_segment", market.get("customer_segment")),
        "tam": _clean_scalar_by_field("market.tam", market.get("tam")),
        "sam": _clean_scalar_by_field("market.sam", market.get("sam")),
        "som": _clean_scalar_by_field("market.som", market.get("som")),
        "market_size_summary": _clean_scalar_by_field("market.market_size_summary", market.get("market_size_summary")),
        "market_drivers": _coerce_list_of_strings(market.get("market_drivers"), item_filter=_is_valid_market_driver, max_items=8),
        "timing_reason": _clean_scalar_by_field("market.timing_reason", market.get("timing_reason")),
    }

    business_model = src.get("business_model") if isinstance(src.get("business_model"), dict) else {}
    normalized["business_model"] = {
        "business_model_summary": _clean_scalar_by_field("business_model.business_model_summary", business_model.get("business_model_summary")),
        "revenue_streams": _coerce_list_of_strings(business_model.get("revenue_streams"), max_items=10),
        "pricing_model": _clean_scalar_by_field("business_model.pricing_model", business_model.get("pricing_model")),
        "subscription_component": _clean_scalar_by_field("business_model.subscription_component", business_model.get("subscription_component")),
        "commission_component": _clean_scalar_by_field("business_model.commission_component", business_model.get("commission_component")),
        "enterprise_component": _clean_scalar_by_field("business_model.enterprise_component", business_model.get("enterprise_component")),
        "licensing_component": _clean_scalar_by_field("business_model.licensing_component", business_model.get("licensing_component")),
    }

    go_to_market = src.get("go_to_market") if isinstance(src.get("go_to_market"), dict) else {}
    normalized["go_to_market"] = {
        "strategy_summary": _clean_scalar_by_field("go_to_market.strategy_summary", go_to_market.get("strategy_summary")),
        "phases": _normalize_phase_list(go_to_market.get("phases")),
        "channels": _coerce_list_of_strings(go_to_market.get("channels"), max_items=10),
        "distribution_model": _clean_scalar_by_field("go_to_market.distribution_model", go_to_market.get("distribution_model")),
        "sales_motion": _clean_scalar_by_field("go_to_market.sales_motion", go_to_market.get("sales_motion")),
        "partnerships": _coerce_list_of_strings(go_to_market.get("partnerships"), max_items=10),
    }

    traction = src.get("traction") if isinstance(src.get("traction"), dict) else {}
    normalized["traction"] = {
        "traction_summary": _clean_scalar_by_field("traction.traction_summary", traction.get("traction_summary")),
        "users_or_customers": _clean_scalar_by_field("traction.users_or_customers", traction.get("users_or_customers")),
        "growth_rate": _clean_scalar_by_field("traction.growth_rate", traction.get("growth_rate")),
        "pilots": _clean_scalar_by_field("traction.pilots", traction.get("pilots")),
        "partnerships": _clean_scalar_by_field("traction.partnerships", traction.get("partnerships")),
        "milestones": _coerce_list_of_strings(traction.get("milestones"), max_items=10),
        "validation_signals": _coerce_list_of_strings(traction.get("validation_signals"), max_items=10),
        "named_customers_or_logos": _coerce_list_of_strings(traction.get("named_customers_or_logos"), max_items=10),
    }

    financials = src.get("financials") if isinstance(src.get("financials"), dict) else {}

    supporting_points_src = src.get("supporting_points") if isinstance(src.get("supporting_points"), dict) else {}

    financials_existing_fallback = _fallback_extract_financial_metrics_from_existing_sections(
        financials=financials,
        business_model=business_model,
        traction=traction,
        fundraising=src.get("fundraising") if isinstance(src.get("fundraising"), dict) else {},
        supporting_points=supporting_points_src,
    )

    fallback_financials = _fallback_extract_financial_metrics_from_text(source_text) if source_text else {}

    def _pick(*vals):
        for v in vals:
            if v:
                return v
        return None

    normalized["financials"] = {
        "revenue_summary": _clean_scalar_by_field(
            "financials.revenue_summary",
            _pick(
                financials.get("revenue_summary"),
                financials_existing_fallback.get("revenue_summary"),
                fallback_financials.get("revenue_summary"),
            ),
        ),
        "arr": _clean_scalar_by_field(
            "financials.arr",
            _pick(
                financials.get("arr"),
                financials_existing_fallback.get("arr"),
                fallback_financials.get("arr"),
            ),
        ),
        "mrr": _clean_scalar_by_field(
            "financials.mrr",
            _pick(
                financials.get("mrr"),
                financials_existing_fallback.get("mrr"),
                fallback_financials.get("mrr"),
            ),
        ),
        "gmv": _clean_scalar_by_field(
            "financials.gmv",
            financials.get("gmv"),
        ),
        "burn": _clean_scalar_by_field(
            "financials.burn",
            _pick(
                financials.get("burn"),
                financials_existing_fallback.get("burn"),
                fallback_financials.get("burn"),
            ),
        ),
        "runway": _clean_scalar_by_field(
            "financials.runway",
            _pick(
                financials.get("runway"),
                financials_existing_fallback.get("runway"),
                fallback_financials.get("runway"),
            ),
        ),
        "unit_economics_summary": _clean_scalar_by_field(
            "financials.unit_economics_summary",
            _pick(
                financials.get("unit_economics_summary"),
                financials_existing_fallback.get("unit_economics_summary"),
                fallback_financials.get("unit_economics_summary"),
            ),
        ),
    }

    fundraising = src.get("fundraising") if isinstance(src.get("fundraising"), dict) else {}

    normalized["fundraising"] = {
        "fundraising_status": _clean_scalar_by_field(
            "fundraising.fundraising_status",
            fundraising.get("fundraising_status"),
        ),
        "ask_amount": _clean_scalar_by_field(
            "fundraising.ask_amount",
            fundraising.get("ask_amount"),
        ),
        "currency": _clean_scalar_by_field(
            "fundraising.currency",
            fundraising.get("currency"),
        ),
        "round": _clean_scalar_by_field(
            "fundraising.round",
            fundraising.get("round"),
        ),
        "use_of_funds": _clean_scalar_by_field(
            "fundraising.use_of_funds",
            fundraising.get("use_of_funds"),
        ),
        "timing": _clean_scalar_by_field(
            "fundraising.timing",
            fundraising.get("timing"),
        ),
    }

    fundraising = src.get("fundraising") if isinstance(src.get("fundraising"), dict) else {}
    normalized["fundraising"] = {
        "fundraising_status": _clean_scalar_by_field("fundraising.fundraising_status", fundraising.get("fundraising_status")),
        "ask_amount": _clean_scalar_by_field("fundraising.ask_amount", fundraising.get("ask_amount")),
        "currency": _clean_scalar_by_field("fundraising.currency", fundraising.get("currency")),
        "round": _clean_scalar_by_field("fundraising.round", fundraising.get("round")),
        "use_of_funds": _clean_scalar_by_field("fundraising.use_of_funds", fundraising.get("use_of_funds")),
        "timing": _clean_scalar_by_field("fundraising.timing", fundraising.get("timing")),
    }

    competition = src.get("competition") if isinstance(src.get("competition"), dict) else {}
    normalized["competition"] = {
        "competition_summary": _clean_scalar_by_field("competition.competition_summary", competition.get("competition_summary")),
        "named_competitors": _coerce_list_of_strings(competition.get("named_competitors"), max_items=10),
        "alternatives": _coerce_list_of_strings(competition.get("alternatives"), max_items=10),
        "differentiators": _coerce_list_of_strings(competition.get("differentiators"), max_items=10),
        "moat_or_defensibility": _clean_scalar_by_field("competition.moat_or_defensibility", competition.get("moat_or_defensibility")),
        "why_wins": _clean_scalar_by_field("competition.why_wins", competition.get("why_wins")),
    }

    comp = normalized["competition"]

    if not comp.get("named_competitors") and source_text:
        comp["named_competitors"] = _fallback_extract_competitors(source_text)

    if not comp.get("why_wins") and comp.get("differentiators"):
        comp["why_wins"] = _clean_scalar_by_field(
            "competition.why_wins",
            " ".join(comp["differentiators"][:2])
        )

    if not comp.get("competition_summary"):
        if comp.get("named_competitors"):
            comp["competition_summary"] = _clean_scalar_by_field(
                "competition.competition_summary",
                "Rakipler: " + ", ".join(comp["named_competitors"][:3])
            )
        elif comp.get("differentiators"):
            comp["competition_summary"] = _clean_scalar_by_field(
                "competition.competition_summary",
                "Pazarda farklılaşma sinyalleri mevcut."
            )

    team = src.get("team") if isinstance(src.get("team"), dict) else {}
    normalized["team"] = {
        "team_summary": _clean_scalar_by_field("team.team_summary", team.get("team_summary")),
        "founders": _normalize_named_entity_list(team.get("founders")),
        "team_members": _normalize_named_entity_list(team.get("team_members")),
        "advisors": _normalize_named_entity_list(team.get("advisors")),
        "key_roles": _coerce_list_of_strings(
            team.get("key_roles"),
            item_filter=_is_valid_key_role_item,
            item_mapper=_canonicalize_role,
            max_items=8,
        ),
        "hiring_plan": _clean_scalar_by_field("team.hiring_plan", team.get("hiring_plan")),
        "team_strength_signals": _coerce_list_of_strings(team.get("team_strength_signals"), max_items=8),
        "team_gaps": _coerce_list_of_strings(team.get("team_gaps"), max_items=8),
    }

    team_block = normalized["team"]
    team_block["founders"], team_block["team_members"] = _promote_founders_from_team_members(
        team_block["founders"],
        team_block["team_members"],
        team_block.get("team_summary"),
    )

    if source_text and not (
        team_block["founders"]
        or team_block["team_members"]
        or team_block["advisors"]
        or team_block["key_roles"]
        or team_block["team_summary"]
    ):
        fallback_team = _fallback_extract_team_from_source_text(source_text)

        if fallback_team.get("founders"):
            team_block["founders"] = fallback_team["founders"]
        if fallback_team.get("team_members"):
            team_block["team_members"] = fallback_team["team_members"]
        if fallback_team.get("advisors"):
            team_block["advisors"] = fallback_team["advisors"]
        if fallback_team.get("key_roles"):
            team_block["key_roles"] = _merge_list_unique_strings(
                team_block["key_roles"],
                fallback_team["key_roles"],
                item_filter=_is_valid_key_role_item,
                item_mapper=_canonicalize_role,
                max_items=8,
            )
        if fallback_team.get("team_summary"):
            team_block["team_summary"] = fallback_team["team_summary"]

        team_block["founders"], team_block["team_members"] = _promote_founders_from_team_members(
            team_block["founders"],
            team_block["team_members"],
            team_block.get("team_summary"),
        )

    def _infer_founder_role_from_text(text: Any) -> Optional[str]:
        s = _clean_multiline_string(text)
        if not s:
            return None

        s_norm = _casefold_ascii(s)

        combined_patterns = [
            (r"\bco[- ]founder\b[\s/&,\-]*\bceo\b", "CEO"),
            (r"\bco[- ]founder\b[\s/&,\-]*\bcto\b", "CTO"),
            (r"\bco[- ]founder\b[\s/&,\-]*\bcfo\b", "CFO"),
            (r"\bco[- ]founder\b[\s/&,\-]*\bcoo\b", "COO"),
            (r"\bco[- ]founder\b[\s/&,\-]*\bcmo\b", "CMO"),
            (r"\bco[- ]founder\b[\s/&,\-]*\bcpo\b", "CPO"),

            (r"\bkurucu ortak\b[\s/&,\-]*\bceo\b", "CEO"),
            (r"\bkurucu ortak\b[\s/&,\-]*\bcto\b", "CTO"),
            (r"\bkurucu ortak\b[\s/&,\-]*\bcfo\b", "CFO"),
            (r"\bkurucu ortak\b[\s/&,\-]*\bcoo\b", "COO"),
            (r"\bkurucu ortak\b[\s/&,\-]*\bcmo\b", "CMO"),
            (r"\bkurucu ortak\b[\s/&,\-]*\bcpo\b", "CPO"),

            (r"\bfounder\b[\s/&,\-]*\bceo\b", "CEO"),
            (r"\bfounder\b[\s/&,\-]*\bcto\b", "CTO"),
            (r"\bfounder\b[\s/&,\-]*\bcfo\b", "CFO"),
            (r"\bfounder\b[\s/&,\-]*\bcoo\b", "COO"),
            (r"\bfounder\b[\s/&,\-]*\bcmo\b", "CMO"),
            (r"\bfounder\b[\s/&,\-]*\bcpo\b", "CPO"),

            (r"\bkurucu\b[\s/&,\-]*\bceo\b", "CEO"),
            (r"\bkurucu\b[\s/&,\-]*\bcto\b", "CTO"),
            (r"\bkurucu\b[\s/&,\-]*\bcfo\b", "CFO"),
            (r"\bkurucu\b[\s/&,\-]*\bcoo\b", "COO"),
            (r"\bkurucu\b[\s/&,\-]*\bcmo\b", "CMO"),
            (r"\bkurucu\b[\s/&,\-]*\bcpo\b", "CPO"),
        ]

        for pattern, mapped_role in combined_patterns:
            if re.search(pattern, s_norm, flags=re.IGNORECASE):
                return mapped_role

        simple_patterns = [
            (r"\bchief executive officer\b|\bceo\b", "CEO"),
            (r"\bchief technology officer\b|\bcto\b", "CTO"),
            (r"\bchief financial officer\b|\bcfo\b", "CFO"),
            (r"\bchief operating officer\b|\bcoo\b", "COO"),
            (r"\bchief marketing officer\b|\bcmo\b", "CMO"),
            (r"\bchief product officer\b|\bcpo\b", "CPO"),
        ]

        for pattern, mapped_role in simple_patterns:
            if re.search(pattern, s_norm, flags=re.IGNORECASE):
                return mapped_role

        return None

    for founder in normalized["team"]["founders"]:
        if not isinstance(founder, dict):
            continue

        if founder.get("role"):
            founder["role"] = _canonicalize_role(founder.get("role")) or founder.get("role")
            continue

        inferred_role = _infer_founder_role_from_text(founder.get("details"))
        if inferred_role:
            founder["role"] = inferred_role
        else:
            founder["role"] = None

    ROLE_KEYWORDS = {
        "ceo": "CEO",
        "cto": "CTO",
        "cfo": "CFO",
        "coo": "COO",
        "cmo": "CMO",
        "cpo": "CPO",

        "head of product": "Head of Product",
        "product manager": "Product Manager",
        "pm": "Product Manager",

        "head of growth": "Head of Growth",
        "growth manager": "Growth Manager",

        "marketing manager": "Marketing Manager",
        "performance marketing": "Performance Marketing",
        "brand manager": "Brand Manager",
        "marketing": "Marketing",
        "pazarlama": "Marketing",

        "business development": "Business Development",
        "sales manager": "Sales Manager",
        "account manager": "Account Manager",

        "operations manager": "Operations Manager",
        "operations": "Operations",
        "supply chain": "Supply Chain",
        "logistics": "Logistics",

        "software engineer": "Software Engineer",
        "backend developer": "Software Engineer",
        "frontend developer": "Software Engineer",
        "full-stack developer": "Software Engineer",
        "full stack developer": "Software Engineer",
        "developer": "Software Engineer",

        "data scientist": "Data Scientist",
        "ml engineer": "ML Engineer",
        "machine learning engineer": "ML Engineer",
        "devops engineer": "DevOps Engineer",
        "devops": "DevOps Engineer",

        "finance": "Finance",
        "financial": "Finance",
        "finans": "Finance",
        "legal": "Legal",

        "customer success": "Customer Success",
        "customer support": "Customer Support",
        "support": "Customer Support",

        "advisor": "Advisor",
        "danışman": "Advisor",
        "danisman": "Advisor",
    }

    def _infer_role(text: Any) -> Optional[str]:
        s = _clean_multiline_string(text)
        if not s:
            return None

        s_norm = _casefold_ascii(s)

        for k, v in sorted(ROLE_KEYWORDS.items(), key=lambda x: len(x[0]), reverse=True):
            if k in s_norm:
                return v

        return None

    all_people: List[Dict[str, Any]] = []
    all_people.extend(normalized["team"]["founders"])
    all_people.extend(normalized["team"]["team_members"])

    for person in all_people:
        if not isinstance(person, dict):
            continue

        if person.get("role"):
            person["role"] = _canonicalize_role(person.get("role")) or person.get("role")
            continue

        inferred = _infer_role(person.get("details"))
        if inferred:
            person["role"] = inferred
            continue

        inferred = _infer_role(normalized["team"].get("team_summary"))
        if inferred:
            person["role"] = inferred

    founder_roles = [
        founder.get("role")
        for founder in normalized["team"]["founders"]
        if isinstance(founder, dict) and founder.get("role")
    ]
    normalized["team"]["key_roles"] = _merge_list_unique_strings(
        normalized["team"]["key_roles"],
        founder_roles,
        item_filter=_is_valid_key_role_item,
        item_mapper=_canonicalize_role,
        max_items=8,
    )

    risks = src.get("risks") if isinstance(src.get("risks"), dict) else {}
    normalized["risks"] = {
        "explicit_risks": _coerce_list_of_strings(risks.get("explicit_risks"), item_filter=_is_valid_risk_item, max_items=8),
        "risk_signals": _coerce_list_of_strings(risks.get("risk_signals"), item_filter=_is_valid_risk_item, max_items=8),
        "dependencies": _coerce_list_of_strings(risks.get("dependencies"), max_items=8),
        "regulatory_or_legal": _coerce_list_of_strings(risks.get("regulatory_or_legal"), max_items=8),
        "execution_risks": _coerce_list_of_strings(risks.get("execution_risks"), item_filter=_is_valid_risk_item, max_items=8),
        "market_risks": _coerce_list_of_strings(risks.get("market_risks"), item_filter=_is_valid_risk_item, max_items=8),
    }

    strategy = src.get("strategy") if isinstance(src.get("strategy"), dict) else {}
    normalized["strategy"] = {
        "impact": _clean_scalar_by_field("strategy.impact", strategy.get("impact")),
        "why_now": _clean_scalar_by_field("strategy.why_now", strategy.get("why_now")),
        "product_value_proposition": _clean_scalar_by_field("strategy.product_value_proposition", strategy.get("product_value_proposition")),
        "roadmap_summary": _clean_scalar_by_field("strategy.roadmap_summary", strategy.get("roadmap_summary")),
        "roadmap_phases": _normalize_phase_list(strategy.get("roadmap_phases")),
        "strategic_priorities": _coerce_list_of_strings(strategy.get("strategic_priorities"), max_items=10),
    }

    supporting_points = src.get("supporting_points") if isinstance(src.get("supporting_points"), dict) else {}
    normalized["supporting_points"] = {
        "claims": _coerce_list_of_strings(supporting_points.get("claims"), item_filter=_is_valid_claim_item, max_items=10),
        "evidence_snippets": _coerce_list_of_strings(supporting_points.get("evidence_snippets"), max_items=10),
    }

    normalized["summary"] = _clean_scalar_by_field("summary", src.get("summary"))

    if source_text:
        tss = _fallback_extract_tam_sam_som(source_text)
        for key in ("tam", "sam", "som"):
            if not normalized["market"].get(key) and tss.get(key):
                normalized["market"][key] = tss[key]

        if not normalized["competition"]["named_competitors"]:
            normalized["competition"]["named_competitors"] = _fallback_extract_competitors(source_text)

        phase_buckets = _fallback_extract_phase_lines(source_text)
        if not normalized["strategy"]["roadmap_phases"] and phase_buckets.get("strategy"):
            normalized["strategy"]["roadmap_phases"] = phase_buckets["strategy"]
        if not normalized["go_to_market"]["phases"] and phase_buckets.get("gtm"):
            normalized["go_to_market"]["phases"] = phase_buckets["gtm"]

        if not normalized["market"]["timing_reason"] and normalized["problem_solution"]["why_now"]:
            normalized["market"]["timing_reason"] = normalized["problem_solution"]["why_now"]

        if not normalized["strategy"]["why_now"] and normalized["problem_solution"]["why_now"]:
            normalized["strategy"]["why_now"] = normalized["problem_solution"]["why_now"]

    return normalized


def _semantic_field_cleanup(extracted: Dict[str, Any], doc_type: str = "data_room_other") -> Dict[str, Any]:
    out = deepcopy(extracted)
    doc_type = _coerce_doc_type(doc_type, "data_room_other")

    identity = out.get("identity", {})
    if isinstance(identity.get("hq_location"), str):
        hq_l = _casefold_ascii(identity["hq_location"])
        if hq_l in {_casefold_ascii(x) for x in VAGUE_GEO_TERMS}:
            identity["hq_location"] = None

    if isinstance(identity.get("geography_focus"), list):
        identity["geography_focus"] = [
            g for g in identity["geography_focus"]
            if _casefold_ascii(g) not in {_casefold_ascii(x) for x in VAGUE_GEO_TERMS}
        ]

    if isinstance(identity.get("one_liner"), str):
        identity["one_liner"] = _clean_scalar_by_field("identity.one_liner", identity.get("one_liner"))

    if isinstance(identity.get("summary"), str):
        identity["summary"] = _clean_scalar_by_field("identity.summary", identity.get("summary"))

    market = out.get("market", {})
    for key in ("tam", "sam", "som"):
        v = market.get(key)
        if isinstance(v, str) and not _looks_like_market_size(v):
            market[key] = None
    market["market_drivers"] = _merge_list_unique_strings([], market.get("market_drivers"), item_filter=_is_valid_market_driver, max_items=8)

    product = out.get("product", {})
    if isinstance(product.get("product"), str):
        product["product"] = _clean_scalar_by_field("product.product", product.get("product"))
    if isinstance(product.get("product_value"), str):
        product["product_value"] = _clean_scalar_by_field("product.product_value", product.get("product_value"))
    product["core_features"] = _merge_list_unique_strings([], product.get("core_features"), item_filter=_is_valid_feature, max_items=10)

    tech = product.get("technology_architecture", {})
    tech["core_components"] = _merge_list_unique_strings([], tech.get("core_components"), item_filter=_is_valid_feature, max_items=10)
    product["technology_architecture"] = tech

    ps = out.get("problem_solution", {})
    if isinstance(ps.get("problem"), str):
        ps["problem"] = _clean_scalar_by_field("problem_solution.problem", ps.get("problem"))
    if isinstance(ps.get("solution"), str):
        ps["solution"] = _clean_scalar_by_field("problem_solution.solution", ps.get("solution"))
    if isinstance(ps.get("why_now"), str):
        ps["why_now"] = _clean_scalar_by_field("problem_solution.why_now", ps.get("why_now"))
    out["problem_solution"] = ps

    bm = out.get("business_model", {})
    if isinstance(bm.get("business_model_summary"), str):
        bm["business_model_summary"] = _clean_scalar_by_field(
            "business_model.business_model_summary",
            bm.get("business_model_summary")
        )
    out["business_model"] = bm

    financials = out.get("financials", {})
    revenue_summary = financials.get("revenue_summary")
    if isinstance(revenue_summary, str):
        if not NUMERIC_SIGNAL_RE.search(revenue_summary):
            financials["revenue_summary"] = None

    for fin_key in ("arr", "mrr", "gmv", "burn"):
        v = financials.get(fin_key)
        if isinstance(v, str) and not _looks_like_money(v) and not _looks_like_percentage(v):
            financials[fin_key] = None

    if isinstance(financials.get("runway"), str) and not _looks_like_runway(financials["runway"]):
        financials["runway"] = None

    traction = out.get("traction", {})
    if isinstance(traction.get("traction_summary"), str):
        ts = _casefold_ascii(traction["traction_summary"])
        bad_future_terms = {
            "later years",
            "gelecek yillarda",
            "gelecek yıllarda",
            "future revenue",
            "will generate revenue",
            "revenue-generating startup",
        }
        if any(term in ts for term in bad_future_terms):
            traction["traction_summary"] = None

    if isinstance(traction.get("pilots"), str):
        psig = _casefold_ascii(traction["pilots"])
        bad_future_terms = {
            "later years",
            "gelecek yillarda",
            "gelecek yıllarda",
            "future revenue",
            "will generate revenue",
            "revenue-generating startup",
        }
        if any(term in psig for term in bad_future_terms):
            traction["pilots"] = None

    fundraising = out.get("fundraising", {})
    if isinstance(fundraising.get("ask_amount"), str) and not _looks_like_money(fundraising["ask_amount"]):
        fundraising["ask_amount"] = None
    if isinstance(fundraising.get("round"), str) and not _looks_like_round_label(fundraising["round"]):
        fundraising["round"] = None

    competition = out.get("competition", {})
    competition["named_competitors"] = _merge_list_unique_strings(
        [],
        competition.get("named_competitors"),
        item_filter=lambda x: (
            not _looks_like_heading(x)
            and not _looks_like_process_step(x)
            and not _looks_like_org_or_institution_label(x)
        ),
        max_items=10,
    )

    gtm = out.get("go_to_market", {})
    gtm["phases"] = _normalize_phase_list(gtm.get("phases"))

    strategy = out.get("strategy", {})
    strategy["roadmap_phases"] = _normalize_phase_list(strategy.get("roadmap_phases"))
    strategy["strategic_priorities"] = _merge_list_unique_strings(
        [],
        strategy.get("strategic_priorities"),
        item_filter=lambda x: not _looks_like_heading(x) and not _looks_like_chunk_dump(x),
        max_items=8,
    )

    team = out.get("team", {})
    team["founders"] = _normalize_named_entity_list(team.get("founders"))
    team["team_members"] = _normalize_named_entity_list(team.get("team_members"))
    team["advisors"] = _normalize_named_entity_list(team.get("advisors"))
    team["key_roles"] = _merge_list_unique_strings(
        [],
        team.get("key_roles"),
        item_filter=_is_valid_key_role_item,
        item_mapper=_canonicalize_role,
        max_items=8,
    )
    team["team_strength_signals"] = _merge_list_unique_strings(
        [],
        team.get("team_strength_signals"),
        item_filter=lambda x: not _looks_like_heading(x) and not _looks_like_process_step(x) and len(x.split()) <= 6,
        max_items=8,
    )
    team["team_gaps"] = _merge_list_unique_strings(
        [],
        team.get("team_gaps"),
        item_filter=lambda x: not _looks_like_heading(x),
        max_items=6,
    )
    if not (team.get("founders") or team.get("team_members") or team.get("advisors")):
        team["key_roles"] = []
    out["team"] = team

    if doc_type == "cap_table":
        if not team.get("founders") and not team.get("team_members"):
            team["team_summary"] = None
            team["key_roles"] = []

    out["identity"] = identity
    out["market"] = market
    out["product"] = product
    out["financials"] = financials
    out["traction"] = traction
    out["fundraising"] = fundraising
    out["competition"] = competition
    out["go_to_market"] = gtm
    out["strategy"] = strategy
    return out


def _section_has_content(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, str):
        return _clean_multiline_string(value) is not None
    if isinstance(value, list):
        return any(_section_has_content(item) for item in value)
    if isinstance(value, dict):
        return any(_section_has_content(sub_value) for sub_value in value.values())
    return True


def _merge_identity(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "startup_name": _merge_scalar("identity.startup_name", old_value.get("startup_name"), new_value.get("startup_name")),
        "one_liner": _merge_scalar("identity.one_liner", old_value.get("one_liner"), new_value.get("one_liner")),
        "summary": _merge_scalar("identity.summary", old_value.get("summary"), new_value.get("summary")),
        "sector": _merge_scalar("identity.sector", old_value.get("sector"), new_value.get("sector")),
        "subsector": _merge_scalar("identity.subsector", old_value.get("subsector"), new_value.get("subsector")),
        "category_tags": _merge_list_unique_strings(old_value.get("category_tags"), new_value.get("category_tags"), max_items=8),
        "stage": _merge_scalar("identity.stage", old_value.get("stage"), new_value.get("stage")),
        "hq_location": _merge_scalar("identity.hq_location", old_value.get("hq_location"), new_value.get("hq_location")),
        "website": _merge_scalar("identity.website", old_value.get("website"), new_value.get("website")),
        "geography_focus": _merge_list_unique_strings(old_value.get("geography_focus"), new_value.get("geography_focus"), max_items=8),
    }


def _merge_problem_solution(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "problem": _merge_scalar("problem_solution.problem", old_value.get("problem"), new_value.get("problem")),
        "solution": _merge_scalar("problem_solution.solution", old_value.get("solution"), new_value.get("solution")),
        "why_now": _merge_scalar("problem_solution.why_now", old_value.get("why_now"), new_value.get("why_now")),
        "pain_points": _merge_list_unique_strings(old_value.get("pain_points"), new_value.get("pain_points"), max_items=10),
        "urgency_signals": _merge_list_unique_strings(old_value.get("urgency_signals"), new_value.get("urgency_signals"), max_items=8),
    }


def _merge_product(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}

    old_df = old_value.get("decision_flow") if isinstance(old_value.get("decision_flow"), dict) else {}
    new_df = new_value.get("decision_flow") if isinstance(new_value.get("decision_flow"), dict) else {}

    old_ta = old_value.get("technology_architecture") if isinstance(old_value.get("technology_architecture"), dict) else {}
    new_ta = new_value.get("technology_architecture") if isinstance(new_value.get("technology_architecture"), dict) else {}

    return {
        "product": _merge_scalar("product.product", old_value.get("product"), new_value.get("product")),
        "product_value": _merge_scalar("product.product_value", old_value.get("product_value"), new_value.get("product_value")),
        "core_features": _merge_list_unique_strings(old_value.get("core_features"), new_value.get("core_features"), item_filter=_is_valid_feature, max_items=10),
        "decision_flow": {
            "inputs": _merge_list_unique_strings(old_df.get("inputs"), new_df.get("inputs"), max_items=12),
            "processing_layers": _merge_list_unique_strings(old_df.get("processing_layers"), new_df.get("processing_layers"), max_items=10),
            "outputs": _merge_list_unique_strings(old_df.get("outputs"), new_df.get("outputs"), max_items=8),
            "learning_loop": _merge_scalar("product.decision_flow.learning_loop", old_df.get("learning_loop"), new_df.get("learning_loop")),
        },
        "technology_architecture": {
            "core_components": _merge_list_unique_strings(old_ta.get("core_components"), new_ta.get("core_components"), item_filter=_is_valid_feature, max_items=10),
            "ai_type": _merge_scalar("product.technology_architecture.ai_type", old_ta.get("ai_type"), new_ta.get("ai_type")),
            "data_pipeline": _merge_scalar("product.technology_architecture.data_pipeline", old_ta.get("data_pipeline"), new_ta.get("data_pipeline")),
            "real_time_capability": _merge_scalar("product.technology_architecture.real_time_capability", old_ta.get("real_time_capability"), new_ta.get("real_time_capability")),
            "learning_mechanism": _merge_scalar("product.technology_architecture.learning_mechanism", old_ta.get("learning_mechanism"), new_ta.get("learning_mechanism")),
            "explainability": _merge_scalar("product.technology_architecture.explainability", old_ta.get("explainability"), new_ta.get("explainability")),
        },
    }


def _merge_market(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "market_description": _merge_scalar("market.market_description", old_value.get("market_description"), new_value.get("market_description")),
        "target_customer": _merge_scalar("market.target_customer", old_value.get("target_customer"), new_value.get("target_customer")),
        "customer_segment": _merge_scalar("market.customer_segment", old_value.get("customer_segment"), new_value.get("customer_segment")),
        "tam": _merge_scalar("market.tam", old_value.get("tam"), new_value.get("tam")),
        "sam": _merge_scalar("market.sam", old_value.get("sam"), new_value.get("sam")),
        "som": _merge_scalar("market.som", old_value.get("som"), new_value.get("som")),
        "market_size_summary": _merge_scalar("market.market_size_summary", old_value.get("market_size_summary"), new_value.get("market_size_summary")),
        "market_drivers": _merge_list_unique_strings(old_value.get("market_drivers"), new_value.get("market_drivers"), item_filter=_is_valid_market_driver, max_items=8),
        "timing_reason": _merge_scalar("market.timing_reason", old_value.get("timing_reason"), new_value.get("timing_reason")),
    }


def _merge_business_model(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "business_model_summary": _merge_scalar("business_model.business_model_summary", old_value.get("business_model_summary"), new_value.get("business_model_summary")),
        "revenue_streams": _merge_list_unique_strings(old_value.get("revenue_streams"), new_value.get("revenue_streams"), max_items=10),
        "pricing_model": _merge_scalar("business_model.pricing_model", old_value.get("pricing_model"), new_value.get("pricing_model")),
        "subscription_component": _merge_scalar("business_model.subscription_component", old_value.get("subscription_component"), new_value.get("subscription_component")),
        "commission_component": _merge_scalar("business_model.commission_component", old_value.get("commission_component"), new_value.get("commission_component")),
        "enterprise_component": _merge_scalar("business_model.enterprise_component", old_value.get("enterprise_component"), new_value.get("enterprise_component")),
        "licensing_component": _merge_scalar("business_model.licensing_component", old_value.get("licensing_component"), new_value.get("licensing_component")),
    }


def _merge_go_to_market(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "strategy_summary": _merge_scalar("go_to_market.strategy_summary", old_value.get("strategy_summary"), new_value.get("strategy_summary")),
        "phases": _merge_list_of_dicts(old_value.get("phases"), new_value.get("phases")),
        "channels": _merge_list_unique_strings(old_value.get("channels"), new_value.get("channels"), max_items=10),
        "distribution_model": _merge_scalar("go_to_market.distribution_model", old_value.get("distribution_model"), new_value.get("distribution_model")),
        "sales_motion": _merge_scalar("go_to_market.sales_motion", old_value.get("sales_motion"), new_value.get("sales_motion")),
        "partnerships": _merge_list_unique_strings(old_value.get("partnerships"), new_value.get("partnerships"), max_items=10),
    }


def _merge_traction(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "traction_summary": _merge_scalar("traction.traction_summary", old_value.get("traction_summary"), new_value.get("traction_summary")),
        "users_or_customers": _merge_scalar("traction.users_or_customers", old_value.get("users_or_customers"), new_value.get("users_or_customers")),
        "growth_rate": _merge_scalar("traction.growth_rate", old_value.get("growth_rate"), new_value.get("growth_rate")),
        "pilots": _merge_scalar("traction.pilots", old_value.get("pilots"), new_value.get("pilots")),
        "partnerships": _merge_scalar("traction.partnerships", old_value.get("partnerships"), new_value.get("partnerships")),
        "milestones": _merge_list_unique_strings(old_value.get("milestones"), new_value.get("milestones"), max_items=10),
        "validation_signals": _merge_list_unique_strings(old_value.get("validation_signals"), new_value.get("validation_signals"), max_items=10),
        "named_customers_or_logos": _merge_list_unique_strings(old_value.get("named_customers_or_logos"), new_value.get("named_customers_or_logos"), max_items=10),
    }


def _merge_financials(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "revenue_summary": _merge_scalar("financials.revenue_summary", old_value.get("revenue_summary"), new_value.get("revenue_summary")),
        "arr": _merge_scalar("financials.arr", old_value.get("arr"), new_value.get("arr")),
        "mrr": _merge_scalar("financials.mrr", old_value.get("mrr"), new_value.get("mrr")),
        "gmv": _merge_scalar("financials.gmv", old_value.get("gmv"), new_value.get("gmv")),
        "burn": _merge_scalar("financials.burn", old_value.get("burn"), new_value.get("burn")),
        "runway": _merge_scalar("financials.runway", old_value.get("runway"), new_value.get("runway")),
        "unit_economics_summary": _merge_scalar("financials.unit_economics_summary", old_value.get("unit_economics_summary"), new_value.get("unit_economics_summary")),
    }


def _merge_fundraising(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "fundraising_status": _merge_scalar("fundraising.fundraising_status", old_value.get("fundraising_status"), new_value.get("fundraising_status")),
        "ask_amount": _merge_scalar("fundraising.ask_amount", old_value.get("ask_amount"), new_value.get("ask_amount")),
        "currency": _merge_scalar("fundraising.currency", old_value.get("currency"), new_value.get("currency")),
        "round": _merge_scalar("fundraising.round", old_value.get("round"), new_value.get("round")),
        "use_of_funds": _merge_scalar("fundraising.use_of_funds", old_value.get("use_of_funds"), new_value.get("use_of_funds")),
        "timing": _merge_scalar("fundraising.timing", old_value.get("timing"), new_value.get("timing")),
    }


def _merge_competition(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "competition_summary": _merge_scalar("competition.competition_summary", old_value.get("competition_summary"), new_value.get("competition_summary")),
        "named_competitors": _merge_list_unique_strings(old_value.get("named_competitors"), new_value.get("named_competitors"), max_items=10),
        "alternatives": _merge_list_unique_strings(old_value.get("alternatives"), new_value.get("alternatives"), max_items=10),
        "differentiators": _merge_list_unique_strings(old_value.get("differentiators"), new_value.get("differentiators"), max_items=10),
        "moat_or_defensibility": _merge_scalar("competition.moat_or_defensibility", old_value.get("moat_or_defensibility"), new_value.get("moat_or_defensibility")),
        "why_wins": _merge_scalar("competition.why_wins", old_value.get("why_wins"), new_value.get("why_wins")),
    }


def _merge_team(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "team_summary": _merge_scalar("team.team_summary", old_value.get("team_summary"), new_value.get("team_summary")),
        "founders": _merge_named_entity_lists(old_value.get("founders"), new_value.get("founders")),
        "team_members": _merge_named_entity_lists(old_value.get("team_members"), new_value.get("team_members")),
        "advisors": _merge_named_entity_lists(old_value.get("advisors"), new_value.get("advisors")),
        "key_roles": _merge_list_unique_strings(
            old_value.get("key_roles"),
            new_value.get("key_roles"),
            item_filter=_is_valid_key_role_item,
            item_mapper=_canonicalize_role,
            max_items=8,
        ),
        "hiring_plan": _merge_scalar("team.hiring_plan", old_value.get("hiring_plan"), new_value.get("hiring_plan")),
        "team_strength_signals": _merge_list_unique_strings(old_value.get("team_strength_signals"), new_value.get("team_strength_signals"), max_items=8),
        "team_gaps": _merge_list_unique_strings(old_value.get("team_gaps"), new_value.get("team_gaps"), max_items=6),
    }


def _merge_risks(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "explicit_risks": _merge_list_unique_strings(old_value.get("explicit_risks"), new_value.get("explicit_risks"), item_filter=_is_valid_risk_item, max_items=8),
        "risk_signals": _merge_list_unique_strings(old_value.get("risk_signals"), new_value.get("risk_signals"), item_filter=_is_valid_risk_item, max_items=8),
        "dependencies": _merge_list_unique_strings(old_value.get("dependencies"), new_value.get("dependencies"), max_items=8),
        "regulatory_or_legal": _merge_list_unique_strings(old_value.get("regulatory_or_legal"), new_value.get("regulatory_or_legal"), max_items=8),
        "execution_risks": _merge_list_unique_strings(old_value.get("execution_risks"), new_value.get("execution_risks"), item_filter=_is_valid_risk_item, max_items=8),
        "market_risks": _merge_list_unique_strings(old_value.get("market_risks"), new_value.get("market_risks"), item_filter=_is_valid_risk_item, max_items=8),
    }


def _merge_strategy(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "impact": _merge_scalar("strategy.impact", old_value.get("impact"), new_value.get("impact")),
        "why_now": _merge_scalar("strategy.why_now", old_value.get("why_now"), new_value.get("why_now")),
        "product_value_proposition": _merge_scalar("strategy.product_value_proposition", old_value.get("product_value_proposition"), new_value.get("product_value_proposition")),
        "roadmap_summary": _merge_scalar("strategy.roadmap_summary", old_value.get("roadmap_summary"), new_value.get("roadmap_summary")),
        "roadmap_phases": _merge_list_of_dicts(old_value.get("roadmap_phases"), new_value.get("roadmap_phases")),
        "strategic_priorities": _merge_list_unique_strings(old_value.get("strategic_priorities"), new_value.get("strategic_priorities"), max_items=10),
    }


def _merge_supporting_points(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else {}
    new_value = new_value if isinstance(new_value, dict) else {}
    return {
        "claims": _merge_list_unique_strings(old_value.get("claims"), new_value.get("claims"), item_filter=_is_valid_claim_item, max_items=10),
        "evidence_snippets": _merge_list_unique_strings(old_value.get("evidence_snippets"), new_value.get("evidence_snippets"), max_items=10),
    }


def _merge_extracted_dicts(old_value: Dict[str, Any], new_value: Dict[str, Any]) -> Dict[str, Any]:
    old_value = old_value if isinstance(old_value, dict) else _empty_extracted_template()
    new_value = new_value if isinstance(new_value, dict) else _empty_extracted_template()

    return {
        "identity": _merge_identity(old_value.get("identity"), new_value.get("identity")),
        "problem_solution": _merge_problem_solution(old_value.get("problem_solution"), new_value.get("problem_solution")),
        "product": _merge_product(old_value.get("product"), new_value.get("product")),
        "market": _merge_market(old_value.get("market"), new_value.get("market")),
        "business_model": _merge_business_model(old_value.get("business_model"), new_value.get("business_model")),
        "go_to_market": _merge_go_to_market(old_value.get("go_to_market"), new_value.get("go_to_market")),
        "traction": _merge_traction(old_value.get("traction"), new_value.get("traction")),
        "financials": _merge_financials(old_value.get("financials"), new_value.get("financials")),
        "fundraising": _merge_fundraising(old_value.get("fundraising"), new_value.get("fundraising")),
        "competition": _merge_competition(old_value.get("competition"), new_value.get("competition")),
        "team": _merge_team(old_value.get("team"), new_value.get("team")),
        "risks": _merge_risks(old_value.get("risks"), new_value.get("risks")),
        "strategy": _merge_strategy(old_value.get("strategy"), new_value.get("strategy")),
        "supporting_points": _merge_supporting_points(old_value.get("supporting_points"), new_value.get("supporting_points")),
        "summary": _merge_scalar("summary", old_value.get("summary"), new_value.get("summary")),
    }


def _cross_field_validation(extracted: Dict[str, Any], doc_type: str) -> List[str]:
    warnings: List[str] = []

    identity = extracted.get("identity", {})
    market = extracted.get("market", {})
    traction = extracted.get("traction", {})
    financials = extracted.get("financials", {})
    fundraising = extracted.get("fundraising", {})
    team = extracted.get("team", {})
    strategy = extracted.get("strategy", {})
    competition = extracted.get("competition", {})
    gtm = extracted.get("go_to_market", {})

    if identity.get("hq_location") and _casefold_ascii(identity["hq_location"]) in {_casefold_ascii(x) for x in VAGUE_GEO_TERMS}:
        warnings.append("Ambiguous geography detected for headquarters.")

    if market.get("market_size_summary") and not any(market.get(k) for k in ["tam", "sam", "som"]):
        warnings.append("Market size summary exists without structured TAM/SAM/SOM values.")

    if fundraising.get("ask_amount") and not fundraising.get("fundraising_status"):
        warnings.append("Fundraising amount exists without fundraising status.")

    if financials.get("revenue_summary") and not any(financials.get(k) for k in ["arr", "mrr", "gmv"]):
        warnings.append("Revenue summary exists without structured ARR/MRR/GMV values.")

    if team.get("founders") and not team.get("team_summary"):
        warnings.append("Founder names exist without a team summary.")

    if competition.get("differentiators") and not (competition.get("competition_summary") or competition.get("why_wins")):
        warnings.append("Competition differentiators exist without summary or why-wins context.")

    if gtm.get("channels") and not (gtm.get("strategy_summary") or gtm.get("sales_motion")):
        warnings.append("Go-to-market channels exist without strategy summary or sales motion.")

    if strategy.get("roadmap_phases") and not strategy.get("roadmap_summary"):
        warnings.append("Roadmap phases exist without roadmap summary.")

    return _normalize_warnings(warnings)


def _adjust_confidence(extracted: Dict[str, Any], confidence: float, doc_type: str = "data_room_other") -> float:
    adjusted = confidence
    doc_type = _coerce_doc_type(doc_type, "data_room_other")

    team = extracted.get("team", {})
    market = extracted.get("market", {})
    competition = extracted.get("competition", {})
    traction = extracted.get("traction", {})
    fundraising = extracted.get("fundraising", {})
    risks = extracted.get("risks", {})
    strategy = extracted.get("strategy", {})

    if not (team.get("founders") or team.get("team_members") or team.get("advisors")):
        adjusted -= 0.08

    if doc_type in {"pitch_deck", "one_pager", "data_room_other"} and not any(market.get(k) for k in ["tam", "sam", "som"]):
        adjusted -= 0.06

    if doc_type == "pitch_deck" and not competition.get("named_competitors"):
        adjusted -= 0.04

    if doc_type in {"traction_report", "pitch_deck"} and not any(
        traction.get(k) for k in ["users_or_customers", "growth_rate", "pilots", "partnerships", "validation_signals", "milestones"]
    ):
        adjusted -= 0.04

    if doc_type in {"pitch_deck", "financials"} and not any(
        fundraising.get(k) for k in ["fundraising_status", "ask_amount", "round", "use_of_funds"]
    ):
        adjusted -= 0.02

    if doc_type == "pitch_deck" and not any(
        risks.get(k) for k in ["explicit_risks", "risk_signals", "execution_risks", "market_risks", "regulatory_or_legal", "dependencies"]
    ):
        adjusted -= 0.02

    if doc_type in {"pitch_deck", "one_pager"} and not any(strategy.get(k) for k in ["roadmap_summary", "roadmap_phases", "strategic_priorities", "impact", "why_now"]):
        adjusted -= 0.02

    if adjusted < 0:
        adjusted = 0.0
    if adjusted > 1:
        adjusted = 1.0

    return round(adjusted, 4)


def merge_llm_outputs(*, llm_outputs: List[Dict[str, Any]], fallback_doc_type: str) -> Dict[str, Any]:
    valid_outputs = [o for o in llm_outputs if isinstance(o, dict)]

    merged_doc_type = fallback_doc_type if fallback_doc_type in ALLOWED_DOC_TYPES else "data_room_other"
    merged_extracted: Dict[str, Any] = _empty_extracted_template()

    warnings: List[str] = []
    warning_seen: Set[str] = set()
    confidences: List[float] = []

    for output in valid_outputs:
        merged_doc_type = _coerce_doc_type(output.get("doc_type"), merged_doc_type)

        raw_extracted = output.get("extracted", {})
        extracted = raw_extracted if isinstance(raw_extracted, dict) else {}

        # Merge sırasında tekrar normalize + semantic cleanup yapma.
        # Chunk-level sanitize / pass-level sanitize zaten main.py tarafında çalıştı.
        merged_extracted = _merge_extracted_dicts(merged_extracted, extracted)

        conf = _coerce_confidence(output.get("confidence"))
        if conf > 0:
            confidences.append(conf)

        for w in _normalize_warnings(output.get("warnings")):
            k = _casefold_ascii(w)
            if k in warning_seen:
                continue
            warning_seen.add(k)
            warnings.append(w)

    # Merge SONRASINDA tek bir hafif normalize turu uygula.
    # source_text burada yok; o yüzden fallback üretmeye çalışmıyoruz.
    merged_extracted = _normalize_extracted_dict(merged_extracted)
    merged_extracted = _semantic_field_cleanup(merged_extracted, merged_doc_type)

    for w in _cross_field_validation(merged_extracted, merged_doc_type):
        k = _casefold_ascii(w)
        if k not in warning_seen:
            warning_seen.add(k)
            warnings.append(w)

    if confidences:
        confidences.sort()
        confidence = confidences[len(confidences) // 2]
    else:
        confidence = 0.0

    confidence = _adjust_confidence(merged_extracted, confidence, merged_doc_type)

    if confidence < 0.60:
        low_conf_key = _casefold_ascii("Low-confidence extraction output.")
        if low_conf_key not in {_casefold_ascii(x) for x in warnings}:
            warnings.append("Low-confidence extraction output.")

    return {
        "doc_type": merged_doc_type,
        "extracted": merged_extracted,
        "confidence": round(confidence, 4),
        "warnings": warnings,
    }


def _compute_missing_fields(extracted: Dict[str, Any]) -> List[str]:
    missing: List[str] = []
    for field in ALL_EXTRACTED_FIELDS:
        value = extracted.get(field)
        if not _section_has_content(value):
            missing.append(field)
    return missing


def normalize_llm_output_to_insight_payload(
    *,
    llm_json: Dict[str, Any],
    startup_document_id: str,
    startup_id: str,
    job_id: str,
    fallback_doc_type: str,
    model_name: str,
    prompt_version: str,
    source_text: Optional[str] = None,
) -> Dict[str, Any]:
    doc_type = _coerce_doc_type(llm_json.get("doc_type"), fallback_doc_type)

    extracted = _normalize_extracted_dict(
        llm_json.get("extracted", {}),
        source_text=source_text,
    )
    extracted = _semantic_field_cleanup(extracted, doc_type)

    warnings = _normalize_warnings(llm_json.get("warnings"))
    warnings.extend(_cross_field_validation(extracted, doc_type))

    # Ham warning kodlarını burada da canonical hale getir
    warning_code_map = {
        "potential_over-simplification": "Summary compression may have reduced extraction precision.",
        "potential_over_simplification": "Summary compression may have reduced extraction precision.",
        "future_framing_risk": "Future-facing claims may have reduced extraction precision.",
        "future framing risk": "Future-facing claims may have reduced extraction precision.",
        "summary_compression_used": "Summary compression may have reduced extraction precision.",
    }

    normalized_extra_warnings: List[str] = []
    for w in warnings:
        s = _clean_multiline_string(w)
        if not s:
            continue
        mapped = warning_code_map.get(_casefold_ascii(s), s)
        normalized_extra_warnings.append(mapped)

    warnings = _normalize_warnings(normalized_extra_warnings)

    confidence = _coerce_confidence(llm_json.get("confidence"))
    confidence = _adjust_confidence(extracted, confidence, doc_type)

    # Confidence'ı tamamen warning yoğunluğuna ezdirme.
    # Team kurtulduysa ve birkaç ana blok doluysa tabanı hafif yükselt.
    filled_core_sections = 0
    for section_name in [
        "identity",
        "problem_solution",
        "product",
        "market",
        "business_model",
        "go_to_market",
        "traction",
        "fundraising",
        "team",
        "strategy",
    ]:
        section = extracted.get(section_name)
        if isinstance(section, dict):
            has_signal = any(
                v not in (None, "", [], {})
                for v in section.values()
            )
            if has_signal:
                filled_core_sections += 1

    team = extracted.get("team", {}) if isinstance(extracted.get("team"), dict) else {}
    has_team_signal = bool(
        team.get("founders") or team.get("team_members") or team.get("advisors")
    )

    if has_team_signal and filled_core_sections >= 5 and confidence < 0.45:
        confidence = 0.45
    elif filled_core_sections >= 6 and confidence < 0.42:
        confidence = 0.42

    if confidence < 0.60:
        warnings.append("Low-confidence extraction output.")
        warnings = _normalize_warnings(warnings)

    missing_fields = _compute_missing_fields(extracted)

    clean_model_name = _clean_multiline_string(model_name) or "unknown"
    clean_prompt_version = _clean_multiline_string(prompt_version) or "v1"

    return {
        "startup_document_id": startup_document_id,
        "startup_id": startup_id,
        "job_id": job_id,
        "doc_type": doc_type,
        "extracted": extracted,
        "missing_fields": missing_fields,
        "confidence": float(confidence),
        "warnings": warnings,
        "model_name": clean_model_name,
        "prompt_version": clean_prompt_version,
    }