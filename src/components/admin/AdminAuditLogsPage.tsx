import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

type ProfileRow = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  role: string;
};

type StartupMini = {
  id: string;
  name: string;
};

type AdminAuditLogRow = {
  id: number;
  created_at: string;
  admin_user_id: string;
  action: string;
  target_user_id: string | null;
  target_table: string | null;
  before: any | null;
  after: any | null;
  metadata: any | null;
};

type StartupReviewEventRow = {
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
  missing_fields: any | null;
  blockers: any | null;
};

type UnifiedLogRow = {
  id: string;
  created_at: string;
  kind: "system" | "startup_review";
  action: string;

  admin_user_id?: string | null;
  target_user_id?: string | null;

  // system
  target_table?: string | null;
  before?: any | null;
  after?: any | null;
  metadata?: any | null;

  // startup review
  startup_id?: string | null;
  from_status?: string | null;
  to_status?: string | null;
  notes?: string | null;
  is_override?: boolean;
  decision_type?: string | null;

  dataroom_score?: number | null;
  confidence?: number | null;
  missing_fields?: any | null;
  blockers?: any | null;
};

type KindFilter = "all" | "startup_review" | "system";
type TimeFilter = "all" | "24h" | "7d" | "30d";

function fmtTime(ts: string) {
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return ts;
  }
}

function shortId(id?: string | null) {
  if (!id) return "—";
  return id.slice(0, 8);
}

function pillClass(action: string) {
  const a = (action || "").toLowerCase();
  if (a.includes("reject")) return "border-rose-400/30 bg-rose-400/10 text-rose-100";
  if (a.includes("approve")) return "border-emerald-400/30 bg-emerald-400/10 text-emerald-100";
  if (a.includes("request") || a.includes("change"))
    return "border-amber-400/30 bg-amber-400/10 text-amber-100";
  if (a.includes("role")) return "border-cyan-400/30 bg-cyan-400/10 text-cyan-100";
  return "border-white/10 bg-white/5 text-white/80";
}

function userLabel(userId: string | null | undefined, map: Record<string, ProfileRow>) {
  if (!userId) return { primary: "—", secondary: "" };

  const p = map[userId];
  const name = (p?.full_name || "").trim();
  const email = (p?.email || "").trim();

  if (name && email) return { primary: name, secondary: email };
  if (name) return { primary: name, secondary: shortId(userId) };
  if (email) return { primary: email, secondary: shortId(userId) };
  return { primary: shortId(userId), secondary: "" };
}

function startupLabel(startupId: string | null | undefined, map: Record<string, StartupMini>) {
  if (!startupId) return { primary: "—", secondary: "" };
  const s = map[startupId];
  if (s?.name) return { primary: s.name, secondary: shortId(startupId) };
  return { primary: shortId(startupId), secondary: "" };
}

function buildReadableSummary(
  row: UnifiedLogRow,
  profilesByUserId: Record<string, ProfileRow>,
  startupsById: Record<string, StartupMini>
) {
  const admin = userLabel(row.admin_user_id ?? null, profilesByUserId);

  if (row.kind === "startup_review") {
    const startup = startupLabel(row.startup_id ?? null, startupsById);
    const fromS = row.from_status ?? "—";
    const toS = row.to_status ?? "—";

    const head =
      row.action === "approve"
        ? `${admin.primary} startup "${startup.primary}" icin ONAY verdi.`
        : row.action === "reject"
        ? `${admin.primary} startup "${startup.primary}" icin RED verdi.`
        : row.action === "request_changes"
        ? `${admin.primary} startup "${startup.primary}" icin DUZELTME istedi.`
        : row.action === "override_approve"
        ? `${admin.primary} startup "${startup.primary}" icin OVERRIDE ONAY verdi.`
        : `${admin.primary} startup "${startup.primary}" icin islem yapti.`;

    const transition = `Durum: ${fromS} -> ${toS}.`;

    const scoreHint =
      typeof row.dataroom_score === "number" ? `DataRoom: ${row.dataroom_score}/100.` : "";
    const confHint =
      typeof row.confidence === "number" ? `AI conf: ${row.confidence.toFixed(2)}.` : "";

    const note = (row.notes || "").trim();
    const why = note ? `Neden: ${note}` : "";

    return [head, transition, scoreHint, confHint, why].filter(Boolean).join(" ");
  }

  const targetUser = userLabel(row.target_user_id ?? null, profilesByUserId);
  const targetTable = row.target_table ?? "—";

  if (row.action === "role_change") {
    const beforeRole = row.before?.role ?? row.metadata?.before_role ?? "—";
    const afterRole = row.after?.role ?? row.metadata?.after_role ?? "—";
    return `${admin.primary}, ${targetUser.primary} kullanicisinin rolunu degistirdi (${targetTable}): ${beforeRole} -> ${afterRole}.`;
  }

  if (row.action === "kyc_approved") {
    const statusBefore = row.before?.status ?? "—";
    const statusAfter = row.after?.status ?? "—";
    return `${admin.primary}, ${targetUser.primary} icin KYC ONAY verdi (${targetTable}). Durum: ${statusBefore} -> ${statusAfter}.`;
  }

  if (row.action === "kyc_rejected") {
    const statusBefore = row.before?.status ?? "—";
    const statusAfter = row.after?.status ?? "—";
    return `${admin.primary}, ${targetUser.primary} icin KYC RED verdi (${targetTable}). Durum: ${statusBefore} -> ${statusAfter}.`;
  }

  return `${admin.primary} ${row.action} islemi yapti (${targetTable}). Hedef: ${targetUser.primary}.`;
}

/** --- Copy helper --- */
async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      return true;
    } catch {
      return false;
    }
  }
}

function JsonBlock({ value }: { value: any }) {
  return (
    <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-white/80">
      {value == null ? "—" : JSON.stringify(value, null, 2)}
    </pre>
  );
}

/** --- time filter utility --- */
function timeCutoff(timeFilter: TimeFilter) {
  const now = Date.now();
  if (timeFilter === "24h") return new Date(now - 24 * 60 * 60 * 1000);
  if (timeFilter === "7d") return new Date(now - 7 * 24 * 60 * 60 * 1000);
  if (timeFilter === "30d") return new Date(now - 30 * 24 * 60 * 60 * 1000);
  return null;
}

/** --- mini snapshot for list --- */
function miniSnapshot(row: UnifiedLogRow) {
  if (row.kind !== "startup_review") return null;

  const parts: string[] = [];
  if (typeof row.dataroom_score === "number") parts.push(`DR: ${row.dataroom_score}/100`);
  if (typeof row.confidence === "number") parts.push(`AI: ${row.confidence.toFixed(2)}`);

  const missingCount = Array.isArray(row.missing_fields) ? row.missing_fields.length : 0;
  const blockerCount = Array.isArray(row.blockers) ? row.blockers.length : 0;
  if (missingCount > 0) parts.push(`Missing: ${missingCount}`);
  if (blockerCount > 0) parts.push(`Block: ${blockerCount}`);

  if (parts.length === 0) return null;
  return parts.join(" • ");
}

export default function AdminAuditLogsPage() {
  const [rows, setRows] = useState<UnifiedLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");

  // NEW filters
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");

  // "Load more"
  const [limitEach, setLimitEach] = useState<number>(200);

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [profilesByUserId, setProfilesByUserId] = useState<Record<string, ProfileRow>>({});
  const [startupsById, setStartupsById] = useState<Record<string, StartupMini>>({});

  const selected = useMemo(() => rows.find((r) => r.id === selectedId) ?? null, [rows, selectedId]);

  async function load() {
    setLoading(true);
    setErrorMsg(null);

    // 1) system logs
    const sys = await supabase
      .from("admin_audit_logs")
      .select("id,created_at,admin_user_id,action,target_user_id,target_table,before,after,metadata")
      .order("created_at", { ascending: false })
      .limit(limitEach);

    if (sys.error) {
      setErrorMsg(sys.error.message);
      setRows([]);
      setLoading(false);
      return;
    }

    // 2) startup review events
    const sre = await supabase
      .from("startup_review_events")
      .select(
        "id,created_at,startup_id,actor_user_id,action,from_status,to_status,notes,is_override,decision_type,dataroom_score,confidence,missing_fields,blockers"
      )
      .order("created_at", { ascending: false })
      .limit(limitEach);

    if (sre.error) {
      setErrorMsg(sre.error.message);
      setRows([]);
      setLoading(false);
      return;
    }

    const sysRows: UnifiedLogRow[] = (sys.data ?? []).map((r: any) => {
      const rr = r as AdminAuditLogRow;
      return {
        id: `sys:${String(rr.id)}`,
        created_at: rr.created_at,
        kind: "system",
        action: rr.action,
        admin_user_id: rr.admin_user_id,
        target_user_id: rr.target_user_id,
        target_table: rr.target_table,
        before: rr.before,
        after: rr.after,
        metadata: rr.metadata,
      };
    });

    const sreRows: UnifiedLogRow[] = (sre.data ?? []).map((r: any) => {
      const rr = r as StartupReviewEventRow;
      return {
        id: `sre:${rr.id}`,
        created_at: rr.created_at,
        kind: "startup_review",
        action: rr.action,
        admin_user_id: rr.actor_user_id,
        startup_id: rr.startup_id,
        from_status: rr.from_status,
        to_status: rr.to_status,
        notes: rr.notes,
        is_override: rr.is_override,
        decision_type: rr.decision_type,
        dataroom_score: rr.dataroom_score,
        confidence: rr.confidence,
        missing_fields: rr.missing_fields,
        blockers: rr.blockers,
      };
    });

    const merged = [...sysRows, ...sreRows].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    // lookups
    const userIds = new Set<string>();
    const startupIds = new Set<string>();
    merged.forEach((r) => {
      if (r.admin_user_id) userIds.add(r.admin_user_id);
      if (r.target_user_id) userIds.add(r.target_user_id);
      if (r.startup_id) startupIds.add(r.startup_id);
    });

    if (userIds.size > 0) {
      const { data: pData } = await supabase
        .from("profiles")
        .select("user_id,email,full_name,role")
        .in("user_id", Array.from(userIds));

      const map: Record<string, ProfileRow> = {};
      (pData ?? []).forEach((p: any) => {
        if (p?.user_id) map[p.user_id] = p as ProfileRow;
      });
      setProfilesByUserId(map);
    } else {
      setProfilesByUserId({});
    }

    if (startupIds.size > 0) {
      const { data: sData } = await supabase
        .from("startups")
        .select("id,name")
        .in("id", Array.from(startupIds));

      const map: Record<string, StartupMini> = {};
      (sData ?? []).forEach((s: any) => {
        if (s?.id) map[s.id] = s as StartupMini;
      });
      setStartupsById(map);
    } else {
      setStartupsById({});
    }

    setRows(merged);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limitEach]);

  const actionOptions = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => set.add(r.action));
    return ["all", ...Array.from(set).sort()];
  }, [rows]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    const cutoff = timeCutoff(timeFilter);

    return rows.filter((r) => {
      if (kindFilter !== "all" && r.kind !== kindFilter) return false;
      if (actionFilter !== "all" && r.action !== actionFilter) return false;

      if (cutoff) {
        const t = new Date(r.created_at).getTime();
        if (Number.isFinite(t) && t < cutoff.getTime()) return false;
      }

      if (!qq) return true;

      const admin = userLabel(r.admin_user_id ?? null, profilesByUserId);
      const targetUser = userLabel(r.target_user_id ?? null, profilesByUserId);
      const startup = startupLabel(r.startup_id ?? null, startupsById);

      const hay = [
        r.action,
        r.kind,
        r.target_table ?? "",
        r.notes ?? "",
        r.from_status ?? "",
        r.to_status ?? "",
        admin.primary,
        admin.secondary,
        targetUser.primary,
        targetUser.secondary,
        startup.primary,
        startup.secondary,
        String(r.dataroom_score ?? ""),
        String(r.confidence ?? ""),
      ]
        .join(" ")
        .toLowerCase();

      return hay.includes(qq);
    });
  }, [rows, q, actionFilter, kindFilter, timeFilter, profilesByUserId, startupsById]);

  const totalCount = filtered.length;

  // small toast-like state (simple)
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  async function doCopy(label: string, value: string) {
    if (!value) return;
    const ok = await copyToClipboard(value);
    setCopiedMsg(ok ? `${label} copied` : `copy failed`);
    setTimeout(() => setCopiedMsg(null), 1200);
  }

  return (
    <div className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Audit Logs</h1>
          <p className="text-sm text-white/70 mt-1">
            Son islemler. Toplam: {totalCount} (limit: {limitEach}+{limitEach})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="px-4 py-2 rounded-lg border border-white/15 text-white hover:bg-white/10"
          >
            Yenile
          </button>
        </div>
      </div>

      {/* Filters row */}
      <div className="mt-4 grid grid-cols-12 gap-3">
        <div className="col-span-12 md:col-span-6">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="action / admin / target / table / startup / notes ara..."
            className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none focus:border-white/20"
          />
        </div>

        <div className="col-span-12 md:col-span-2">
          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as KindFilter)}
            className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none focus:border-white/20"
          >
            <option value="all">Hepsi</option>
            <option value="startup_review">Startup kararlari</option>
            <option value="system">Sistem (KYC/Role)</option>
          </select>
        </div>

        <div className="col-span-12 md:col-span-2">
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value as TimeFilter)}
            className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none focus:border-white/20"
          >
            <option value="all">Tum zamanlar</option>
            <option value="24h">Son 24 saat</option>
            <option value="7d">Son 7 gun</option>
            <option value="30d">Son 30 gun</option>
          </select>
        </div>

        <div className="col-span-12 md:col-span-2">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none focus:border-white/20"
          >
            {actionOptions.map((a) => (
              <option key={a} value={a}>
                {a === "all" ? "Tum actionlar" : a}
              </option>
            ))}
          </select>
        </div>
      </div>

      {copiedMsg && (
        <div className="mt-3 text-xs text-emerald-200">{copiedMsg}</div>
      )}

      {errorMsg && (
        <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
          <b>Error:</b> {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="mt-6 text-white/80">Loading...</div>
      ) : (
        <div className="mt-6 grid grid-cols-12 gap-4">
          {/* LIST */}
          <div className="col-span-12 lg:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
              <div className="grid grid-cols-12 px-4 py-3 text-xs text-white/60 border-b border-white/10">
                <div className="col-span-3">Time</div>
                <div className="col-span-3">Action</div>
                <div className="col-span-3">Admin</div>
                <div className="col-span-3">Target</div>
              </div>

              {filtered.length === 0 ? (
                <div className="px-4 py-6 text-sm text-white/70">No logs found.</div>
              ) : (
                filtered.map((r) => {
                  const isSel = r.id === selectedId;

                  const admin = userLabel(r.admin_user_id ?? null, profilesByUserId);
                  const target =
                    r.kind === "startup_review"
                      ? startupLabel(r.startup_id ?? null, startupsById)
                      : userLabel(r.target_user_id ?? null, profilesByUserId);

                  const targetHint =
                    r.kind === "system" ? (r.target_table ? `(${r.target_table})` : "") : "";

                  const snap = miniSnapshot(r);

                  return (
                    <button
                      key={r.id}
                      onClick={() => setSelectedId(r.id)}
                      className={[
                        "w-full text-left grid grid-cols-12 px-4 py-3 border-b border-white/5 hover:bg-white/5",
                        isSel ? "bg-white/5" : "",
                      ].join(" ")}
                    >
                      <div className="col-span-3">
                        <div className="text-sm text-white/80">{fmtTime(r.created_at)}</div>
                      </div>

                      <div className="col-span-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={[
                              "inline-flex items-center rounded-full border px-2 py-1 text-xs",
                              pillClass(r.action),
                            ].join(" ")}
                          >
                            {r.action}
                          </span>
                        </div>

                        {/* ✅ Removed the "Startup: onay" second line. Only show mini snapshot if exists. */}
                        {snap ? (
                          <div className="mt-1 text-xs text-white/55 truncate">{snap}</div>
                        ) : null}
                      </div>

                      <div className="col-span-3">
                        <div className="text-sm text-white/80 truncate">{admin.primary}</div>
                        {admin.secondary ? (
                          <div className="mt-1 text-xs text-white/55 truncate">{admin.secondary}</div>
                        ) : null}
                      </div>

                      <div className="col-span-3">
                        <div className="text-sm text-white/80 truncate">
                          {target.primary}{" "}
                          {targetHint ? (
                            <span className="text-xs text-white/45">{targetHint}</span>
                          ) : null}
                        </div>
                        {target.secondary ? (
                          <div className="mt-1 text-xs text-white/55 truncate">{target.secondary}</div>
                        ) : null}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Load more */}
            <div className="mt-3 flex items-center justify-between">
              <div className="text-xs text-white/50">
                Istersen daha fazla kayit cekebilirsin.
              </div>
              <button
                onClick={() => setLimitEach((v) => Math.min(1000, v + 200))}
                className="px-3 py-2 rounded-lg border border-white/10 text-white hover:bg-white/10 text-sm"
              >
                Daha fazla yukle
              </button>
            </div>
          </div>

          {/* DETAIL */}
          <div className="col-span-12 lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-sm text-white/60 mb-2">Detay</div>

              {!selected ? (
                <div className="text-sm text-white/70">
                  Listeden bir satir sec. Sag tarafta “kim, neden, ne yapti” metni gorunecek.
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-lg font-semibold text-white">
                        {selected.kind === "startup_review" ? "Startup review" : "System log"}
                      </div>
                      <div className="mt-1 text-xs text-white/60">{fmtTime(selected.created_at)}</div>
                    </div>

                    <span
                      className={[
                        "inline-flex items-center rounded-full border px-2 py-1 text-xs",
                        pillClass(selected.action),
                      ].join(" ")}
                    >
                      {selected.action}
                    </span>
                  </div>

                  <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3">
                    <div className="text-xs text-white/60 mb-1">Okunabilir ozet</div>
                    <div className="text-sm text-white/80">
                      {buildReadableSummary(selected, profilesByUserId, startupsById)}
                    </div>
                  </div>

                  {/* Admin/Target cards with copy */}
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-white/60">Admin</div>
                        <button
                          onClick={() => doCopy("admin_user_id", selected.admin_user_id ?? "")}
                          className="text-xs text-white/60 hover:text-white"
                          title="Copy admin_user_id"
                        >
                          📋
                        </button>
                      </div>

                      {(() => {
                        const a = userLabel(selected.admin_user_id ?? null, profilesByUserId);
                        return (
                          <>
                            <div className="mt-1 text-sm text-white/80 truncate">{a.primary}</div>
                            {a.secondary ? (
                              <div className="mt-1 text-xs text-white/55 truncate">
                                {a.secondary}{" "}
                                <button
                                  onClick={() => doCopy("admin_email", a.secondary)}
                                  className="ml-1 text-xs hover:text-white"
                                  title="Copy email"
                                >
                                  📋
                                </button>
                              </div>
                            ) : null}
                            <div className="mt-2 text-xs text-white/45 break-words">
                              {selected.admin_user_id ?? "—"}
                            </div>
                          </>
                        );
                      })()}
                    </div>

                    <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-white/60">Target</div>
                        <button
                          onClick={() =>
                            doCopy(
                              "target_id",
                              selected.kind === "startup_review"
                                ? selected.startup_id ?? ""
                                : selected.target_user_id ?? ""
                            )
                          }
                          className="text-xs text-white/60 hover:text-white"
                          title="Copy target id"
                        >
                          📋
                        </button>
                      </div>

                      {selected.kind === "startup_review"
                        ? (() => {
                            const t = startupLabel(selected.startup_id ?? null, startupsById);
                            return (
                              <>
                                <div className="mt-1 text-sm text-white/80 truncate">{t.primary}</div>
                                {t.secondary ? (
                                  <div className="mt-1 text-xs text-white/55 truncate">{t.secondary}</div>
                                ) : null}
                                <div className="mt-2 text-xs text-white/45 break-words">
                                  {selected.startup_id ?? "—"}
                                </div>
                              </>
                            );
                          })()
                        : (() => {
                            const t = userLabel(selected.target_user_id ?? null, profilesByUserId);
                            const hint = selected.target_table ? `(${selected.target_table})` : "";
                            return (
                              <>
                                <div className="mt-1 text-sm text-white/80 truncate">
                                  {t.primary}{" "}
                                  {hint ? <span className="text-xs text-white/45">{hint}</span> : null}
                                </div>
                                {t.secondary ? (
                                  <div className="mt-1 text-xs text-white/55 truncate">{t.secondary}</div>
                                ) : null}
                                <div className="mt-2 text-xs text-white/45 break-words">
                                  {selected.target_user_id ?? "—"}
                                </div>
                              </>
                            );
                          })()}
                    </div>
                  </div>

                  {/* Details */}
                  {selected.kind === "startup_review" ? (
                    <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3">
                      <div className="text-xs text-white/60 mb-2">Startup review details</div>

                      <div className="text-sm text-white/80">
                        Status: <b>{selected.from_status ?? "—"}</b> →{" "}
                        <b>{selected.to_status ?? "—"}</b>
                      </div>

                      <div className="mt-1 text-xs text-white/60">
                        override: {selected.is_override ? "true" : "false"} • decision:{" "}
                        {selected.decision_type ?? "—"}
                      </div>

                      {/* Snapshot quick */}
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <div className="rounded-lg border border-white/10 bg-white/5 p-2">
                          <div className="text-xs text-white/60">DataRoom</div>
                          <div className="text-sm text-white/80">
                            {selected.dataroom_score == null ? "—" : `${selected.dataroom_score}/100`}
                          </div>
                        </div>
                        <div className="rounded-lg border border-white/10 bg-white/5 p-2">
                          <div className="text-xs text-white/60">AI confidence</div>
                          <div className="text-sm text-white/80">
                            {selected.confidence == null ? "—" : selected.confidence.toFixed(2)}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <div>
                          <div className="text-xs text-white/60 flex items-center justify-between">
                            <span>notes</span>
                            <button
                              onClick={() => doCopy("notes", selected.notes ?? "")}
                              className="text-xs text-white/60 hover:text-white"
                              title="Copy notes"
                            >
                              📋
                            </button>
                          </div>
                          <JsonBlock value={selected.notes} />
                        </div>
                        <div>
                          <div className="text-xs text-white/60">missing_fields</div>
                          <JsonBlock value={selected.missing_fields} />
                        </div>
                      </div>

                      <div className="mt-3">
                        <div className="text-xs text-white/60">blockers</div>
                        <JsonBlock value={selected.blockers} />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3">
                      <div className="text-xs text-white/60 mb-2">System log details</div>
                      <div className="text-xs text-white/55">
                        target_table: <span className="text-white/80">{selected.target_table ?? "—"}</span>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-3">
                        <div>
                          <div className="text-xs text-white/60">before</div>
                          <JsonBlock value={selected.before} />
                        </div>
                        <div>
                          <div className="text-xs text-white/60">after</div>
                          <JsonBlock value={selected.after} />
                        </div>
                        <div>
                          <div className="text-xs text-white/60">metadata</div>
                          <JsonBlock value={selected.metadata} />
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
