import React, { useMemo, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  BadgeCheck,
  ShieldCheck,
  Users,
  Settings,
  ScrollText,
  Search,
  Bell,
  BriefcaseBusiness,
} from "lucide-react";

import { AdminMetricsProvider, useAdminMetrics } from "./AdminMetricsContext";

function NavItem({
  to,
  label,
  icon,
  badge,
}: {
  to: string;
  label: string;
  icon?: React.ReactNode;
  badge?: number;
}) {
  const loc = useLocation();

  const normalize = (s: string) => (s.endsWith("/") ? s.slice(0, -1) : s);
  const path = normalize(loc.pathname);

  // ✅ Dinamik base: /<adminPrefix>/dashboard
  // örn: /xv.admin-portal/dashboard
  const basePath = normalize(loc.pathname.split("/").slice(0, 3).join("/"));

  const isIndex = to === ".";
  const active = isIndex
    ? path === basePath
    : path === `${basePath}/${to}` || path.startsWith(`${basePath}/${to}/`);

  return (
    <Link
      to={to}
      className={[
        "group flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm border transition",
        "backdrop-blur",
        active
          ? "bg-emerald-600/12 border-emerald-600/25 text-emerald-100 shadow-[0_0_0_1px_rgba(16,185,129,0.12)]"
          : "bg-slate-900/35 border-slate-800/80 text-slate-200 hover:bg-slate-900/60 hover:border-slate-700",
      ].join(" ")}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <span
          className={[
            "grid h-8 w-8 place-items-center rounded-lg border shrink-0 transition",
            active
              ? "border-emerald-600/25 bg-emerald-600/10 text-emerald-200"
              : "border-slate-800 bg-slate-950/40 text-slate-300 group-hover:text-white",
          ].join(" ")}
        >
          {icon}
        </span>

        <span className="min-w-0 whitespace-normal break-words leading-snug">
          {label}
        </span>
      </div>

      {typeof badge === "number" ? (
        <span
          className={[
            "ml-2 inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs border shrink-0",
            badge > 0
              ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
              : "border-slate-800 bg-slate-950/40 text-slate-400",
          ].join(" ")}
          title="Bekleyen"
        >
          {badge}
        </span>
      ) : null}
    </Link>
  );
}

function GlassTopBar({
  query,
  setQuery,
}: {
  query: string;
  setQuery: (v: string) => void;
}) {
  const [openNotifs, setOpenNotifs] = useState(false);

  return (
    <div className="sticky top-0 z-20">
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/35 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
        <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/10 border border-emerald-500/20 flex items-center justify-center font-bold">
              SV
            </div>
            <div className="leading-tight">
              <div className="text-sm text-slate-300">ScaleVestX</div>
              <div className="text-lg font-semibold text-white">Admin Panel</div>
            </div>

            <span className="ml-2 hidden md:inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-950/40 px-3 py-1 text-xs text-slate-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.8)]" />
              Live
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-full md:w-[520px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.currentTarget.value)}
                placeholder="Global search (email / user_id / startup)..."
                className={[
                  "w-full rounded-xl border border-slate-800 bg-slate-950/40 px-9 py-2.5 text-sm",
                  "text-slate-100 placeholder:text-slate-500 outline-none",
                  "focus:border-emerald-600/40 focus:ring-2 focus:ring-emerald-600/15",
                ].join(" ")}
              />
            </div>

            <button
              type="button"
              onClick={() => setOpenNotifs((s) => !s)}
              className="relative grid h-10 w-10 place-items-center rounded-xl border border-slate-800 bg-slate-950/40 hover:bg-slate-950/60 transition"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4 text-slate-200" />
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.8)]" />
            </button>
          </div>
        </div>

        {openNotifs ? (
          <div className="border-t border-slate-800/80 p-4 text-sm text-slate-200">
            <div className="text-xs text-slate-400 mb-2">
              Realtime bildirimler
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-3">
              Şimdilik UI placeholder. Pro/KYC/Startup pending rozetlerini buraya
              realtime bağlayacağız.
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function AdminLayoutInner() {
  const [globalQ, setGlobalQ] = useState("");

  const { metrics } = useAdminMetrics();

  // ✅ Rozetleri context’ten al
  // null => henüz publish edilmedi (flicker azaltır)
  const badges = useMemo(
    () => ({
      startup:
        typeof metrics.startup_pending === "number"
          ? metrics.startup_pending
          : undefined,
      pro:
        typeof metrics.pro_pending === "number"
          ? metrics.pro_pending
          : undefined,
      kyc:
        typeof metrics.kyc_pending === "number" ? metrics.kyc_pending : undefined,
    }),
    [metrics]
  );

  return (
    <div className="min-h-screen text-white bg-slate-950">
      {/* Background glow */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute top-40 right-[-200px] h-[420px] w-[420px] rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute bottom-[-200px] left-[-200px] h-[520px] w-[520px] rounded-full bg-indigo-500/10 blur-3xl" />
      </div>

      {/* ✅ Container daha geniş */}
      <div className="mx-auto w-full max-w-[1720px] px-4 xl:px-10 py-6">
        <GlassTopBar query={globalQ} setQuery={setGlobalQ} />

        <div className="mt-4 grid grid-cols-12 gap-5">
          {/* ✅ Sidebar geniş + min width */}
          <aside className="col-span-12 md:col-span-4 lg:col-span-3 xl:col-span-3 2xl:col-span-3 space-y-2 min-w-[280px]">
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/30 backdrop-blur-xl p-3 space-y-2 shadow-[0_20px_60px_rgba(0,0,0,0.25)]">
              <div className="px-2 pt-1 pb-2 text-xs text-slate-400">
                Navigation
              </div>

              <NavItem
                to="."
                label="Dashboard"
                icon={<LayoutDashboard className="h-4 w-4" />}
              />

              <NavItem
                to="startup-review"
                label="Startup Review"
                icon={<Building2 className="h-4 w-4" />}
                badge={badges.startup}
              />

              <NavItem
                to="pro-requests"
                label="Pro Talepleri"
                icon={<BadgeCheck className="h-4 w-4" />}
                badge={badges.pro}
              />

              <NavItem
                to="kyc"
                label="KYC Review"
                icon={<ShieldCheck className="h-4 w-4" />}
                badge={badges.kyc}
              />

              <NavItem
                to="career-applications"
                label="Career Applications"
                icon={<BriefcaseBusiness className="h-4 w-4" />}
              />

              <NavItem
                to="users"
                label="Users"
                icon={<Users className="h-4 w-4" />}
              />
              <NavItem
                to="settings"
                label="Settings"
                icon={<Settings className="h-4 w-4" />}
              />
              <NavItem
                to="logs"
                label="Audit Logs"
                icon={<ScrollText className="h-4 w-4" />}
              />

              <div className="pt-2">
                <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-3">
                  <div className="text-xs text-slate-400">Global Search</div>
                  <div className="text-sm text-slate-200 mt-1 break-words">
                    {globalQ.trim() ? (
                      <>
                        <span className="text-slate-400">Query:</span> {globalQ}
                      </>
                    ) : (
                      <span className="text-slate-500">Üst bardan arama yap.</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* ✅ Content geniş */}
          <main className="col-span-12 md:col-span-8 lg:col-span-9 xl:col-span-9 2xl:col-span-9">
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/30 backdrop-blur-xl p-5 shadow-[0_20px_60px_rgba(0,0,0,0.25)]">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  return (
    <AdminMetricsProvider>
      <AdminLayoutInner />
    </AdminMetricsProvider>
  );
}
