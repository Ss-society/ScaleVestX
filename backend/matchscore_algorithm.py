from typing import Any, Dict, List

MOCK_INVESTORS = [
    {"id": "inv_001", "name": "ScaleVestX Fund II", "focus": "SaaS, Enterprise, AI",
     "sectors": ["saas", "enterprise", "b2b", "ai", "fintech"], "stages": ["seed", "series a", "series b"]},
    {"id": "inv_002", "name": "TechVentures Capital", "focus": "SaaS, B2B, Cloud",
     "sectors": ["saas", "b2b", "enterprise software", "cloud"], "stages": ["seed", "series a"]},
    {"id": "inv_003", "name": "FinTech Ventures", "focus": "FinTech, Payments",
     "sectors": ["fintech", "payments", "blockchain"], "stages": ["pre-seed", "seed", "series a"]},
]

WEIGHTS = {"sector": 0.15, "stage": 0.15, "fund": 0.10, "risk": 0.25, "team": 0.25, "doc": 0.10}


def _contains_loose(a: str, b: str) -> bool:
    a = (a or "").lower().strip()
    b = (b or "").lower().strip()
    return a in b or b in a


def _clamp(x: float, lo: float = 0, hi: float = 100) -> int:
    return int(max(lo, min(hi, round(x))))


def _score_one(startup: Dict[str, Any], inv: Dict[str, Any]) -> Dict[str, Any]:
    tags = startup.get("sector_tags") or []
    tags = [str(t).lower() for t in tags if t is not None]

    # Sector (0-100)
    hits = 0
    for t in tags:
        if any(_contains_loose(t, s) for s in inv["sectors"]):
            hits += 1
    sector_score = 20 + (hits / max(1, len(tags))) * 80  # baseline + fit
    sector_score = _clamp(sector_score)

    # Stage (0-100)
    stage = str(startup.get("stage", "")).lower().replace("-", " ")
    stage_score = 100 if stage in inv["stages"] else 40

    # Fund (placeholder; later ticket size + thesis)
    fund_score = 82

    # Team (0-100)
    team = 50
    if startup.get("has_technical_founder"): team += 15
    if startup.get("has_business_founder"): team += 10
    if startup.get("prev_startup_exp"): team += 10
    if startup.get("prev_exit"): team += 15
    founders_count = int(startup.get("founders_count") or 0)
    if founders_count >= 3: team += 5
    team_score = _clamp(team)

    # Risk (0-100) higher = better / lower risk
    risk = 70
    if not startup.get("incorporated"): risk -= 15
    if not startup.get("ip_clear"): risk -= 10
    if startup.get("key_dependency_risk"): risk -= 15
    if startup.get("regulated_sector"): risk -= 10
    risk_score = _clamp(risk, 30, 100)

    # Docs (0-100)
    doc_score = 80 if startup.get("pitch_deck_uploaded") else 40

    overall = (
        sector_score * WEIGHTS["sector"] +
        stage_score * WEIGHTS["stage"] +
        fund_score * WEIGHTS["fund"] +
        risk_score * WEIGHTS["risk"] +
        team_score * WEIGHTS["team"] +
        doc_score * WEIGHTS["doc"]
    )
    overall = _clamp(overall)

    return {
        "startup_id": startup.get("startup_id"),
        "investor_id": inv["id"],
        "investor_name": inv["name"],
        "investor_focus": inv["focus"],
        "matchscore": overall,
        "components": {
            "sector": sector_score,
            "stage": stage_score,
            "fund": _clamp(fund_score),
            "risk": risk_score,
            "team": team_score,
            "doc": doc_score,
        },
        "weights": WEIGHTS,
    }


def batch_matchscore(startup: Dict[str, Any]) -> Dict[str, Any]:
    matches = [_score_one(startup, inv) for inv in MOCK_INVESTORS]
    matches.sort(key=lambda x: x["matchscore"], reverse=True)
    return {
        "startup_id": startup.get("startup_id"),
        "total_investors": len(matches),
        "top_matches": matches[:5],
        "all_matches": matches,
    }


def examples() -> Dict[str, Any]:
    return {
        "early_stage_saas": {
            "startup_id": "ex_001",
            "company_name": "CloudTask",
            "sector_tags": ["saas", "b2b", "enterprise software"],
            "stage": "seed",
            "country": "us",
            "fund_need_usd": 1500000,
            "founders_count": 2,
            "has_technical_founder": True,
            "has_business_founder": True,
            "avg_domain_exp_years": 6,
            "prev_startup_exp": True,
            "prev_exit": False,
            "users": 5000,
            "revenue_mrr_usd": 30000,
            "growth_pct_mom": 18,
            "regulated_sector": False,
            "incorporated": True,
            "ip_clear": True,
            "key_dependency_risk": False,
            "pitch_deck_uploaded": True,
        }
    }
