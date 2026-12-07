import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";

type AdminProfile = {
  user_id: string;
  email: string | null;
  role: string | null;
  created_at: string | null;
};

type PlatformSettings = {
  id: number;
  // maintenance_mode intentionally dropped for now
  disable_registrations: boolean;
  require_investor_kyc_for_features: boolean;
  updated_at: string | null;
};

function fmt(dt: string | null) {
  if (!dt) return "—";
  return dt.replace("T", " ").slice(0, 16);
}

function Section({
  title,
  desc,
  children,
}: {
  title: string;
  desc?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-slate-100">{title}</div>
          {desc ? <div className="mt-1 text-xs text-slate-400">{desc}</div> : null}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  value,
  disabled,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-800 bg-slate-950/40 px-4 py-3">
      <div className="min-w-0">
        <div className="text-sm text-slate-100">{label}</div>
        {hint ? <div className="mt-1 text-xs text-slate-400">{hint}</div> : null}
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange(!value)}
        className={[
          "relative h-8 w-14 rounded-full border transition disabled:opacity-60",
          value
            ? "bg-emerald-600/30 border-emerald-600/40"
            : "bg-slate-900/50 border-slate-700/60",
        ].join(" ")}
        aria-pressed={value}
      >
        <span
          className={[
            "absolute top-1 h-6 w-6 rounded-full bg-white/90 transition",
            value ? "left-7" : "left-1",
          ].join(" ")}
        />
      </button>
    </div>
  );
}

export default function AdminSettingsPage() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [admin, setAdmin] = useState<AdminProfile | null>(null);

  // Live admin mode indicator (not memo)
  const [adminMode, setAdminMode] = useState<boolean>(
    sessionStorage.getItem("admin_mode") === "1"
  );

  // Platform settings (optional DB-backed)
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [settingsAvailable, setSettingsAvailable] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);

  function syncAdminMode() {
    setAdminMode(sessionStorage.getItem("admin_mode") === "1");
  }

  async function loadAdminProfile() {
    const { data: auth, error: authErr } = await supabase.auth.getUser();
    if (authErr) throw authErr;

    const userId = auth.user?.id;
    if (!userId) throw new Error("Oturum bulunamadi. Tekrar giris yapin.");

    const { data: prof, error: profErr } = await supabase
      .from("profiles")
      .select("user_id, email, role, created_at")
      .eq("user_id", userId)
      .maybeSingle();

    if (profErr) throw profErr;
    setAdmin((prof as AdminProfile) || null);
  }

  async function loadSettings() {
    // Optional: platform_settings table (single row id=1)
    const { data: s, error: sErr } = await supabase
      .from("platform_settings")
      .select("id, disable_registrations, require_investor_kyc_for_features, updated_at")
      .eq("id", 1)
      .maybeSingle();

    if (sErr) {
      setSettingsAvailable(false);
      setSettings(null);
      return;
    }

    setSettingsAvailable(true);

    // If no row yet, keep null to show "Ayar kaydi yok"
    setSettings((s as PlatformSettings) || null);
  }

  async function load() {
    setLoading(true);
    setErr("");

    try {
      syncAdminMode();
      await loadAdminProfile();
      await loadSettings();
    } catch (e: any) {
      setErr(e?.message || "Veri yuklenemedi.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save(next: PlatformSettings) {
    setSaving(true);
    setErr("");

    try {
      const { error } = await supabase
        .from("platform_settings")
        .upsert(
          {
            id: 1,
            disable_registrations: next.disable_registrations,
            require_investor_kyc_for_features: next.require_investor_kyc_for_features,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );

      if (error) throw error;

      // Reload to ensure updated_at and DB truth are reflected
      await loadSettings();
    } catch (e: any) {
      setErr(e?.message || "Kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function adminLogout() {
    setErr("");
    try {
      sessionStorage.removeItem("admin_mode");
      syncAdminMode();
      await supabase.auth.signOut();
      navigate("/admin/login", { replace: true });
    } catch (e: any) {
      setErr(e?.message || "Cikis yapilamadi.");
    }
  }

  const canEditSettings = settingsAvailable;

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Settings</h1>
          <p className="mt-1 text-sm text-slate-300">
            Admin oturumu ve platform ayarlari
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

      {loading ? (
        <div className="mt-6 text-sm text-slate-300">Yukleniyor...</div>
      ) : (
        <div className="mt-6 grid grid-cols-12 gap-4">
          {/* Admin session */}
          <div className="col-span-12 lg:col-span-6">
            <Section
              title="Admin Oturumu"
              desc="Panel erisimi ve oturum bilgileri"
            >
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-4 py-3">
                  <div className="text-xs text-slate-400">Email</div>
                  <div className="mt-1 text-sm text-slate-100 break-all">
                    {admin?.email || "—"}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-4 py-3">
                    <div className="text-xs text-slate-400">Role</div>
                    <div className="mt-1 text-sm text-slate-100">
                      {(admin?.role || "—").toLowerCase()}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-4 py-3">
                    <div className="text-xs text-slate-400">Admin Mode</div>
                    <div className="mt-1 text-sm text-slate-100">
                      {adminMode ? "active" : "inactive"}
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-4 py-3">
                  <div className="text-xs text-slate-400">User ID</div>
                  <div className="mt-1 text-xs text-slate-300 break-all">
                    {admin?.user_id || "—"}
                  </div>
                  <div className="mt-2 text-xs text-slate-500">
                    created: {fmt(admin?.created_at || null)}
                  </div>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    onClick={adminLogout}
                    className="px-3 py-2 rounded-lg border border-rose-700/40 bg-rose-900/20 hover:bg-rose-900/30 text-sm text-rose-200"
                  >
                    Admin Cikis
                  </button>
                </div>
              </div>
            </Section>
          </div>

          {/* Platform settings */}
          <div className="col-span-12 lg:col-span-6">
            <Section
              title="Platform Ayarlari"
              desc="Opsiyonel: platform_settings tablosu varsa kaydedilir"
            >
              {!settingsAvailable ? (
                <div className="rounded-xl border border-amber-700/40 bg-amber-900/10 px-4 py-3 text-sm text-amber-200">
                  platform_settings tablosu bulunamadi veya policy izin vermiyor.
                  Ayarlar su an sadece okunabilir gorunur. Kurmak istersen SQL ile tablo ekleyebiliriz.
                </div>
              ) : null}

              {!settings ? (
                <div className="rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-3 text-sm text-slate-300">
                  Ayar kaydi yok (id=1). Toggle degistirince otomatik olusur.
                </div>
              ) : null}

              <div className="space-y-3">
                {/* Maintenance mode intentionally removed for now */}

                <ToggleRow
                  label="Disable Registrations"
                  hint="Yeni kayitlari gecici olarak kapat (kampanya/atak durumlarinda)."
                  value={settings?.disable_registrations ?? false}
                  disabled={!settingsAvailable || saving}
                  onChange={(v) => {
                    const next: PlatformSettings = {
                      id: 1,
                      disable_registrations: v,
                      require_investor_kyc_for_features:
                        settings?.require_investor_kyc_for_features ?? false,
                      updated_at: new Date().toISOString(),
                    };
                    setSettings(next);
                    save(next);
                  }}
                />

                <ToggleRow
                  label="Require Investor KYC for Sensitive Features"
                  hint="Dashboarda giris serbest kalir, ama hassas aksiyonlar (mesaj, eslesme detayi vb) KYC approved ister."
                  value={settings?.require_investor_kyc_for_features ?? false}
                  disabled={!settingsAvailable || saving}
                  onChange={(v) => {
                    const next: PlatformSettings = {
                      id: 1,
                      disable_registrations: settings?.disable_registrations ?? false,
                      require_investor_kyc_for_features: v,
                      updated_at: new Date().toISOString(),
                    };
                    setSettings(next);
                    save(next);
                  }}
                />

                <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-4 py-3">
                  <div className="text-xs text-slate-400">Updated</div>
                  <div className="mt-1 text-sm text-slate-100">
                    {fmt(settings?.updated_at ?? null)}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Kayit mekanizmasi: platform_settings (id=1)
                  </div>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => settings && save(settings)}
                    disabled={!canEditSettings || saving || !settings}
                    className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/40 hover:bg-slate-950/70 text-sm disabled:opacity-60"
                  >
                    {saving ? "Kaydediliyor..." : "Tekrar Kaydet"}
                  </button>
                </div>
              </div>
            </Section>
          </div>

          {/* Danger zone */}
          <div className="col-span-12">
            <Section
              title="Danger Zone"
              desc="Bu islemler geri alinmasi zor veya etkisi buyuk olabilir"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-lg border border-rose-700/40 bg-rose-900/10 p-4">
                  <div className="text-sm font-semibold text-rose-200">
                    Admin Mode Temizle
                  </div>
                  <div className="mt-1 text-xs text-slate-300">
                    Admin mode state temizlenir. Yeniden admin login gerekir.
                  </div>
                  <button
                    onClick={() => {
                      sessionStorage.removeItem("admin_mode");
                      syncAdminMode();
                      navigate("/admin/login", { replace: true });
                    }}
                    className="mt-3 px-3 py-2 rounded-lg border border-rose-700/40 bg-rose-900/20 hover:bg-rose-900/30 text-sm text-rose-200"
                  >
                    Temizle
                  </button>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-4">
                  <div className="text-sm font-semibold text-slate-100">Notlar</div>
                  <div className="mt-1 text-xs text-slate-400">
                    Profesyonel seviye icin siradaki adim: Admin Audit Log (role change, kyc approve/reject loglari).
                  </div>
                </div>
              </div>
            </Section>
          </div>
        </div>
      )}
    </div>
  );
}
