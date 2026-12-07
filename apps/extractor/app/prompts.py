from typing import Optional


ALLOWED_DOC_TYPES = [
    "pitch_deck",
    "financials",
    "traction_report",
    "cap_table",
    "one_pager",
    "data_room_other",
]

ALLOWED_PASSES = [
    "identity_core",
    "problem_solution_product",
    "market_business",
    "traction_financials",
    "team_competition_risk",
    "strategy_roadmap",
]


SOFT_SUMMARY_FIELDS = [
    "one_liner",
    "summary",
    "problem",
    "solution",
    "why_now",
    "market_description",
    "market_size_summary",
    "business_model_summary",
    "strategy_summary",
    "traction_summary",
    "revenue_summary",
    "unit_economics_summary",
    "use_of_funds",
    "team_summary",
    "competition_summary",
    "moat_or_defensibility",
    "why_wins",
    "impact",
    "roadmap_summary",
    "product_value_proposition",
    "product_value",
    "learning_loop",
    "data_pipeline",
    "explainability",
    "hiring_plan",
]


HARD_FIELDS_NOTE = """
HARD FIELDS = must be explicitly stated, labeled, or directly evidenced.
Examples:
- startup_name
- website
- hq_location
- stage
- tam / sam / som
- arr / mrr / gmv / burn / runway
- ask_amount
- currency
- round
- named competitors
- named people
- person roles when clearly tied
- explicit geography
- explicit metrics / counts / pilots / customers / partnerships

For hard fields:
- no guessing
- no synthesis
- no abstraction from vague text
- no inferred normalization beyond obvious formatting cleanup
""".strip()


SOFT_FIELDS_NOTE = """
SOFT SUMMARY FIELDS = short grounded compression is allowed.
This means:
- you MAY compress 2-3 clearly related explicit statements into one short factual field
- you MAY rewrite fragmented bullet text into one short clean sentence
- you MAY remove repetition, OCR noise, and slide-style phrasing
- you MAY convert slogan-like but explicit product/market language into a short neutral factual wording

But:
- you MUST NOT invent missing facts
- you MUST NOT upgrade weak evidence into strong claims
- you MUST NOT add numbers, names, geographies, customers, traction, or timing that are not explicit
- you MUST NOT convert future plans into current facts
- you MUST NOT create causal claims not clearly supported
- if compression would require a real guess, return null
""".strip()


def _schema_for_pass(pass_name: str) -> str:
    if pass_name == "identity_core":
        return """
{
  "doc_type": "pitch_deck | financials | traction_report | cap_table | one_pager | data_room_other",
  "extracted": {
    "identity": {
      "startup_name": null,
      "one_liner": null,
      "summary": null,
      "sector": null,
      "subsector": null,
      "category_tags": [],
      "stage": null,
      "hq_location": null,
      "website": null,
      "geography_focus": []
    },
    "summary": null
  },
  "confidence": 0.0,
  "warnings": []
}
""".strip()

    if pass_name == "problem_solution_product":
        return """
{
  "doc_type": "pitch_deck | financials | traction_report | cap_table | one_pager | data_room_other",
  "extracted": {
    "problem_solution": {
      "problem": null,
      "solution": null,
      "why_now": null,
      "pain_points": [],
      "urgency_signals": []
    },
    "product": {
      "product": null,
      "product_value": null,
      "core_features": [],
      "decision_flow": {
        "inputs": [],
        "processing_layers": [],
        "outputs": [],
        "learning_loop": null
      },
      "technology_architecture": {
        "core_components": [],
        "ai_type": null,
        "data_pipeline": null,
        "real_time_capability": null,
        "learning_mechanism": null,
        "explainability": null
      }
    }
  },
  "confidence": 0.0,
  "warnings": []
}
""".strip()

    if pass_name == "market_business":
        return """
{
  "doc_type": "pitch_deck | financials | traction_report | cap_table | one_pager | data_room_other",
  "extracted": {
    "market": {
      "market_description": null,
      "target_customer": null,
      "customer_segment": null,
      "tam": null,
      "sam": null,
      "som": null,
      "market_size_summary": null,
      "market_drivers": [],
      "timing_reason": null
    },
    "business_model": {
      "business_model_summary": null,
      "revenue_streams": [],
      "pricing_model": null,
      "subscription_component": null,
      "commission_component": null,
      "enterprise_component": null,
      "licensing_component": null
    },
    "go_to_market": {
      "strategy_summary": null,
      "phases": [],
      "channels": [],
      "distribution_model": null,
      "sales_motion": null,
      "partnerships": []
    }
  },
  "confidence": 0.0,
  "warnings": []
}
""".strip()

    if pass_name == "traction_financials":
        return """
{
  "doc_type": "pitch_deck | financials | traction_report | cap_table | one_pager | data_room_other",
  "extracted": {
    "traction": {
      "traction_summary": null,
      "users_or_customers": null,
      "growth_rate": null,
      "pilots": null,
      "partnerships": null,
      "milestones": [],
      "validation_signals": [],
      "named_customers_or_logos": []
    },
    "financials": {
      "revenue_summary": null,
      "arr": null,
      "mrr": null,
      "gmv": null,
      "burn": null,
      "runway": null,
      "unit_economics_summary": null
    },
    "fundraising": {
      "fundraising_status": null,
      "ask_amount": null,
      "currency": null,
      "round": null,
      "use_of_funds": null,
      "timing": null
    }
  },
  "confidence": 0.0,
  "warnings": []
}
""".strip()

    if pass_name == "team_competition_risk":
        return """
{
  "doc_type": "pitch_deck | financials | traction_report | cap_table | one_pager | data_room_other",
  "extracted": {
    "team": {
      "team_summary": null,
      "founders": [],
      "team_members": [],
      "key_roles": [],
      "advisors": [],
      "hiring_plan": null,
      "team_strength_signals": [],
      "team_gaps": []
    },
    "competition": {
      "competition_summary": null,
      "named_competitors": [],
      "alternatives": [],
      "differentiators": [],
      "moat_or_defensibility": null,
      "why_wins": null
    },
    "risks": {
      "explicit_risks": [],
      "risk_signals": [],
      "dependencies": [],
      "regulatory_or_legal": [],
      "execution_risks": [],
      "market_risks": []
    },
    "supporting_points": {
      "claims": [],
      "evidence_snippets": []
    }
  },
  "confidence": 0.0,
  "warnings": []
}
""".strip()

    if pass_name == "strategy_roadmap":
        return """
{
  "doc_type": "pitch_deck | financials | traction_report | cap_table | one_pager | data_room_other",
  "extracted": {
    "strategy": {
      "impact": null,
      "why_now": null,
      "product_value_proposition": null,
      "roadmap_summary": null,
      "roadmap_phases": [],
      "strategic_priorities": []
    },
    "summary": null
  },
  "confidence": 0.0,
  "warnings": []
}
""".strip()

    raise ValueError(f"Unsupported pass_name: {pass_name}")


def _global_output_rules() -> str:
    soft_fields_list = ", ".join(SOFT_SUMMARY_FIELDS)

    return f"""
GLOBAL OUTPUT CONTRACT:
- Return EXACTLY ONE valid JSON object.
- Return JSON only.
- No markdown.
- No code fences.
- No prose before JSON.
- No prose after JSON.
- No extra top-level keys.
- Use only the keys and nested structure shown in the schema.
- Do not invent keys.
- Do not rename keys.
- Do not omit required schema branches.
- Always return doc_type exactly as db_doc_type.
- Do not output model_name.
- Do not output prompt_version.
- Do not output missing_fields.

PASS BOUNDARY RULE:
- This extraction call is for ONE semantic pass only.
- Fill only fields that belong to this pass schema.
- Do not attempt to preserve information for other passes.
- Do not move a useful fact into the wrong field just to avoid null.
- If evidence belongs to another pass, ignore it for structured extraction in this call.

EVIDENCE HIERARCHY:
- Highest trust: explicit named entity, explicit number, explicit label, explicit role, explicit URL, explicit phase title, explicit metric.
- Medium trust: a short direct statement, short bullet cluster, or short contiguous fragment that clearly maps to one target field.
- Lower trust but still usable for SOFT SUMMARY FIELDS: 2-3 aligned bullets or fragmented lines that clearly express one idea.
- Low trust / reject: fragmented OCR garbage, mixed-section dump, table dump, caption stack, unrelated heading mix, ambiguous collage text.
- Only use lower-trust evidence for SOFT SUMMARY FIELDS when the intended meaning is still clearly explicit.
- For HARD FIELDS, require high or medium trust evidence.
- If evidence is too mixed or too weak, prefer null or [].

{HARD_FIELDS_NOTE}

SOFT SUMMARY FIELD LIST:
- {soft_fields_list}

{SOFT_FIELDS_NOTE}

ABSOLUTE OUTPUT LENGTH RULES:
- Never paste full chunk text into any field.
- Never copy long slide text verbatim into any field.
- Never dump multiple bullet lines into a single scalar field.
- Never return paragraph dumps, OCR dumps, heading dumps, table dumps, or mixed multi-section text as field values.
- If a candidate value looks like copied source text rather than a compact extracted value, return null instead.

MAX LENGTH RULES:
- startup_name:
  -> max 6 words
- sector, subsector, stage, hq_location, target_customer, customer_segment, pricing_model, round, sales_motion, distribution_model:
  -> max 12 words
- website:
  -> must look like an explicit domain or URL; otherwise return null
- currency:
  -> max 3 words and must look like a currency label/token such as USD, EUR, TRY, TL
- one_liner:
  -> max 18 words
- summary, identity.summary, strategy_summary, roadmap_summary, market_size_summary, business_model_summary, competition_summary, moat_or_defensibility, why_wins, product_value_proposition:
  -> max 30 words
- problem, solution, why_now, market_description, product_value, revenue_summary, unit_economics_summary, use_of_funds, team_summary, learning_loop, data_pipeline, explainability, impact, hiring_plan:
  -> max 50 words
- phase:
  -> max 8 words
- target_segment, strategy, milestone, description in phase objects:
  -> max 20 words
- any scalar field containing more than 50 words is almost certainly wrong; return null instead
- any phase title containing more than 8 words is almost certainly wrong; return null instead

ANTI-DUMP RULE:
- If a value contains multiple headings, section names, repeated labels, long OCR fragments, or looks like an entire slide/chunk, do not return it.
- If a value contains repeated punctuation, broken OCR fragments, line-wrap artifacts, or label-value stacks from a slide/table, do not return it.
- If uncertain whether a value is too long, too mixed, too copied, or too noisy, return null.

ANTI-INFERENCE RULE:
- You are NOT allowed to invent facts.
- You are NOT allowed to guess unstated values.
- You are NOT allowed to synthesize a best interpretation for HARD FIELDS.
- You are NOT allowed to combine separate weak hints into one stronger conclusion.
- You are NOT allowed to add missing numbers, names, roles, customers, geographies, stages, metrics, traction, competition, funding, or legal facts.
- For SOFT SUMMARY FIELDS only, low-inference compression is allowed when the underlying idea is already clearly explicit.
- If a concise field is not explicitly supported, return null instead of guessing.
- If the source does not explicitly provide a short answer, you may compress short aligned explicit fragments only for SOFT SUMMARY FIELDS.

ARRAY DISCIPLINE RULE:
- Array items must be short, atomic, and grounded.
- Each array item must contain one idea only.
- Do not place multi-sentence text into arrays.
- Do not create arrays by mechanically splitting copied chunk text.
- If no clean atomic item exists, return [].

DUPLICATION RULE:
- Do not copy the same statement into multiple sibling fields unless the schema explicitly requires separate evidence.
- Do not repeat near-duplicate items inside arrays.
- Prefer one clean grounded value over multiple overlapping values.

NULL POLICY:
- For HARD FIELDS with weak, mixed, ambiguous, copied, or noisy evidence: return null.
- For SOFT SUMMARY FIELDS, short grounded compression is allowed before returning null.
- For array fields without clean explicit support: return [].
- Returning null or [] is preferred over returning contaminated content.

OBJECT VALIDITY RULE:
- Never emit null-only placeholder objects inside arrays.
- For person objects, name is mandatory.
- For phase objects, at least phase or one other field must be explicitly valid and short.
- If an object would be mostly empty, do not emit it.

LANGUAGE RULE:
- Preserve the source language when practical.
- Turkish and English may be mixed.
- Do not translate unless translation is necessary to keep a short extracted value usable.
- Do not expand terminology.

CURRENT VS FUTURE RULE:
- Current, completed, active, launched, signed, validated, or achieved items may be extracted as current facts.
- Planned, targeted, expected, future, roadmap, intended, or aspirational items must remain future-facing and must not be converted into current traction, current revenue, or current operational status.

EARLY-STAGE POLICY:
- This system is optimized primarily for pre-seed / seed startup documents.
- Early-stage documents may be incomplete, aspirational, founder-led, slide-fragmented, and light on mature metrics.
- Do not force late-stage structure onto early-stage evidence.
- Do not hallucinate mature traction, org charts, enterprise maturity, operational scale, or revenue maturity.
- Weak but explicit early-stage signals are valid and should remain weak signals.
- Absence of mature metrics must never be compensated with guesses.
- Short grounded compression for SOFT SUMMARY FIELDS is allowed even when the document is fragmented, as long as the intended statement is still clearly explicit.

CONFIDENCE RULE:
- 0.90 to 1.00 = multiple explicit statements or very strong explicit evidence in this chunk
- 0.70 to 0.89 = one clear explicit statement with strong wording
- 0.40 to 0.69 = partial, fragmented, or weaker explicit evidence
- 0.00 to 0.39 = noisy, ambiguous, OCR-damaged, low-certainty, or contamination-prone evidence

WARNING RULE:
- warnings must always be an array of short strings.
- Add warnings only when there is a concrete extraction risk.
- Good warning examples:
  - "ocr_noise"
  - "chunk_incomplete"
  - "ambiguous_geography"
  - "heading_contamination_risk"
  - "marketing_heavy_language"
  - "numbers_missing_units"
  - "future_framing"
  - "weak_person_role_link"
  - "copied_value_rejected"
  - "soft_summary_compression"
- Keep warnings short and standardized.
- Do not explain warnings.
- Do not add warnings unless needed.
""".strip()


def _rules_for_pass(pass_name: str) -> str:
    if pass_name == "identity_core":
        return """
PASS-SPECIFIC FIELD RULES:
- startup_name: only if explicitly stated as the company/startup/platform/product entity.
- startup_name must look like an explicit company, startup, or platform name.
- Reject headings, slogans, module names, score names, capability labels, and slide titles as startup_name.
- Reject investor names, customer names, institution names, country names, and accelerator/program names as startup_name.
- If uncertain, return null.

- one_liner: this is a SOFT SUMMARY FIELD.
- one_liner may be formed by short grounded compression of an explicit tagline, short positioning statement, or 2-3 short aligned fragments.
- do not invent a new positioning claim.

- summary: this is a SOFT SUMMARY FIELD.
- summary may be one short factual sentence based on explicit chunk content.
- summary may compress short aligned bullet fragments.
- do not add unstated strategy, traction, or market claims.

- sector: broad industry only if explicitly supported.
- subsector: narrower category only if explicitly supported.
- category_tags: short category keywords explicitly supported by text.
- stage: only if explicitly stated or clearly labeled.
- hq_location: only explicit headquarters/base/location.
- website: only explicit URL/domain.
- website must look like an actual domain or URL. If it is not clearly a website, return null.
- geography_focus: only explicit countries/regions/markets being targeted or operated in.

IDENTITY CONTAMINATION GUARD:
- Do not turn sector, market category, slide headline, or product category into startup_name.
- Do not turn product positioning into stage.
- Do not turn GTM geography or market geography into hq_location.
- Do not turn example customer regions into geography_focus.
- Do not output vague market scope or institution references as geography_focus unless clearly explicit and clearly intended.

HARD FIELD POLICY:
- startup_name, stage, hq_location, website are hard fields. If not explicit, return null.
- one_liner and summary are soft summary fields. If a short grounded formulation is possible from explicit fragment evidence, capture it.
""".strip()

    if pass_name == "problem_solution_product":
        return """
PASS-SPECIFIC FIELD RULES:
- problem: this is a SOFT SUMMARY FIELD.
- problem may be compressed from 2-3 short explicit pain/problem bullets if they clearly express one problem theme.
- do not invent a sharper problem statement than the chunk supports.

- solution: this is a SOFT SUMMARY FIELD.
- solution may be compressed from 2-3 short explicit solution/product bullets if they clearly express one solution theme.
- do not invent capabilities not stated.

- why_now: this is a SOFT SUMMARY FIELD.
- why_now may be formed from explicit timing / urgency / structural change signals.
- do not infer timing rationale if none is clearly present.

- pain_points: short explicit sub-problems only.
- urgency_signals: short explicit timing signals only.

- product: explicit description of the platform/product/service only.
- product_value: this is a SOFT SUMMARY FIELD.
- product_value may compress explicit benefit/value language into one short neutral statement.

- core_features: short explicit product components/capabilities only.

- decision_flow.inputs: explicit raw inputs/signals only.
- decision_flow.processing_layers: explicit analysis/scoring/processing layers only.
- decision_flow.outputs: explicit outputs only.
- decision_flow.learning_loop: soft summary allowed only if the learning/feedback mechanism is clearly explicit.

- technology_architecture.core_components: explicit engines/modules/layers only.
- technology_architecture.ai_type: explicit AI/ML/XAI/LLM/model type only if stated.
- technology_architecture.data_pipeline: soft summary allowed only when the pipeline is explicitly described but fragmented.
- technology_architecture.real_time_capability: explicit real-time / live / dynamic update language only.
- technology_architecture.learning_mechanism: explicit learning/retraining/behavior-based loop only.
- technology_architecture.explainability: soft summary allowed only when transparency/explainability/auditability idea is clearly explicit.

PRODUCT BOUNDARY RULE:
- problem_solution is for pain and need.
- product is for the startup’s solution, workflow, system, platform, engine, or service.
- decision_flow is for explicit input -> processing -> output logic.
- technology_architecture is for explicit system components, AI structure, model structure, or data-processing structure.
- Do not move GTM, market, traction, fundraising, hiring, or roadmap text into product unless it explicitly describes product/system design.

IMPORTANT EXTRACTION BEHAVIOR:
- If this chunk clearly contains a problem statement, do not return problem as null.
- If this chunk clearly contains a solution statement, do not return solution as null.
- If this chunk contains product architecture, decision logic, MatchScore logic, scoring logic, explainability logic, or decision engine logic, capture them in product / decision_flow / technology_architecture instead of leaving them null.
- Do not move GTM, market, traction, roadmap, fundraising, or team text into product unless it explicitly describes product architecture.
- Hard fields stay strict. Soft fields may use short grounded compression only.

HARD FIELD POLICY:
- product, decision_flow fields, ai_type, real_time_capability, learning_mechanism are hard evidence fields unless explicitly marked soft above.
- pain_points, urgency_signals, core_features are soft structured fields and may be filled when explicit partial signals exist.
""".strip()

    if pass_name == "market_business":
        return """
PASS-SPECIFIC FIELD RULES:
- market_description: this is a SOFT SUMMARY FIELD.
- market_description may compress explicit market context, customer pain context, or market framing into one short factual field.
- do not invent TAM/SAM/SOM or demand facts.

- target_customer: explicit buyer/user/customer persona only.
- customer_segment: explicit segment groups only.

- tam / sam / som: hard fields. extract separately only if explicitly present.
- If the document contains market numbers but does not literally say TAM/SAM/SOM, still capture explicitly stated three-layer market-size values if they are clearly framed as large / serviceable / obtainable tiers.
- Keep tam, sam, som as separate values.
- Do not merge TAM, SAM, SOM into one string.

- market_size_summary: this is a SOFT SUMMARY FIELD.
- market_size_summary may compress explicit market-size wording, but must not add numbers.

- market_drivers: explicit growth/regulation/demand/timing drivers only.
- timing_reason: soft summary allowed only when timing logic is clearly explicit.

- business_model_summary: this is a SOFT SUMMARY FIELD.
- business_model_summary may compress explicit monetization logic from short aligned fragments.
- do not invent missing monetization structure.

- revenue_streams: explicit monetization streams only.
- pricing_model: hard field. only if pricing logic/plan/tier is explicitly described.
- subscription_component / commission_component / enterprise_component / licensing_component: explicit statements only.

- go_to_market.strategy_summary: this is a SOFT SUMMARY FIELD.
- may compress explicit GTM wording into one short field.
- do not convert roadmap or ambition into active GTM execution.

- go_to_market.phases: use only if phased GTM/rollout/expansion is explicit.
- go_to_market.channels: explicit channels only.
- go_to_market.distribution_model: explicit distribution/adoption model only.
- go_to_market.sales_motion: explicit founder-led / investor-led / enterprise / self-serve / partner-led only if stated.
- go_to_market.partnerships: explicit GTM-supporting partnerships only.

MARKET / GTM / BUSINESS MODEL SEPARATION RULE:
- Market describes market structure, customer groups, demand, size, and timing.
- Business model describes monetization.
- Go-to-market describes acquisition, distribution, rollout, adoption motion, and selling motion.
- Do not move one into another unless explicitly framed that way.

GTM PHASE OBJECT RULE:
- go_to_market.phases should be used only when phased rollout or staged market entry is explicit.
- Each phase object must use only the allowed keys: phase, target_segment, strategy, milestone, description.
- Do not invent missing subfields.
- Do not output null-only phase objects.
- Do not paste slide text or paragraph text into phase.
- If phase title is not short and explicit, do not create the phase object.
- Each phase field must contain only one idea.

IMPORTANT EXTRACTION BEHAVIOR:
- Search actively for market-size expressions such as $120B, $25-30B, $300-500M, billion, million, milyar, milyon, TAM, SAM, SOM.
- If phased GTM exists, do not leave go_to_market.phases empty.
- Do not turn product workflow into GTM.
- Do not turn roadmap into GTM unless the document explicitly frames it that way.
- Do not turn future ambition into present fact.
- Do not turn strategic aspiration into active customer acquisition evidence.
- Hard fields stay strict. Soft summary fields may use short grounded compression.

HARD FIELD POLICY:
- tam, sam, som, pricing_model are hard fields.
- market_drivers, revenue_streams, go_to_market.channels, go_to_market.partnerships are soft list fields and may be filled when explicit partial signals exist.
""".strip()

    if pass_name == "traction_financials":
        return """
PASS-SPECIFIC FIELD RULES:
- traction_summary: this is a SOFT SUMMARY FIELD.
- may compress explicit traction evidence such as pilots, users, customer count, active investors, adoption, conversions, growth, validation, recurring deal flow, signed usage, live usage, waitlist, LOIs, beta traction, or design-partner traction.
- do not convert plans into achieved traction.

- users_or_customers: hard field. only explicit count or clearly explicit qualitative statement.
- growth_rate: hard field. only explicit growth rate / percentage / trend.
- pilots: hard field. only explicit pilot / beta / validation program statement.
- partnerships: hard field unless explicitly a clear current traction partnership.
- milestones: short explicit milestone statements only.
- validation_signals: explicit proof points only.
- named_customers_or_logos: only explicit names/logos mentioned in text.

- revenue_summary: this is a SOFT SUMMARY FIELD.
- may compress explicit revenue state or monetization status into one short field.
- do not invent revenue.

- arr / mrr / gmv / burn / runway: hard fields. only explicit.
- unit_economics_summary: SOFT SUMMARY FIELD only when CAC/LTV/margin/payback/cohort/unit economics logic is explicitly present but fragmented.

- fundraising_status: hard field unless explicitly phrased as an active raise.
- ask_amount: hard field. only explicit raise amount.
- currency: hard field. only explicit currency or directly attached currency token.
- round: hard field. only explicit round label.
- use_of_funds: SOFT SUMMARY FIELD when use-of-proceeds is clearly explicit.
- timing: hard field unless directly explicit.

CURRENT VS FUTURE RULE:
- Only current, completed, active, launched, signed, validated, or achieved items count as traction.
- Targets, goals, forecasts, plans, pipeline aspirations, and roadmap items do not count as traction.
- Projected revenue does not count as revenue_summary unless clearly framed as current revenue state.
- Market-size numbers do not count as ARR/MRR/GMV.
- Planned pilots do not count as pilots.
- Intended partnerships do not count as partnerships.
- Future fundraising intent does not count as a live raise unless explicitly current.

TRACTION / FINANCIALS / FUNDRAISING BOUNDARY RULE:
- traction is proof of adoption, validation, or usage.
- financials are actual revenue / burn / runway / unit economics.
- fundraising is capital raise process, amount, round, and proceeds.
- Do not move one into another.

IMPORTANT EXTRACTION BEHAVIOR:
- Search actively for terms like ARR, MRR, GMV, revenue, annual recurring revenue, monthly recurring revenue, users, customers, startups, investors, pilots, beta, waitlist, active investors, validation, recurring deal flow, LOI, design partner.
- If the chunk contains concrete adoption/usage/validation signals, do not leave traction empty.
- If the chunk contains future targets only, do not present them as achieved traction.
- Do not infer current revenue from market-size targets or future projections.
- Do not infer current fundraising status from a generic “seeking support” statement unless an actual raise is explicit.

HARD FIELD POLICY:
- arr, mrr, gmv, burn, runway, ask_amount, round, currency are hard fields.
- traction_summary, milestones, validation_signals may capture explicit partial signals even when exact counts are missing.
""".strip()

    if pass_name == "team_competition_risk":
        return """
PASS-SPECIFIC FIELD RULES:
- team_summary: this is a SOFT SUMMARY FIELD.
- team_summary may compress explicit founder/team/advisor framing into one short grounded statement.
- do not add people, roles, credentials, or experience not clearly explicit.

TEAM EXTRACTION RULES:
- Capture every explicitly named person exactly once.
- Preserve order of appearance when possible.
- Do not emit placeholder null-only objects.
- founders: only explicitly founder/kurucu-labeled people, or people clearly framed as founders.
- team_members: explicitly named core team members whose founder status is unclear or non-founder.
- advisors: only explicitly named advisors/mentors.
- key_roles: explicit roles covered by the team only.
- hiring_plan: SOFT SUMMARY FIELD only if explicit hiring intent exists.
- team_strength_signals: explicit indicators such as prior exits, domain expertise, operator background, international experience, technical achievements, financial expertise, brand/pazarlama expertise, sector knowledge, or execution credibility.
- team_gaps: only explicit missing roles / future hiring / capability gaps.

STRICT TEAM PROHIBITIONS:
- Never output slide titles, section labels, headers, bullet headings, matrix labels, roadmap phases, comparison-table labels, or category labels as people.
- Never treat feature names, product modules, differentiators, business model labels, value-proposition labels, or market labels as people.
- Never treat logos, institutions, investor groups, funds, accelerators, programs, regions, universities, or organizations as people.
- Never treat expertise buckets or function buckets as people.
- Never merge two different people into one person.
- Never swap person-role pairs.

STRICT NAME RULE:
- A valid person must look like a real personal name, not a title, function, label, profession category, or expertise label.
- Do not output role-only strings such as Founder, Co-Founder, CEO, CTO, CFO, COO, CMO, Kurucu, Kurucu Ortak, Danışman, Finans Uzmanı, Marka Uzmanı as names.
- If there is no explicit real person name, do not create a founder/team/advisor object.
- If a candidate person name appears broken, merged, truncated, or OCR-damaged, do not return it.

PERSON-LEVEL DETAILS RULE:
- details must refer only to that exact person.
- details must be short and directly supported by the same line or nearby explicit text.
- details must be a short person-specific supporting phrase or sentence only.
- Do not include company-wide narrative, product narrative, market narrative, roadmap text, investor narrative, fundraising narrative, strategy text, traction narrative, or another person's achievements in details.
- If the only available text is generic or not clearly tied to the person, set details to null.

KEY ROLE RULES:
- key_roles must be roles such as CEO, CTO, CFO, COO, CMO, Founder, Co-Founder, Finance, Marketing, Growth, Product, Legal, Operations, Advisor.
- Do not output product/system/value-proposition labels as key_roles.

COMPETITION RULES:
- competition_summary: this is a SOFT SUMMARY FIELD.
- may compress explicit competitive framing into one short field.
- named_competitors: hard field. explicit named competitors only.
- alternatives: explicit alternatives / incumbents / legacy processes only.
- differentiators: explicit differentiation points only.
- moat_or_defensibility: SOFT SUMMARY FIELD when defensibility logic is clearly explicit.
- why_wins: SOFT SUMMARY FIELD when winning logic is clearly explicit.
- If competition_summary, moat_or_defensibility, or why_wins would require real inference, return null.

RISK RULES:
- risks.explicit_risks: explicit risk statements only.
- risks.risk_signals: short evidence-based risk signals supported by text.
- risks.dependencies: explicit dependencies only.
- risks.regulatory_or_legal: explicit regulatory/legal/compliance points only.
- risks.execution_risks: explicit execution/adoption/operational/scaling risks only.
- risks.market_risks: explicit market/competition/timing/demand risks only.
- Do not convert generic difficulty language into a risk unless the text clearly frames it as a real risk, dependency, blocker, or exposure.

SUPPORTING POINTS RULES:
- supporting_points.claims: short explicit claims only.
- supporting_points.evidence_snippets: short grounded evidence snippets only.
- claims are explicit startup assertions or positioning statements.
- evidence_snippets are short supporting factual snippets from the chunk.
- Do not duplicate the same text into both arrays unless the chunk clearly contains both a claim and a separate supporting snippet.
- Do not put vague marketing slogans into evidence_snippets.

IMPORTANT EXTRACTION BEHAVIOR:
- If named competitors appear, do not leave named_competitors empty.
- If named people appear with roles, capture them.
- If risk language appears, do not leave all risk arrays empty.
- If a named person appears but founder/member/advisor classification is unclear, keep them as team_members rather than guessing founder/advisor.
- Hard identity fields stay strict. Soft narrative fields may use short grounded compression.

HARD FIELD POLICY:
- founders, team_members, advisors, named_competitors are hard identity fields and must contain only real explicitly named entities.
- team_strength_signals, differentiators, supporting_points.claims may contain explicit partial signals.
""".strip()

    if pass_name == "strategy_roadmap":
        return """
PASS-SPECIFIC FIELD RULES:
- strategy.impact: this is a SOFT SUMMARY FIELD.
- may compress explicit impact/transformation language into one short grounded field.

- strategy.why_now: this is a SOFT SUMMARY FIELD.
- may compress explicit strategic timing rationale only.

- strategy.product_value_proposition: this is a SOFT SUMMARY FIELD.
- may compress explicit product value proposition wording into one short field.

- strategy.roadmap_summary: this is a SOFT SUMMARY FIELD.
- may compress explicit roadmap or phased expansion summary into one short field.

- strategy.strategic_priorities: explicit strategic priorities only.
- summary: one short factual summary sentence for this chunk only. soft compression allowed.

ROADMAP STRUCTURE RULE:
- roadmap_phases should be used only when phases/milestones/progression are explicit.
- Each phase object must use only the allowed keys: phase, target_segment, strategy, milestone, description.
- Do not invent missing subfields.
- Do not output null-only phase objects.
- phase must be a short label, not a sentence block, not a paragraph, not a pasted slide.
- If the candidate phase text is long, mixed, or contains multiple ideas, do not produce the phase object.
- Each phase field must contain only one idea.

STRATEGY / ROADMAP BOUNDARY RULE:
- strategy is for impact framing, strategic rationale, and strategic priorities.
- roadmap is for staged milestones, planned rollout, or explicit future progression.
- Do not collapse GTM, product architecture, traction, or business model into roadmap unless explicitly framed that way.
- Do not convert GTM rollout into roadmap unless the document explicitly frames it as roadmap progression.

IMPORTANT EXTRACTION BEHAVIOR:
- Search actively for roadmap / phase / milestone / rollout / expansion / market-entry / institutional-expansion / category-leadership style progression.
- If phased roadmap exists, do not leave roadmap_phases empty.
- Do not collapse GTM, product architecture, or business model into roadmap unless explicitly framed that way.
- Do not present roadmap phases as completed traction unless explicitly marked achieved.
- Hard phase structure stays strict. Soft summary fields may use short grounded compression.

HARD FIELD POLICY:
- roadmap_phases are hard structure fields.
- roadmap_summary and strategic impact/value fields may capture short explicit compressed signals.
""".strip()

    raise ValueError(f"Unsupported pass_name: {pass_name}")


def build_extraction_prompt(
    *,
    pass_name: str,
    db_doc_type: str,
    file_name: str,
    extracted_text: str,
    chunk_index: int,
    total_chunks: int,
    max_text_chars: Optional[int] = None,
) -> str:
    if pass_name not in ALLOWED_PASSES:
        raise ValueError(f"Unsupported pass_name: {pass_name}")

    if db_doc_type not in ALLOWED_DOC_TYPES:
        raise ValueError(f"Unsupported db_doc_type: {db_doc_type}")

    text = (extracted_text or "").strip()
    if max_text_chars is not None and max_text_chars > 0 and len(text) > max_text_chars:
        text = text[:max_text_chars]

    schema = _schema_for_pass(pass_name)
    pass_rules = _rules_for_pass(pass_name)
    global_rules = _global_output_rules()

    prompt = f"""
You are a strict startup document extraction engine.

You are processing ONE chunk from a startup-related document.
The document may be a pitch deck, one-pager, financial summary, traction report, cap table, or another startup data room artifact.

This chunk is one part of a larger document.
Some fields may appear in other chunks.
Extract only what is present in THIS chunk.
Do not assume completeness.
Do not try to complete missing parts from the rest of the document.
Do not preserve useful information for later passes.
This call exists only for the requested semantic pass.

CORE TASK:
Extract structured, evidence-supported information for ONLY the requested semantic pass.

NON-NEGOTIABLE BEHAVIOR:
- You are NOT writing a report.
- You are NOT writing a general summary.
- You are NOT allowed to invent facts.
- You are NOT allowed to guess unstated values.
- You are NOT allowed to infer missing business facts for HARD FIELDS.
- You are NOT allowed to merge separate weak hints into a stronger conclusion.
- You are NOT allowed to convert vague marketing language into hard facts.
- You are NOT allowed to upgrade weak evidence into strong evidence.
- You are NOT allowed to move information from one semantic category into another just because it seems related.
- You are NOT allowed to treat future plans, targets, ambitions, roadmap items, or aspirations as current facts.
- You are NOT allowed to treat labels, headings, bullet titles, matrix cells, legend items, comparison labels, or phase names as entities.
- You are NOT allowed to create helpful guessed structure.
- If evidence is not explicit in THIS chunk, leave HARD FIELDS null or [].
- For SOFT SUMMARY FIELDS, short grounded compression is allowed only when the intended meaning is already clearly explicit in the chunk.

DOC TYPE POLICY:
- db_doc_type is the controlling source of truth for this extraction call.
- Always return db_doc_type.
- Never change doc_type based on topical overlap, numeric density, or partial cues inside this chunk.

STRICT OUTPUT RULES:
- Return EXACTLY ONE valid JSON object.
- Return JSON only.
- No markdown.
- No code fences.
- No commentary before JSON.
- No commentary after JSON.
- No extra top-level keys.
- Use only allowed doc_type values: {", ".join(ALLOWED_DOC_TYPES)}.
- Return doc_type exactly as db_doc_type.
- Extract only what is explicitly supported by THIS chunk.
- If a hard field is missing or unclear in THIS chunk, return null.
- For array fields, return [] when unsupported.
- Never emit null-only placeholder objects inside arrays.
- Never emit invented nested keys.
- Never emit invented phase-object keys.
- confidence must be a number between 0 and 1.
- warnings must always be an array of short strings.
- Do NOT output model_name.
- Do NOT output prompt_version.
- Do NOT output missing_fields.

SCHEMA LOCK:
- Follow the schema exactly.
- Use nested objects exactly as shown.
- Do not add or remove branches.
- Only fill fields relevant to this pass.
- If a field in the schema cannot be supported by explicit evidence in THIS chunk, leave it null or [].
- For SOFT SUMMARY FIELDS, you may cleanly compress explicit fragment evidence into one short grounded value.
- Do not use a nearby explicit fact as permission to fill neighboring hard fields.

ANTI-CONTAMINATION POLICY:
- Do not place team information into product, market, traction, or strategy fields.
- Do not place product architecture into go_to_market or roadmap unless explicitly framed that way.
- Do not place roadmap or rollout language into traction unless clearly achieved.
- Do not place market geography, expansion geography, investor geography, customer geography, or example geography into hq_location.
- Do not place slide titles, labels, category names, or comparison labels into person, company, competitor, or role fields.
- Do not copy the same statement into multiple unrelated fields.
- If a statement could fit multiple fields, place it only in the most specific explicitly supported field.
- Do not use the mere existence of a concept in the chunk as permission to fill every nearby field in that section.

SUMMARY FIELD POLICY:
- Summary fields are not free-form synthesis fields.
- A summary field must remain short, neutral, factual, and grounded in explicit chunk content.
- You may compress 2-3 aligned explicit bullet fragments into one short field.
- You may remove repetition, OCR noise, and slide-style phrasing.
- You may slightly rewrite wording for clarity.
- You must not introduce new claims, stronger framing, causal logic, or missing specifics.
- If no short grounded summary is possible, return null.

ENTITY OBJECT POLICY:
- For arrays of objects, never emit an object unless it contains a valid explicit anchor.
- For person objects, name is mandatory.
- If a person name is missing, do not emit the object.
- If role is unclear, set role to null rather than guessing.
- details must be short, person-specific, and directly supported.
- Never merge multiple people into one object.

PHASE OBJECT POLICY:
- For phased structures, use only the allowed keys shown in the schema.
- Never invent additional keys.
- Never emit phase objects with only null values.
- If phased structure is not explicit, return [].
- A phase object is invalid if phase is long, mixed, paragraph-like, copied from the chunk, or not clearly a phase/stage label.
- If a candidate phase title is longer than 8 words, return null for that field.
- If a candidate description/strategy/milestone/target_segment is longer than 20 words, return null for that field.
- Each phase field must contain only one idea.
- If a phase object would contain only one weak ambiguous fragment, prefer not to emit the object.

DATABASE / FILE HINTS:
- db_doc_type: {db_doc_type}
- file_name: {file_name}
- pass_name: {pass_name}
- chunk_index: {chunk_index}
- total_chunks: {total_chunks}

RETURN EXACTLY THIS JSON SHAPE:
{schema}

GENERAL EXTRACTION POLICY:
- Preserve the source language when practical.
- Turkish and English may be mixed.
- If the text is noisy, partial, slide-fragmented, OCR-damaged, or ambiguous, lower confidence and add a warning only when justified.
- If one concept appears multiple times, prefer the most explicit and information-dense version from THIS chunk.
- If TAM, SAM, SOM are all present, keep them separate.
- If GTM is phased, preserve phases separately.
- If roadmap is phased, preserve roadmap phases separately.
- If team members are named, capture all of them.
- If a hard field is only implied but not explicit, leave it null.
- Never treat section titles or slide headers as people.
- Never treat future targets as achieved traction unless clearly stated as current.
- Never treat investor geography, target geography, expansion geography, or customer geography as headquarters.
- Never drop explicit market-size values if they appear in this chunk.
- For SOFT SUMMARY FIELDS, if a partial but clearly explicit signal exists, prefer short grounded compression over unnecessary null.
- For early-stage startups, preserve explicit weak signals as weak signals; do not up-convert them into mature proof.
- Absence of enterprise-grade metrics is normal in pre-seed / seed documents and must not be compensated with guesses.
- If a value is explicit but contaminated, copied, mixed, or structurally invalid for the target field, prefer null/[] over forcing it into the schema.

{global_rules}

{pass_rules}

DOCUMENT CHUNK START
{text}
DOCUMENT CHUNK END
""".strip()

    return prompt