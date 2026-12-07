/// <reference types="https://deno.land/x/supabase_functions@1.0.0/mod.ts" />

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ✅ CORS (Browser çağrıları için şart)
const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*", // prod'da istersen: https://scalevestx.com
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function envOrThrow(key: string) {
  const v = Deno.env.get(key);
  if (!v) throw new Error(`Missing env var: ${key}`);
  return v;
}

type Category = { name: string; score: number; max: number };

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

/**
 * ✅ Frontend ile UYUMLU response shape:
 * {
 *   overall: number,                 // 0-100
 *   categories: [{name, score}],     // score: 0-100
 *   _debug: {...}                    // opsiyonel
 * }
 */
function computeReadiness(input: {
  startup: { id: string; name: string | null; created_at?: string | null };
  docCount: number;
  hasPitchDeck: boolean;
  hasFinancials: boolean;
}) {
  const notes: string[] = [];

  // Kategori skorları (0-100 arası normalize)
  // max sadece overall ağırlık hesabı için.
  const categories: Category[] = [
    { name: "Takım", score: 60, max: 30 },
    { name: "Pazar", score: 55, max: 25 },
    { name: "Traction", score: 40, max: 20 },
    { name: "Finansal", score: 45, max: 25 },
  ];

  if (input.hasPitchDeck) {
    const c = categories.find((x) => x.name === "Pazar");
    if (c) c.score += 10;
  } else {
    notes.push("Pitch deck yok / tespit edilemedi.");
  }

  if (input.hasFinancials) {
    const c = categories.find((x) => x.name === "Finansal");
    if (c) c.score += 15;
  } else {
    notes.push("Finansal doküman yok / tespit edilemedi.");
  }

  if (input.docCount >= 3) {
    const c = categories.find((x) => x.name === "Traction");
    if (c) c.score += 10;
  } else if (input.docCount === 0) {
    notes.push("Data room boş görünüyor.");
    const c = categories.find((x) => x.name === "Traction");
    if (c) c.score -= 10;
  }

  // Normalize clamp
  for (const c of categories) c.score = clamp(c.score, 0, 100);

  // Overall (ağırlıklı toplam) -> 0-100
  const totalMax = categories.reduce((s, c) => s + c.max, 0); // 100 olmalı
  const totalScore = Math.round(
    categories.reduce((s, c) => s + (c.score / 100) * c.max, 0),
  );
  const overall = clamp(totalScore, 0, totalMax);

  // Gate mantığı (örnek)
  const blocked = !input.hasPitchDeck || !input.hasFinancials;
  const gateReason = blocked
    ? "Admin onayına göndermek için Pre-Seed hard gate geçilmeli (Pitch Deck + Finansal)."
    : null;

  return {
    // ✅ Frontend beklediği alanlar
    overall,
    categories: categories.map((c) => ({ name: c.name, score: c.score })),

    // ✅ debug (istersen UI’da göstermezsin)
    _debug: {
      startup_id: input.startup.id,
      startup_name: input.startup.name,
      blocked,
      gate_reason: gateReason,
      notes,
      weights: categories.map((c) => ({ name: c.name, max: c.max })),
      meta: {
        doc_count: input.docCount,
        has_pitch_deck: input.hasPitchDeck,
        has_financials: input.hasFinancials,
        version: "svx-readiness-v1",
      },
    },
  };
}

function labelFromScore(score: number | null) {
  if (score == null) return null;
  if (score >= 80) return "Ready";
  if (score >= 60) return "Promising";
  if (score >= 40) return "Early";
  return "Not Ready";
}

Deno.serve(async (req) => {
  // ✅ Preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  try {
    const SUPABASE_URL = envOrThrow("SVX_SUPABASE_URL");
    const SERVICE_ROLE = envOrThrow("SVX_SERVICE_ROLE_KEY");

    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE, {
      auth: { persistSession: false },
    });

    // Body parse (net hata mesajı)
    let body: any;
    try {
      body = await req.json();
    } catch {
      return jsonResponse(
        { error: "invalid_json", message: "Request body JSON olmalı." },
        400,
      );
    }

    // startup_id kabul (opsiyonel: startupId desteği)
    const startup_id = body?.startup_id ?? body?.startupId;
    if (!startup_id || typeof startup_id !== "string") {
      return jsonResponse({ error: "startup_id_required" }, 400);
    }

    // 1) Startup
    const { data: startup, error: sErr } = await supabase
      .from("startups")
      .select("id,name,created_at")
      .eq("id", startup_id)
      .maybeSingle();

    if (sErr) return jsonResponse({ error: "db_error", detail: sErr.message }, 500);
    if (!startup) return jsonResponse({ error: "startup_not_found" }, 404);

    // 2) Dokümanlar
    const { data: docs, error: dErr } = await supabase
      .from("startup_documents")
      .select("id,doc_type")
      .eq("startup_id", startup_id);

    if (dErr) return jsonResponse({ error: "db_error", detail: dErr.message }, 500);

    const docCount = docs?.length ?? 0;
    const hasPitchDeck = (docs ?? []).some((d: any) => d?.doc_type === "pitch_deck");
    const hasFinancials = (docs ?? []).some((d: any) => d?.doc_type === "financial");

    // 3) Compute
    const result = computeReadiness({
      startup,
      docCount,
      hasPitchDeck,
      hasFinancials,
    });

    // 4) ✅ DB'ye snapshot yaz (startup_preseed_readiness)
    //    (DB yazılamazsa UI skorunu yine döndürüyoruz)
    try {
      const readiness_score = typeof result?.overall === "number" ? result.overall : null;
      const readiness_label = labelFromScore(readiness_score);

      const { error: upErr } = await supabase
        .from("startup_preseed_readiness")
        .upsert(
          {
            startup_id,
            readiness_score,
            readiness_label,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "startup_id" },
        );

      if (upErr) {
        console.error("startup_preseed_readiness upsert error:", upErr);
      }
    } catch (e) {
      console.error("startup_preseed_readiness write exception:", e);
    }

    return jsonResponse(result, 200);
  } catch (err: any) {
    console.error("compute-startup-readiness error:", err);
    return jsonResponse(
      { error: "internal_error", message: String(err?.message ?? err) },
      500,
    );
  }
});