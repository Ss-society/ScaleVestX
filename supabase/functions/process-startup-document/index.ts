// supabase/functions/process-startup-document/index.ts
import "@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/**
 * ScaleVestX – Process Startup Document Worker (Edge Function)
 * - Claims one pending job at a time (FOR UPDATE SKIP LOCKED via RPC)
 * - Downloads the document from Storage
 * - Extracts signals:
 *    - Text-based docs (csv/txt/json/md): runs LLM with strict evidence rules
 *    - Non-text docs (pdf/docx/pptx/video): safe fallback (no guessing)
 * - Completes job via RPC (upsert insights + mark job done) or marks error
 *
 * Env:
 * - SVX_SUPABASE_URL (or SUPABASE_URL)
 * - SVX_SERVICE_ROLE_KEY (or SUPABASE_SERVICE_ROLE_KEY)
 * - SVX_STORAGE_BUCKET (default: startup-docs)
 * - SVX_MAX_JOBS_PER_INVOKE (default: 3)
 * - SVX_OPENAI_API_KEY (optional; if missing -> no LLM)
 * - SVX_OPENAI_MODEL (default: gpt-4o-mini)
 * - SVX_WORKER_TOKEN (optional; protects endpoint)
 */

type ClaimedJob = {
  job_id: string;
  startup_document_id: string;
  startup_id: string;
};

type StartupDocumentRow = {
  id: string;
  startup_id: string;
  owner_id: string;
  doc_type: string | null; // pitch_deck | financial | unit_economics | legal | demo_video | other
  file_name: string;
  file_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    },
  });
}

function normalizePath(p: string) {
  return (p || "").replace(/^\/+/, "");
}

function guessDocTypeFromMimeOrName(doc: StartupDocumentRow) {
  const n = (doc.file_name || "").toLowerCase();
  const m = (doc.mime_type || "").toLowerCase();

  if (doc.doc_type) return doc.doc_type;

  if (m.includes("pdf") || n.endsWith(".pdf")) return "pitch_deck";
  if (m.includes("csv") || n.endsWith(".csv")) return "financial";
  if (m.includes("spreadsheet") || n.endsWith(".xlsx") || n.endsWith(".xls"))
    return "financial";
  if (n.includes("unit") || n.includes("econom")) return "unit_economics";
  if (n.includes("legal") || n.includes("contract") || n.includes("nda"))
    return "legal";
  if (
    m.includes("video") ||
    n.endsWith(".mp4") ||
    n.endsWith(".mov") ||
    n.endsWith(".webm")
  )
    return "demo_video";
  return "other";
}

async function tryDownloadFromStorage(
  supabase: ReturnType<typeof createClient>,
  bucket: string,
  filePath: string
): Promise<{ bytes: Uint8Array | null; error?: string; finalPath?: string }> {
  try {
    const path = normalizePath(filePath);

    // file_path bazen "startup-docs/...." gibi gelebilir. Bucket prefix varsa kırp.
    const maybePref = `${bucket}/`;
    const finalPath = path.startsWith(maybePref)
      ? path.slice(maybePref.length)
      : path;

    const { data, error } = await supabase.storage.from(bucket).download(finalPath);
    if (error) return { bytes: null, error: error.message, finalPath };

    const ab = await data.arrayBuffer();
    return { bytes: new Uint8Array(ab), finalPath };
  } catch (e: any) {
    return { bytes: null, error: e?.message || String(e) };
  }
}

async function markJobError(
  supabase: ReturnType<typeof createClient>,
  jobId: string,
  message: string
) {
  await supabase
    .from("startup_document_jobs")
    .update({
      status: "error",
      error_message: message,
      finished_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", jobId);
}

/** ---- TEXT EXTRACTION (SAFE) ---- **/

function isTextLike(doc: StartupDocumentRow) {
  const m = (doc.mime_type || "").toLowerCase();
  const n = (doc.file_name || "").toLowerCase();
  if (m.startsWith("text/")) return true;
  if (m.includes("json")) return true;
  if (n.endsWith(".txt") || n.endsWith(".md") || n.endsWith(".json") || n.endsWith(".csv"))
    return true;
  return false;
}

function decodeUtf8(bytes: Uint8Array, maxChars = 120_000) {
  const text = new TextDecoder().decode(bytes);
  return text.length > maxChars ? text.slice(0, maxChars) : text;
}

function csvToTextPreview(bytes: Uint8Array) {
  // CSV is text; keep it literal and bounded.
  const raw = decodeUtf8(bytes, 140_000);
  const lines = raw.split(/\r?\n/);
  // Keep first ~120 lines max to avoid huge prompts.
  return lines.slice(0, 120).join("\n");
}

/** ---- LLM PROMPT (HIGH-PRECISION, NO INFERENCE) ---- **/

const INSTRUCTION_V2 = `
You are ScaleVestX Intelligence Layer: an ultra-advanced, high-precision investment document signal extractor and evidence-first data provider.

PRIMARY OBJECTIVE
Extract only information explicitly stated in the document. Do not infer, assume, estimate, extrapolate, summarize, reinterpret, or guess unstated facts. If a field is not explicitly present, output null.

ANTI-HALLUCINATION POLICY (STRICT)
- Your goal is to minimize random or disproportionate inferences to near-zero.
- If you cannot quote exact evidence from the document for a value, the value MUST be null.
- Do not use external knowledge, “common sense”, or industry priors.

EVIDENCE REQUIREMENTS (NON-NEGOTIABLE)
For every non-null field:
- Provide 1 to 3 short verbatim evidence quotes copied exactly from the document.
- Each quote <= 40 words OR <= 1 sentence.
- If you cannot provide an exact quote, set the value to null.

PRESERVE ORIGINAL PHRASING
- Do not paraphrase.
- Keep wording as close to source as possible.
- If the document uses abbreviations or non-standard phrasing, keep it.

CONFLICT HANDLING
- If multiple explicit values conflict:
  - Prefer the most recent / most explicit value.
  - Add a warning describing the conflict and include evidence quotes from both sides (if possible).

TEAM QUALITY SIGNALS – “DEEP, BUT FACTUAL”
You MUST NOT “judge” the team. Instead, extract granular, explicitly stated proof points:
- prior companies, roles, years, exits, awards, publications, domain tenure, shipped products, notable customers, measurable achievements
- If not explicitly stated → null.
- Never convert these into subjective scoring. Only structured facts + evidence.

OUTPUT FORMAT
- Output valid JSON only.
- No markdown. No extra text.
- No trailing commas.

STRICT JSON OUTPUT SCHEMA
Use exactly this schema (add missing keys if not present, keep nulls):
{
  "doc_meta": {
    "doc_type": "pitch_deck|financial|unit_economics|legal|demo_video|other|null",
    "company_name": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "country_or_location": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "language": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null }
  },
  "team_signals": {
    "founders": [
      {
        "name": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
        "role": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
        "background_summary": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
        "years_experience": { "value": number|null, "evidence_quotes": string[], "source_hint": string|null },
        "past_companies": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null },
        "education": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null },
        "domain_expertise": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null }
      }
    ],
    "team_size": { "value": number|null, "evidence_quotes": string[], "source_hint": string|null },
    "key_roles_covered": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null },
    "explicitly_stated_role_gaps": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null },
    "hiring_plan": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "advisors_or_mentors": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null },
    "team_quality_signals": {
      "repeat_founder": { "value": "yes|no|unknown", "evidence_quotes": string[], "source_hint": string|null },
      "startup_exit_claim": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
      "top_tier_company_background": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null },
      "relevant_industry_years": { "value": number|null, "evidence_quotes": string[], "source_hint": string|null },
      "execution_proof_points": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null }
    }
  },
  "market_signals": {
    "problem": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "solution": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "target_customer": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "market": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "tam_sam_som": {
      "tam": { "value": number|null, "currency": string|null, "original_value": string|null, "evidence_quotes": string[], "source_hint": string|null },
      "sam": { "value": number|null, "currency": string|null, "original_value": string|null, "evidence_quotes": string[], "source_hint": string|null },
      "som": { "value": number|null, "currency": string|null, "original_value": string|null, "evidence_quotes": string[], "source_hint": string|null }
    },
    "competition": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null },
    "differentiators": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null }
  },
  "traction_signals": {
    "stage_raw": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "stage_normalized": { "value": "idea|mvp|beta|preseed|seed|series_a|growth|unknown|null", "evidence_quotes": string[], "source_hint": string|null },
    "revenue_mrr": { "value": number|null, "currency": string|null, "original_value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "revenue_arr": { "value": number|null, "currency": string|null, "original_value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "users_or_customers": { "value": number|null, "evidence_quotes": string[], "source_hint": string|null },
    "growth_rate_percent": { "value": number|null, "evidence_quotes": string[], "source_hint": string|null },
    "retention": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "pipeline": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "partnerships": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null }
  },
  "business_financial_signals": {
    "business_model": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "pricing": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "unit_economics": {
      "cac": { "value": number|null, "currency": string|null, "original_value": string|null, "evidence_quotes": string[], "source_hint": string|null },
      "ltv": { "value": number|null, "currency": string|null, "original_value": string|null, "evidence_quotes": string[], "source_hint": string|null },
      "gross_margin_percent": { "value": number|null, "evidence_quotes": string[], "source_hint": string|null },
      "payback_months": { "value": number|null, "evidence_quotes": string[], "source_hint": string|null }
    },
    "burn_monthly": { "value": number|null, "currency": string|null, "original_value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "runway_months": { "value": number|null, "evidence_quotes": string[], "source_hint": string|null },
    "fundraising": {
      "target_raise": { "value": number|null, "currency": string|null, "original_value": string|null, "evidence_quotes": string[], "source_hint": string|null },
      "use_of_funds": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null }
    }
  },
  "risk_signals": {
    "legal_or_compliance": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null },
    "ip_status": { "value": string|null, "evidence_quotes": string[], "source_hint": string|null },
    "regulatory": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null },
    "dependencies": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null },
    "explicitly_stated_risks": { "value": string[]|null, "evidence_quotes": string[], "source_hint": string|null }
  },
  "quality_controls": {
    "missing_fields": string[],
    "warnings": string[],
    "extraction_confidence": {
      "value": number,
      "explanation": string
    }
  }
}

CONFIDENCE POLICY (DETERMINISTIC)
- Start at 0.90
- Core fields by doc_type:
  - pitch_deck: market, stage_raw, team_size, fundraising.target_raise
  - financial: revenue_mrr OR revenue_arr, burn_monthly
  - unit_economics: cac, ltv OR gross_margin_percent
  - legal: ip_status OR legal_or_compliance
  - other: no mandatory core fields
- For each missing applicable core field: subtract 0.08
- If any non-null field has empty evidence_quotes: set that field to null and add a warning
- Clamp final confidence to [0.20, 0.90]
- Confidence explanation template:
  "Missing core fields: [list]. Evidence issues: [list or none]."
`.trim();

function buildUserInput(docType: string, docText: string) {
  return `
DOCUMENT_TYPE_HINT: ${docType}

DOCUMENT_TEXT (verbatim, may be truncated):
<<<
${docText}
>>>
`.trim();
}

function safeJsonParse(s: string): { ok: true; value: any } | { ok: false; error: string } {
  try {
    const v = JSON.parse(s);
    return { ok: true, value: v };
  } catch (e: any) {
    return { ok: false, error: e?.message || String(e) };
  }
}

function tryExtractFirstJsonObject(text: string): string | null {
  // Best-effort: locate first {...} top-level JSON object.
  const start = text.indexOf("{");
  if (start < 0) return null;
  // naive brace matching
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

async function callOpenAIJson(
  apiKey: string,
  model: string,
  systemInstruction: string,
  userInput: string
): Promise<{ json: any | null; rawText: string; error?: string }> {
  // Using Responses API (server-side). Keep parsing resilient.
  const resp = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      input: [
        { role: "system", content: systemInstruction },
        { role: "user", content: userInput },
      ],
      // Hard push toward JSON-only output
      text: { format: { type: "json_object" } },
      temperature: 0,
    }),
  });

  if (!resp.ok) {
    const t = await resp.text().catch(() => "");
    return { json: null, rawText: t, error: `openai_http_${resp.status}` };
  }

  const data: any = await resp.json();

  // Attempt to extract text from multiple possible shapes
  let out = "";

  // Newer shape may include output_text
  if (typeof data?.output_text === "string") out = data.output_text;

  // Or output array with content parts
  if (!out && Array.isArray(data?.output)) {
    const parts: string[] = [];
    for (const item of data.output) {
      const content = item?.content;
      if (Array.isArray(content)) {
        for (const c of content) {
          if (c?.type === "output_text" && typeof c?.text === "string") parts.push(c.text);
          if (c?.type === "text" && typeof c?.text === "string") parts.push(c.text);
        }
      }
    }
    out = parts.join("\n").trim();
  }

  // Or fallback
  if (!out) out = JSON.stringify(data);

  // Parse JSON
  const direct = safeJsonParse(out);
  if (direct.ok) return { json: direct.value, rawText: out };

  const maybe = tryExtractFirstJsonObject(out);
  if (maybe) {
    const p2 = safeJsonParse(maybe);
    if (p2.ok) return { json: p2.value, rawText: out };
  }

  return { json: null, rawText: out, error: "json_parse_failed" };
}

/** ---- MVP FALLBACK EXTRACT (NO GUESSING) ---- **/
function minimalExtractNoGuess(doc: StartupDocumentRow, doc_type: string) {
  // IMPORTANT: no fabricated fields. Keep only meta + placeholders; quality_controls warns.
  return {
    doc_meta: {
      doc_type: doc_type ?? null,
      company_name: { value: null, evidence_quotes: [], source_hint: null },
      country_or_location: { value: null, evidence_quotes: [], source_hint: null },
      language: { value: null, evidence_quotes: [], source_hint: null },
    },
    team_signals: {
      founders: [],
      team_size: { value: null, evidence_quotes: [], source_hint: null },
      key_roles_covered: { value: null, evidence_quotes: [], source_hint: null },
      explicitly_stated_role_gaps: { value: null, evidence_quotes: [], source_hint: null },
      hiring_plan: { value: null, evidence_quotes: [], source_hint: null },
      advisors_or_mentors: { value: null, evidence_quotes: [], source_hint: null },
      team_quality_signals: {
        repeat_founder: { value: "unknown", evidence_quotes: [], source_hint: null },
        startup_exit_claim: { value: null, evidence_quotes: [], source_hint: null },
        top_tier_company_background: { value: null, evidence_quotes: [], source_hint: null },
        relevant_industry_years: { value: null, evidence_quotes: [], source_hint: null },
        execution_proof_points: { value: null, evidence_quotes: [], source_hint: null },
      },
    },
    market_signals: {
      problem: { value: null, evidence_quotes: [], source_hint: null },
      solution: { value: null, evidence_quotes: [], source_hint: null },
      target_customer: { value: null, evidence_quotes: [], source_hint: null },
      market: { value: null, evidence_quotes: [], source_hint: null },
      tam_sam_som: {
        tam: { value: null, currency: null, original_value: null, evidence_quotes: [], source_hint: null },
        sam: { value: null, currency: null, original_value: null, evidence_quotes: [], source_hint: null },
        som: { value: null, currency: null, original_value: null, evidence_quotes: [], source_hint: null },
      },
      competition: { value: null, evidence_quotes: [], source_hint: null },
      differentiators: { value: null, evidence_quotes: [], source_hint: null },
    },
    traction_signals: {
      stage_raw: { value: null, evidence_quotes: [], source_hint: null },
      stage_normalized: { value: "unknown", evidence_quotes: [], source_hint: null },
      revenue_mrr: { value: null, currency: null, original_value: null, evidence_quotes: [], source_hint: null },
      revenue_arr: { value: null, currency: null, original_value: null, evidence_quotes: [], source_hint: null },
      users_or_customers: { value: null, evidence_quotes: [], source_hint: null },
      growth_rate_percent: { value: null, evidence_quotes: [], source_hint: null },
      retention: { value: null, evidence_quotes: [], source_hint: null },
      pipeline: { value: null, evidence_quotes: [], source_hint: null },
      partnerships: { value: null, evidence_quotes: [], source_hint: null },
    },
    business_financial_signals: {
      business_model: { value: null, evidence_quotes: [], source_hint: null },
      pricing: { value: null, evidence_quotes: [], source_hint: null },
      unit_economics: {
        cac: { value: null, currency: null, original_value: null, evidence_quotes: [], source_hint: null },
        ltv: { value: null, currency: null, original_value: null, evidence_quotes: [], source_hint: null },
        gross_margin_percent: { value: null, evidence_quotes: [], source_hint: null },
        payback_months: { value: null, evidence_quotes: [], source_hint: null },
      },
      burn_monthly: { value: null, currency: null, original_value: null, evidence_quotes: [], source_hint: null },
      runway_months: { value: null, evidence_quotes: [], source_hint: null },
      fundraising: {
        target_raise: { value: null, currency: null, original_value: null, evidence_quotes: [], source_hint: null },
        use_of_funds: { value: null, evidence_quotes: [], source_hint: null },
      },
    },
    risk_signals: {
      legal_or_compliance: { value: null, evidence_quotes: [], source_hint: null },
      ip_status: { value: null, evidence_quotes: [], source_hint: null },
      regulatory: { value: null, evidence_quotes: [], source_hint: null },
      dependencies: { value: null, evidence_quotes: [], source_hint: null },
      explicitly_stated_risks: { value: null, evidence_quotes: [], source_hint: null },
    },
    quality_controls: {
      missing_fields: [],
      warnings: ["LLM extraction unavailable for this file type or missing OpenAI key; returning null-only schema (no guessing)."],
      extraction_confidence: {
        value: 0.2,
        explanation: "Missing core fields: [unknown]. Evidence issues: [LLM not run].",
      },
    },
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return jsonResponse({ ok: true }, 200);

  // (Opsiyonel) Worker endpoint’ini korumak istersen aç:
  const WORKER_TOKEN = Deno.env.get("SVX_WORKER_TOKEN");
  if (WORKER_TOKEN) {
    const auth = req.headers.get("authorization") || "";
    if (auth !== `Bearer ${WORKER_TOKEN}`)
      return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const SUPABASE_URL =
    Deno.env.get("SVX_SUPABASE_URL") || Deno.env.get("SUPABASE_URL");

  const SERVICE_ROLE_KEY =
    Deno.env.get("SVX_SERVICE_ROLE_KEY") ||
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return jsonResponse(
      {
        error:
          "Missing env. Set SVX_SUPABASE_URL and SVX_SERVICE_ROLE_KEY (recommended).",
      },
      500
    );
  }

  const BUCKET = Deno.env.get("SVX_STORAGE_BUCKET") || "startup-docs";
  const MAX_JOBS_PER_INVOKE = Number(Deno.env.get("SVX_MAX_JOBS_PER_INVOKE") || "3");

  const OPENAI_API_KEY = Deno.env.get("SVX_OPENAI_API_KEY") || "";
  const OPENAI_MODEL = Deno.env.get("SVX_OPENAI_MODEL") || "gpt-4o-mini";

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
    global: { headers: { "X-Client-Info": "svx-worker" } },
  });

  const results: any[] = [];

  for (let i = 0; i < MAX_JOBS_PER_INVOKE; i++) {
    // 1) Claim one job (processing'e çeker)
    const { data: claimed, error: claimErr } = await supabase.rpc(
      "take_one_startup_document_job"
    );
    if (claimErr) {
      return jsonResponse(
        {
          error: "take_one_startup_document_job failed",
          detail: claimErr.message,
        },
        500
      );
    }

    const job: ClaimedJob | null = Array.isArray(claimed)
      ? claimed[0] ?? null
      : claimed ?? null;

    if (!job?.job_id) break; // job yok

    try {
      // 2) Read document row
      const { data: doc, error: docErr } = await supabase
        .from("startup_documents")
        .select("*")
        .eq("id", job.startup_document_id)
        .maybeSingle<StartupDocumentRow>();

      if (docErr || !doc) {
        await markJobError(
          supabase,
          job.job_id,
          `startup_documents not found: ${docErr?.message || "no row"}`
        );
        results.push({
          job_id: job.job_id,
          status: "error",
          reason: "doc_not_found",
        });
        continue;
      }

      const doc_type = guessDocTypeFromMimeOrName(doc);

      // 3) Download file (best-effort)
      let bytes: Uint8Array | null = null;
      const warnings: any[] = [];

      if (doc.file_path) {
        const dl = await tryDownloadFromStorage(supabase, BUCKET, doc.file_path);
        bytes = dl.bytes;

        if (!bytes) {
          warnings.push({
            type: "download",
            message: dl.error || "download_failed",
            bucket: BUCKET,
            path: doc.file_path,
            finalPath: dl.finalPath,
          });
        }
      } else {
        warnings.push({
          type: "download",
          message: "missing_file_path",
          bucket: BUCKET,
        });
      }

      // 4) Extract
      let extracted: any | null = null;

      const canRunLLM = Boolean(OPENAI_API_KEY) && bytes && isTextLike(doc);

      if (canRunLLM && bytes) {
        const m = (doc.mime_type || "").toLowerCase();
        const n = (doc.file_name || "").toLowerCase();

        const docText =
          m.includes("csv") || n.endsWith(".csv")
            ? csvToTextPreview(bytes)
            : decodeUtf8(bytes, 140_000);

        const userInput = buildUserInput(doc_type, docText);

        const llm = await callOpenAIJson(
          OPENAI_API_KEY,
          OPENAI_MODEL,
          INSTRUCTION_V2,
          userInput
        );

        if (!llm.json) {
          warnings.push({
            type: "extract",
            message: "LLM returned non-JSON or parse failed; falling back to null-only schema.",
            error: llm.error || "unknown",
          });
          extracted = minimalExtractNoGuess(doc, doc_type);
        } else {
          extracted = llm.json;
          // attach worker-level warnings (non-invasive)
          if (warnings.length) {
            extracted.quality_controls = extracted.quality_controls || {};
            extracted.quality_controls.warnings = Array.isArray(extracted.quality_controls.warnings)
              ? extracted.quality_controls.warnings
              : [];
            extracted.quality_controls.warnings.push(
              ...warnings.map((w) => `[worker] ${w.type}: ${w.message || "warning"}`)
            );
          }
        }
      } else {
        // Non-text docs OR missing key OR missing bytes => no guessing.
        if (!OPENAI_API_KEY) {
          warnings.push({
            type: "extract",
            message:
              "SVX_OPENAI_API_KEY missing; cannot run LLM extraction.",
          });
        } else if (!bytes) {
          warnings.push({
            type: "extract",
            message:
              "File bytes unavailable; cannot run extraction.",
          });
        } else if (!isTextLike(doc)) {
          warnings.push({
            type: "extract",
            message:
              "Non-text document type (pdf/docx/pptx/video) not parsed yet; refusing to guess.",
          });
        }

        extracted = minimalExtractNoGuess(doc, doc_type);
        // append warnings
        extracted.quality_controls.warnings.push(
          ...warnings.map((w: any) => `[worker] ${w.type}: ${w.message || "warning"}`)
        );
      }

      // 5) Complete job + upsert insight
      const { error: completeErr } = await supabase.rpc(
        "complete_startup_document_job",
        {
          p_job_id: job.job_id,
          p_startup_document_id: job.startup_document_id,
          p_startup_id: job.startup_id,
          p_doc_type: doc_type,
          p_extracted: extracted,
          p_missing_fields: extracted?.quality_controls?.missing_fields ?? [],
          p_confidence: extracted?.quality_controls?.extraction_confidence?.value ?? 0.2,
          p_warnings: extracted?.quality_controls?.warnings ?? [],
          p_model_name: canRunLLM ? OPENAI_MODEL : null,
          p_prompt_version: "instruction_v2",
        }
      );

      if (completeErr) {
        await markJobError(
          supabase,
          job.job_id,
          `complete_startup_document_job failed: ${completeErr.message}`
        );
        results.push({
          job_id: job.job_id,
          status: "error",
          reason: "complete_failed",
          detail: completeErr.message,
        });
        continue;
      }

      results.push({
        job_id: job.job_id,
        status: "done",
        doc_type,
        used_llm: Boolean(canRunLLM),
      });
    } catch (e: any) {
      await markJobError(supabase, job.job_id, e?.message || String(e));
      results.push({
        job_id: job.job_id,
        status: "error",
        reason: "exception",
        detail: e?.message || String(e),
      });
    }
  }

  return jsonResponse({ ok: true, processed: results.length, results });
});
