// src/components/admin/AdminStartupReviewPage.tsx
import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import { adminReviewStartup } from "../../lib/adminGate";

type StartupRow = {
  id: string;
  name: string;
  website: string | null;
  sector: string | null;
  stage: string | null;
  visibility_status: string;
  visibility_updated_at: string;
  visibility_reason?: string | null;
};

type DocRow = {
  id: string;
  startup_id: string;
  doc_type: string;
  file_name: string;
  file_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
};

type InsightRow = {
  id: string;
  startup_id: string;
  startup_document_id: string;
  doc_type: string | null;
  extracted: any;
  missing_fields: any;
  confidence: number | null;
  warnings: any;
  created_at: string;
};

type ReviewEventRow = {
  id: string;
  created_at: string;
  startup_id: string;
  actor_user_id: string;
  action: string;
  from_status: string | null;
  to_status: string;
  notes: string | null;
  is_override: boolean;
  decision_type: string;
  dataroom_score: number | null;
  confidence: number | null;
};

type TabKey = "review_pending" | "changes_requested" | "approved" | "rejected";

/** ---------- Gatekeeper scoring helpers ---------- */
function normType(s: string) {
  return (s || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_")
    .replace(/-+/g, "_");
}

function classifyDocType(raw: string) {
  const t = normType(raw);

  if (["pitch", "deck", "pitchdeck", "pitch_deck"].includes(t)) return "pitch_deck";

  if (
    [
      "financial",
      "financials",
      "finance",
      "fin",
      "pnl",
      "profit_loss",
      "income_statement",
      "balance_sheet",
      "cashflow",
      "cash_flow",
      "budget",
      "forecast",
      "projection",
    ].includes(t)
  )
    return "financial";

  if (
    [
      "metrics",
      "kpi",
      "traction",
      "growth",
      "mrr",
      "arr",
      "dashboard",
      "analytics",
      "cohort",
    ].includes(t)
  )
    return "traction_proof";

  if (["legal", "terms", "contracts", "agreement", "nda", "incorporation"].includes(t))
    return "legal";

  if (["demo", "demo_video", "product_demo", "video"].includes(t)) return "demo";

  if (["cap_table", "captable", "cap", "table"].includes(t)) return "cap_table";
  if (["unit_economics", "unit", "economics", "ltv_cac", "ltv", "cac"].includes(t))
    return "unit_economics";
  if (["gtm", "go_to_market", "go2market", "market_plan"].includes(t)) return "gtm";
  if (["roadmap", "product_roadmap"].includes(t)) return "roadmap";
  if (["customer_pipeline", "pipeline", "loi", "po", "invoice"].includes(t)) return "pipeline";

  return "other";
}

function prettyDocLabel(raw: string) {
  const c = classifyDocType(raw);
  const map: Record<string, string> = {
    pitch_deck: "Pitch Deck",
    financial: "Financials",
    traction_proof: "Traction Proof",
    legal: "Legal",
    demo: "Demo Video",
    cap_table: "Cap Table",
    unit_economics: "Unit Economics",
    gtm: "Go-To-Market",
    roadmap: "Product Roadmap",
    pipeline: "Customer Pipeline",
    other: "Other",
  };
  return map[c] ?? raw;
}

function calcDataRoomScore(docs: { doc_type: string }[]) {
  // Gatekeeper: pitch + financial required
  const W_PITCH = 25;
  const W_FIN = 45;
  const W_TRACTION = 15;
  const W_LEGAL = 10;
  const W_DEMO = 5;

  const BONUS_MAX = 10;
  const BONUS_PER_CATEGORY = 2;

  const classes = (docs ?? []).map((d) => classifyDocType(d.doc_type));
  const has = (k: string) => classes.includes(k);

  const hasPitch = has("pitch_deck");
  const hasFinancial = has("financial");
  const hasTraction = has("traction_proof");
  const hasLegal = has("legal");
  const hasDemo = has("demo");

  const blockers: string[] = [];
  if (!hasPitch) blockers.push("Missing pitch deck");
  if (!hasFinancial) blockers.push("Missing financials");

  let score = 0;
  if (hasPitch) score += W_PITCH;
  if (hasFinancial) score += W_FIN;
  if (hasTraction) score += W_TRACTION;
  if (hasLegal) score += W_LEGAL;
  if (hasDemo) score += W_DEMO;

  const bonusCats = new Set<string>();
  for (const c of classes) {
    if (["cap_table", "unit_economics", "gtm", "roadmap", "pipeline"].includes(c)) {
      bonusCats.add(c);
    }
  }
  const bonus = Math.min(BONUS_MAX, bonusCats.size * BONUS_PER_CATEGORY);
  score += bonus;

  score = Math.min(100, score);

  return { score, blockers, bonusCategories: Array.from(bonusCats) };
}

function badgeForStatus(status: string) {
  switch (status) {
    case "review_pending":
      return { text: "Beklemede", cls: "border-amber-400/30 bg-amber-400/10 text-amber-100" };
    case "changes_requested":
      return { text: "Duzeltme istendi", cls: "border-rose-400/30 bg-rose-400/10 text-rose-100" };
    case "approved":
      return { text: "Onaylandi", cls: "border-emerald-400/30 bg-emerald-400/10 text-emerald-100" };
    case "rejected":
      return { text: "Reddedildi", cls: "border-slate-400/30 bg-slate-400/10 text-slate-200" };
    default:
      return { text: status, cls: "border-white/10 bg-white/5 text-white/70" };
  }
}

function fmtAge(ts: string) {
  const t = new Date(ts).getTime();
  const now = Date.now();
  const ms = Math.max(0, now - t);
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins} dk`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 48) return `${hrs} sa`;
  const days = Math.floor(hrs / 24);
  return `${days} gun`;
}
/** ---------- end helpers ---------- */

export default function AdminStartupReviewPage() {
  const [rows, setRows] = useState<StartupRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [overrideOkById, setOverrideOkById] = useState<Record<string, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [docsByStartup, setDocsByStartup] = useState<Record<string, DocRow[]>>({});
  const [insightByStartup, setInsightByStartup] = useState<Record<string, InsightRow | null>>({});

  const [tab, setTab] = useState<TabKey>("review_pending");

  // ✅ Bulk selection
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const selectedInTab = useMemo(() => {
    const ids = rows.filter((r) => r.visibility_status === tab).map((r) => r.id);
    return ids.filter((id) => !!selectedIds[id]);
  }, [rows, tab, selectedIds]);

  // ✅ Metrics from events
  const [recentEvents, setRecentEvents] = useState<ReviewEventRow[]>([]);

  const filtered = useMemo(() => rows.filter((r) => r.visibility_status === tab), [rows, tab]);

  const counts = useMemo(() => {
    const c: Record<TabKey, number> = {
      review_pending: 0,
      changes_requested: 0,
      approved: 0,
      rejected: 0,
    };
    rows.forEach((r) => {
      const k = r.visibility_status as TabKey;
      if (c[k] !== undefined) c[k] += 1;
    });
    return c;
  }, [rows]);

  const queueMetrics = useMemo(() => {
    const list = rows.filter((r) => r.visibility_status === "review_pending");
    if (list.length === 0) return { avgHours: 0, oldestAge: "—" };

    const now = Date.now();
    const ages = list.map((r) => Math.max(0, now - new Date(r.visibility_updated_at).getTime()));
    const avgMs = ages.reduce((a, b) => a + b, 0) / ages.length;

    const oldestMs = Math.max(...ages);

    const avgHours = Math.round((avgMs / 3600000) * 10) / 10;
    const oldestAge = fmtAge(new Date(now - oldestMs).toISOString());

    return { avgHours, oldestAge };
  }, [rows]);

  const adminThroughput = useMemo(() => {
    // last 24h quick throughput from events
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const last24 = recentEvents.filter((e) => new Date(e.created_at).getTime() >= cutoff);
    const map: Record<string, number> = {};
    last24.forEach((e) => {
      map[e.actor_user_id] = (map[e.actor_user_id] || 0) + 1;
    });
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return entries;
  }, [recentEvents]);

  async function load() {
    setLoading(true);
    setErrorMsg(null);

    const { data, error } = await supabase
      .from("startups")
      .select(
        "id,name,website,sector,stage,visibility_status,visibility_updated_at,visibility_reason"
      )
      .in("visibility_status", ["review_pending", "changes_requested", "approved", "rejected"])
      .order("visibility_updated_at", { ascending: false });

    if (error) {
      setErrorMsg(error.message);
      setRows([]);
      setDocsByStartup({});
      setInsightByStartup({});
      setLoading(false);
      return;
    }

    const startupRows = (data ?? []) as StartupRow[];
    setRows(startupRows);

    const ids = startupRows.map((x) => x.id);
    if (ids.length === 0) {
      setDocsByStartup({});
      setInsightByStartup({});
      setLoading(false);
      return;
    }

    const { data: docs, error: docsErr } = await supabase
      .from("startup_documents")
      .select("id,startup_id,doc_type,file_name,file_path,mime_type,size_bytes,created_at")
      .in("startup_id", ids)
      .order("created_at", { ascending: false });

    if (docsErr) {
      setErrorMsg(docsErr.message);
      setDocsByStartup({});
    } else {
      const map: Record<string, DocRow[]> = {};
      (docs ?? []).forEach((d: any) => {
        if (!map[d.startup_id]) map[d.startup_id] = [];
        map[d.startup_id].push(d as DocRow);
      });
      setDocsByStartup(map);
    }

    const { data: insights, error: insErr } = await supabase
      .from("startup_document_insights")
      .select(
        "id,startup_id,startup_document_id,doc_type,extracted,missing_fields,confidence,warnings,created_at"
      )
      .in("startup_id", ids)
      .order("created_at", { ascending: false });

    if (insErr) {
      setErrorMsg(insErr.message);
      setInsightByStartup({});
    } else {
      const map: Record<string, InsightRow | null> = {};
      (insights ?? []).forEach((it: any) => {
        if (map[it.startup_id] == null) map[it.startup_id] = it as InsightRow;
      });
      ids.forEach((sid) => {
        if (map[sid] === undefined) map[sid] = null;
      });
      setInsightByStartup(map);
    }

    // metrics events
    const ev = await supabase
      .from("startup_review_events")
      .select("id,created_at,startup_id,actor_user_id,action,from_status,to_status,notes,is_override,decision_type,dataroom_score,confidence")
      .order("created_at", { ascending: false })
      .limit(300);

    setRecentEvents((ev.data ?? []) as ReviewEventRow[]);

    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function act(
    startupId: string,
    action: "approve" | "reject" | "request_changes" | "override_approve",
    autoNote?: string
  ) {
    setBusyId(startupId);
    setErrorMsg(null);

    const existing = (notesById[startupId] ?? "").trim();
    const finalNote = existing || (autoNote ?? "");

    try {
      await adminReviewStartup({
        startupId,
        action,
        notes: finalNote ? finalNote : null,
      });
      await load();
    } catch (e: any) {
      setErrorMsg(e?.message ?? "Unknown error");
    } finally {
      setBusyId(null);
    }
  }

  async function bulkAct(action: "request_changes" | "reject" | "approve") {
    const ids = selectedInTab;
    if (ids.length === 0) return;

    setErrorMsg(null);
    setBusyId("bulk");

    try {
      for (const startupId of ids) {
        const docs = docsByStartup[startupId] ?? [];
        const insight = insightByStartup[startupId];

        const dr = calcDataRoomScore(docs);
        const summaryMissing = Array.isArray(insight?.missing_fields) ? insight?.missing_fields : [];
        const autoNote = [
          ...dr.blockers,
          ...(summaryMissing.length ? [`Missing fields: ${summaryMissing.map(String).join(", ")}`] : []),
          "Please upload required documents and resubmit for review.",
        ]
          .filter(Boolean)
          .join(" | ");

        // approve: respect gatekeeper (do not auto override in bulk)
        if (action === "approve" && dr.blockers.length > 0) {
          continue;
        }

        await adminReviewStartup({
          startupId,
          action,
          notes: autoNote || null,
        });
      }

      // clear selection only for current tab items
      setSelectedIds((prev) => {
        const next = { ...prev };
        ids.forEach((id) => delete next[id]);
        return next;
      });

      await load();
    } catch (e: any) {
      setErrorMsg(e?.message ?? "Bulk action error");
    } finally {
      setBusyId(null);
    }
  }

  function TabButton({ k, label }: { k: TabKey; label: string }) {
    const active = tab === k;
    return (
      <button
        onClick={() => setTab(k)}
        className={[
          "px-3 py-2 rounded-lg border text-sm",
          active
            ? "bg-emerald-600/15 border-emerald-600/30 text-emerald-200"
            : "bg-slate-900/40 border-slate-800 text-slate-200 hover:bg-slate-900/70",
        ].join(" ")}
      >
        {label} <span className="ml-2 text-xs text-white/60">{counts[k] ?? 0}</span>
      </button>
    );
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function selectAllInTab() {
    const ids = filtered.map((r) => r.id);
    setSelectedIds((prev) => {
      const next = { ...prev };
      ids.forEach((id) => (next[id] = true));
      return next;
    });
  }

  function clearSelectionInTab() {
    const ids = filtered.map((r) => r.id);
    setSelectedIds((prev) => {
      const next = { ...prev };
      ids.forEach((id) => delete next[id]);
      return next;
    });
  }

  return (
    <div className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Startup Incelemesi</h1>
          <p className="text-sm text-white/70 mt-1">
            Yonetici kuyrugu: Beklemede / Degisiklik Talepleri / Onaylanan / Reddedilen
          </p>
        </div>

        <button
          onClick={load}
          disabled={busyId !== null}
          className="px-4 py-2 rounded-lg border border-white/15 text-white hover:bg-white/10 disabled:opacity-60"
        >
          Yenile
        </button>
      </div>

      {/* ✅ Metrics strip */}
      <div className="mt-4 grid grid-cols-12 gap-3">
        <div className="col-span-12 lg:col-span-8 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-sm text-white/80 font-semibold">Queue Metrics</div>
          <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="text-xs text-white/60">Bekleyen</div>
              <div className="text-xl font-semibold text-white">{counts.review_pending}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="text-xs text-white/60">Ortalama bekleme</div>
              <div className="text-xl font-semibold text-white">{queueMetrics.avgHours} sa</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="text-xs text-white/60">En eski bekleyen</div>
              <div className="text-xl font-semibold text-white">{queueMetrics.oldestAge}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="text-xs text-white/60">24h islem (top admin)</div>
              <div className="text-sm text-white/80 mt-1">
                {adminThroughput.length === 0
                  ? "—"
                  : adminThroughput
                      .slice(0, 1)
                      .map(([uid, n]) => `${uid.slice(0, 8)}: ${n}`)
                      .join(", ")}
              </div>
            </div>
          </div>

          {/* Optional: show top 5 throughput */}
          {adminThroughput.length > 0 ? (
            <div className="mt-3 text-xs text-white/60">
              Top admins (24h):{" "}
              <span className="text-white/80">
                {adminThroughput.map(([uid, n]) => `${uid.slice(0, 8)}=${n}`).join(" • ")}
              </span>
            </div>
          ) : null}
        </div>

        {/* Bulk actions */}
        <div className="col-span-12 lg:col-span-4 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-sm text-white/80 font-semibold">Bulk Actions</div>
          <div className="mt-2 text-xs text-white/60">
            Secili: <span className="text-white/80">{selectedInTab.length}</span> (bu sekme)
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={selectAllInTab}
              disabled={loading || filtered.length === 0}
              className="px-3 py-2 rounded-lg border border-white/10 text-white hover:bg-white/10 text-sm disabled:opacity-60"
            >
              Sekmede tumunu sec
            </button>
            <button
              onClick={clearSelectionInTab}
              disabled={selectedInTab.length === 0}
              className="px-3 py-2 rounded-lg border border-white/10 text-white hover:bg-white/10 text-sm disabled:opacity-60"
            >
              Temizle
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => bulkAct("request_changes")}
              disabled={busyId !== null || selectedInTab.length === 0}
              className="px-3 py-2 rounded-lg bg-amber-500/80 text-black font-semibold hover:bg-amber-500 disabled:opacity-60 text-sm"
            >
              Toplu Duzeltme Istegi
            </button>
            <button
              onClick={() => bulkAct("reject")}
              disabled={busyId !== null || selectedInTab.length === 0}
              className="px-3 py-2 rounded-lg bg-rose-500/80 text-black font-semibold hover:bg-rose-500 disabled:opacity-60 text-sm"
            >
              Toplu Red
            </button>
            <button
              onClick={() => bulkAct("approve")}
              disabled={busyId !== null || selectedInTab.length === 0}
              className="px-3 py-2 rounded-lg bg-emerald-500/80 text-black font-semibold hover:bg-emerald-500 disabled:opacity-60 text-sm"
              title="Gatekeeper'a takilanlar otomatik atlanir (bulk override yok)"
            >
              Toplu Onay
            </button>
          </div>

          <div className="mt-2 text-xs text-white/45">
            Not: Bulk approve gatekeeper’a takilanlari atlar. Override bulk yok.
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-4 flex flex-wrap gap-2">
        <TabButton k="review_pending" label="Bekleyenler" />
        <TabButton k="changes_requested" label="Duzeltme Istendi" />
        <TabButton k="approved" label="Tamamlananlar" />
        <TabButton k="rejected" label="Reddedilenler" />
      </div>

      {errorMsg && (
        <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
          <b>Error:</b> {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="mt-6 text-white/80">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 text-white/70">Bu sekmede kayit yok.</div>
      ) : (
        <div className="mt-6 grid gap-4">
          {filtered.map((s) => {
            const isBusy = busyId === s.id || busyId === "bulk";

            const docs = docsByStartup[s.id] ?? [];
            const insight = insightByStartup[s.id];

            const dr = calcDataRoomScore(docs);
            const approveLocked = dr.blockers.length > 0;

            const summary =
              typeof insight?.extracted?.summary === "string" ? insight.extracted.summary : "";

            const missing = Array.isArray(insight?.missing_fields) ? insight?.missing_fields : [];

            const conf = typeof insight?.confidence === "number" ? insight.confidence : null;

            const autoNote = [
              ...dr.blockers,
              ...(missing.length ? [`Missing fields: ${missing.map(String).join(", ")}`] : []),
              "Please upload required documents and resubmit for review.",
            ]
              .filter(Boolean)
              .join(" | ");

            const overrideChecked = !!overrideOkById[s.id];
            const noteLen = (notesById[s.id] ?? "").trim().length;

            const statusBadge = badgeForStatus(s.visibility_status);

            return (
              <div key={s.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={!!selectedIds[s.id]}
                      onChange={() => toggleOne(s.id)}
                      className="mt-1"
                      title="Bulk icin sec"
                    />

                    <div>
                      <div className="text-lg font-semibold text-white">{s.name}</div>
                      <div className="mt-1 text-sm text-white/70">
                        {(s.sector ?? "—")} • {(s.stage ?? "—")} • {(s.website ?? "—")}
                      </div>
                      <div className="mt-2 text-xs text-white/50">
                        updated: {new Date(s.visibility_updated_at).toLocaleString()} • age:{" "}
                        {fmtAge(s.visibility_updated_at)}
                      </div>

                      {s.visibility_reason ? (
                        <div className="mt-2 text-xs text-white/60">
                          reason: <span className="text-white/80">{s.visibility_reason}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="text-right space-y-2">
                    <div className={`inline-flex items-center rounded-full border px-2 py-1 text-xs ${statusBadge.cls}`}>
                      {statusBadge.text}
                    </div>
                  </div>
                </div>

                {/* Review pack */}
                <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-3">
                  {/* Documents */}
                  <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="text-xs text-white/60">Belgeler</div>
                      <div className="text-xs text-white/60">
                        Veri Odasi: <span className="text-white">{dr.score}/100</span>
                      </div>
                    </div>

                    {dr.blockers.length > 0 && (
                      <div className="mb-2 rounded-lg border border-rose-400/30 bg-rose-400/10 p-2 text-xs text-rose-100">
                        {dr.blockers.join(" • ")}
                      </div>
                    )}

                    {docs.length === 0 ? (
                      <div className="text-sm text-white/50">No documents found.</div>
                    ) : (
                      <div className="space-y-1">
                        {docs.slice(0, 6).map((d) => (
                          <div key={d.id} className="flex items-center justify-between text-sm">
                            <span className="text-white/80">{prettyDocLabel(d.doc_type)}</span>
                            <span className="text-white/50 truncate max-w-[180px] text-right">
                              {d.file_name}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {dr.bonusCategories.length > 0 && (
                      <div className="mt-2 text-xs text-white/50">
                        coverage bonus: {dr.bonusCategories.join(", ")}
                      </div>
                    )}
                  </div>

                  {/* AI Insight */}
                  <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                    <div className="flex items-center justify-between">
                      <div className="text-xs text-white/60">Yapay Zeka gorusu</div>
                      <div className="text-xs text-white/50">
                        yapilandirma: {conf == null ? "—" : conf.toFixed(2)}
                      </div>
                    </div>

                    {!insight ? (
                      <div className="mt-2 text-sm text-white/50">No insight generated yet.</div>
                    ) : summary ? (
                      <div className="mt-2 text-sm text-white/80 whitespace-pre-wrap">{summary}</div>
                    ) : (
                      <div className="mt-2 text-sm text-white/50">
                        Insight var ama <code>extracted.summary</code> yok.
                      </div>
                    )}
                  </div>

                  {/* Missing fields */}
                  <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                    <div className="text-xs text-white/60 mb-2">Eksik / Duzeltilecek</div>

                    {missing.length ? (
                      <div className="flex flex-wrap gap-2">
                        {missing.map((m: any, idx: number) => (
                          <span
                            key={idx}
                            className="text-xs rounded-full border border-amber-400/30 bg-amber-400/10 text-amber-100 px-2 py-1"
                          >
                            {String(m)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-sm text-white/50">No missing fields.</div>
                    )}
                  </div>
                </div>

                {/* Notes */}
                <div className="mt-4">
                  <label className="text-xs text-white/60">Yonetim notlari (istege bagli)</label>
                  <textarea
                    value={notesById[s.id] ?? ""}
                    onChange={(e) =>
                      setNotesById((prev) => ({
                        ...prev,
                        [s.id]: e.target.value,
                      }))
                    }
                    className="mt-1 w-full min-h-[84px] rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none focus:border-white/20"
                    placeholder="Approve/Reject notu..."
                  />
                  <div className="mt-1 text-xs text-white/45">
                    Ipuclari: Override approve icin not en az explain edici olmali.
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => act(s.id, "approve")}
                    disabled={isBusy || approveLocked}
                    className="px-4 py-2 rounded-lg bg-emerald-500/80 text-black font-semibold hover:bg-emerald-500 disabled:opacity-60"
                    title={approveLocked ? "Pitch deck + Financials zorunlu" : ""}
                  >
                    {isBusy ? "Working..." : approveLocked ? "Onayla (bloklandi)" : "Onayla"}
                  </button>

                  <button
                    onClick={() => act(s.id, "request_changes", autoNote)}
                    disabled={isBusy}
                    className="px-4 py-2 rounded-lg bg-amber-500/80 text-black font-semibold hover:bg-amber-500 disabled:opacity-60"
                    title="Soft return with required changes"
                  >
                    {isBusy ? "Working..." : "Degisiklik Talebi"}
                  </button>

                  <button
                    onClick={() => act(s.id, "reject", autoNote)}
                    disabled={isBusy}
                    className="px-4 py-2 rounded-lg bg-rose-500/80 text-black font-semibold hover:bg-rose-500 disabled:opacity-60"
                    title="Hard reject"
                  >
                    {isBusy ? "Working..." : "Reddet"}
                  </button>

                  {approveLocked && (
                    <div className="ml-auto flex items-center gap-3">
                      <label className="flex items-center gap-2 text-xs text-white/70">
                        <input
                          type="checkbox"
                          checked={overrideChecked}
                          onChange={(e) =>
                            setOverrideOkById((prev) => ({
                              ...prev,
                              [s.id]: e.target.checked,
                            }))
                          }
                        />
                        Zorunlu belgeler eksik, kabul ediyorum
                      </label>

                      <button
                        onClick={() => act(s.id, "override_approve")}
                        disabled={isBusy || !overrideChecked || noteLen < 10}
                        className="px-4 py-2 rounded-lg border border-emerald-400/30 bg-emerald-400/10 text-emerald-100 font-semibold hover:bg-emerald-400/15 disabled:opacity-60"
                        title="Override approve requires notes + checkbox"
                      >
                        {isBusy ? "Working..." : "Override Onay"}
                      </button>
                    </div>
                  )}
                </div>

                <div className="w-full mt-2 text-xs text-white/45">
                  Sekmeler islemlerden sonra kayitlari gorunur tutar.
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
