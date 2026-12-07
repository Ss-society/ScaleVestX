import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import { writeAuditLog } from "../../utils/audit";


type UserRow = {
  user_id: string;
  email: string | null;
  role: string | null;
  created_at: string | null;
  kyc_status: string | null;
  kyc_submitted_at: string | null;
  kyc_reviewed_at: string | null;
};

const ROLE_OPTIONS = [
  "admin",
  "investor",
  "entrepreneur",
  "advisor",
  "campus",
] as const;

function Pill({ text }: { text: string }) {
  const t = (text || "none").toLowerCase();

  const color =
    t === "approved"
      ? "bg-emerald-600/15 border-emerald-600/30 text-emerald-200"
      : t === "rejected"
      ? "bg-rose-600/15 border-rose-600/30 text-rose-200"
      : t === "submitted"
      ? "bg-amber-600/15 border-amber-600/30 text-amber-200"
      : "bg-slate-700/25 border-slate-700/40 text-slate-200";

  return (
    <span className={`px-2 py-1 rounded-md text-xs border ${color}`}>{t}</span>
  );
}

function fmt(dt: string | null) {
  if (!dt) return "—";
  return dt.replace("T", " ").slice(0, 16);
}

export default function AdminUsersPage() {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [items, setItems] = useState<UserRow[]>([]);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | RoleOption>("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setErr("");

    const { data, error } = await supabase
      .from("admin_users_overview")
      .select(
        "user_id, email, role, created_at, kyc_status, kyc_submitted_at, kyc_reviewed_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      setErr(error.message);
      setLoading(false);
      return;
    }

    setItems((data || []) as UserRow[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((x) => {
      const okRole =
        roleFilter === "all"
          ? true
          : (x.role || "").toLowerCase() === roleFilter;
      if (!okRole) return false;

      if (!needle) return true;

      const email = (x.email || "").toLowerCase();
      const id = (x.user_id || "").toLowerCase();
      return email.includes(needle) || id.includes(needle);
    });
  }, [items, q, roleFilter]);

  const stats = useMemo(() => {
    const total = items.length;
    const admins = items.filter((x) => (x.role || "").toLowerCase() === "admin")
      .length;
    const submitted = items.filter(
      (x) => (x.kyc_status || "").toLowerCase() === "submitted"
    ).length;
    const approved = items.filter(
      (x) => (x.kyc_status || "").toLowerCase() === "approved"
    ).length;
    const rejected = items.filter(
      (x) => (x.kyc_status || "").toLowerCase() === "rejected"
    ).length;
    return { total, admins, submitted, approved, rejected };
  }, [items]);

    async function changeRole(userId: string, nextRole: string) {
      setBusyId(userId);
      setErr("");

      const prevRole =
        (items.find((u) => u.user_id === userId)?.role || "investor").toLowerCase();

      const next = (nextRole || "investor").toLowerCase();

      const { error } = await supabase.rpc("admin_set_user_role", {
        p_target_user_id: userId,
        p_role: next,
      });

      if (error) {
        setErr(error.message);
        setBusyId(null);
        return;
      }

      // DB’yi tekrar çek (tek kaynak)
      await load();

      // Audit log frontend’den değil, artık DB function’da
      setBusyId(null);
    }

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Users</h1>
          <p className="mt-1 text-sm text-slate-300">
            Toplam:{" "}
            <span className="text-slate-100 font-semibold">{stats.total}</span> ·
            Admin:{" "}
            <span className="text-slate-100 font-semibold">{stats.admins}</span>{" "}
            · KYC submitted:{" "}
            <span className="text-amber-200 font-semibold">{stats.submitted}</span>{" "}
            · approved:{" "}
            <span className="text-emerald-200 font-semibold">{stats.approved}</span>{" "}
            · rejected:{" "}
            <span className="text-rose-200 font-semibold">{stats.rejected}</span>
          </p>
        </div>

        <button
          onClick={load}
          className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/40 hover:bg-slate-950/70 text-sm"
        >
          Yenile
        </button>
      </div>

      {err ? (
        <div className="mt-4 rounded-xl border border-rose-700/40 bg-rose-900/20 px-4 py-3 text-sm text-rose-200">
          {err}
        </div>
      ) : null}

      <div className="mt-5 grid grid-cols-12 gap-3">
        <div className="col-span-12 md:col-span-7">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Email veya user_id ara..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none focus:border-slate-600"
          />
        </div>
        <div className="col-span-12 md:col-span-5">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none focus:border-slate-600"
          >
            <option value="all">Tum roller</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 text-sm text-slate-300">Yukleniyor...</div>
      ) : (
        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/30 overflow-hidden">
          <div className="grid grid-cols-12 gap-2 px-4 py-3 border-b border-slate-800 text-xs text-slate-400">
            <div className="col-span-5">Email</div>
            <div className="col-span-2">Role</div>
            <div className="col-span-2">KYC</div>
            <div className="col-span-3">Created</div>
          </div>

          {filtered.map((u) => {
            const role = ((u.role || "investor") as string).toLowerCase();
            const kyc = (u.kyc_status || "none").toLowerCase();

            return (
              <div
                key={u.user_id}
                className="grid grid-cols-12 gap-2 px-4 py-3 border-b border-slate-800 hover:bg-slate-900/30"
              >
                <div className="col-span-12 md:col-span-5 min-w-0">
                  <div className="text-sm text-slate-100 truncate">
                    {u.email || "—"}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{u.user_id}</div>
                </div>

                <div className="col-span-6 md:col-span-2">
                  <select
                    value={role}
                    disabled={busyId === u.user_id}
                    onChange={(e) => changeRole(u.user_id, e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950/40 px-2 py-2 text-sm text-slate-100 outline-none focus:border-slate-600 disabled:opacity-60"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-6 md:col-span-2 flex items-center gap-2">
                  <Pill text={kyc} />
                </div>

                <div className="col-span-12 md:col-span-3">
                  <div className="text-sm text-slate-200">{fmt(u.created_at)}</div>
                  <div className="text-xs text-slate-500">
                    {u.kyc_submitted_at ? `kyc: ${fmt(u.kyc_submitted_at)}` : "kyc: —"}
                  </div>
                </div>
              </div>
            );
          })}

          {!filtered.length ? (
            <div className="px-4 py-6 text-sm text-slate-400">Sonuc yok.</div>
          ) : null}
        </div>
      )}
    </div>
  );
}
