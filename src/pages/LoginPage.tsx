import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Shield, AlertCircle } from "lucide-react";
import { supabase } from "../lib/supabase";

type UserType = "entrepreneur" | "advisor"; // UI gate
type DbRole = "entrepreneur" | "advisor" | "admin" | "investor";

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function getUserWithRetry(maxTry = 8, waitMs = 120) {
  for (let i = 0; i < maxTry; i++) {
    const { data, error } = await supabase.auth.getUser();
    if (!error && data?.user) return data.user;
    await sleep(waitMs);
  }
  return null;
}

function normalizeRole(roleRaw: any): DbRole | null {
  const r = String(roleRaw ?? "").toLowerCase().trim();
  if (r === "entrepreneur" || r === "advisor" || r === "admin" || r === "investor") return r;
  return null;
}

function expectedDbRoleFromUi(userType: UserType): "entrepreneur" | "advisor" {
  return userType === "advisor" ? "advisor" : "entrepreneur";
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const defaultUserType = (searchParams.get("type") as UserType) || "entrepreneur";
  const [userType, setUserType] = useState<UserType>(defaultUserType);

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false); // UI only

  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canSubmit = useMemo(() => {
    return loginData.email.trim().length > 3 && loginData.password.trim().length >= 4;
  }, [loginData.email, loginData.password]);

  const denyAndSignOut = async (message: string) => {
    try {
      await supabase.auth.signOut();
    } catch {}
    setErrorMsg(message);
  };

  const handleLogin = async () => {
    if (!canSubmit || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      // 1) Auth
      const { error } = await supabase.auth.signInWithPassword({
        email: loginData.email.trim(),
        password: loginData.password,
      });
      if (error) throw error;

      // 2) User kesin gelsin (race fix)
      const user = await getUserWithRetry();
      if (!user) throw new Error("Oturum oluşturulamadı. Lütfen tekrar deneyin.");

      // 3) DB role çek
      const { data: prof, error: pErr } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (pErr) throw pErr;

      const dbRole = normalizeRole(prof?.role);

      // ✅ Bu sayfa SADECE entrepreneur + advisor
      if (dbRole !== "entrepreneur" && dbRole !== "advisor") {
        await denyAndSignOut("Bu giriş ekranı sadece Girişimci/Danışman içindir. Lütfen doğru giriş sayfasını kullanın.");
        return;
      }

      // ✅ UI seçimi ile DB rolü eşleşmeli (kapı / gate)
      const expected = expectedDbRoleFromUi(userType);
      if (dbRole !== expected) {
        await denyAndSignOut(
          expected === "entrepreneur"
            ? "Bu hesap Girişimci hesabı değil. Danışman girişi ile deneyin."
            : "Bu hesap Danışman hesabı değil. Girişimci girişi ile deneyin."
        );
        return;
      }

      // 4) ProtectedRoute'tan gelen hedef varsa: sadece entrepreneur/advisor dashboard içinde ise kabul et
      const from = (location.state as any)?.from as string | undefined;

      if (from) {
        const ok =
          (dbRole === "entrepreneur" && from.startsWith("/dashboard/entrepreneur")) ||
          (dbRole === "advisor" && from.startsWith("/dashboard/advisor"));

        if (!ok) {
          // güvenli fallback
          navigate(dbRole === "entrepreneur" ? "/dashboard/entrepreneur" : "/dashboard/advisor", { replace: true });
          return;
        }

        navigate(from, { replace: true });
        return;
      }

      // 5) Default route
      navigate(dbRole === "entrepreneur" ? "/dashboard/entrepreneur" : "/dashboard/advisor", { replace: true });
    } catch (e: any) {
      setErrorMsg(e?.message ?? "Giriş başarısız");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-50 via-fuchsia-50 to-pink-50 py-12 px-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-violet-400/20 rounded-full blur-3xl animate-pulse" />
        <div
          className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-fuchsia-400/20 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "1s" }}
        />
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center justify-center gap-2 mb-1">
            <img src="/logo2-Photoroom.png" alt="ScaleVestX Logo" className="h-14 w-14" />
          </Link>
          <h1 className="text-3xl font-semibold text-slate-900 mb-2">Hoş Geldiniz</h1>
          <p className="text-slate-600">Hesabınıza güvenli bir şekilde giriş yapın</p>
        </div>

        <div className="rounded-2xl border border-black/10 bg-white/80 backdrop-blur shadow-xl shadow-black/5">
          <div className="p-6 border-b border-black/5">
            <div className="text-xl font-semibold text-slate-900">Giriş Yap</div>
            <div className="text-sm text-slate-600 mt-1">Hesap türünüzü seçin ve giriş yapın</div>
          </div>

          <div className="p-6 space-y-6">
            {errorMsg ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
                {errorMsg}
              </div>
            ) : null}

            {/* UI only */}
            <div className="space-y-3">
              <div className="text-sm font-semibold text-slate-700">Hesap Türü</div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setUserType("entrepreneur")}
                  className={
                    userType === "entrepreneur"
                      ? "rounded-xl border-2 border-violet-500 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-700"
                      : "rounded-xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  }
                >
                  Girişimci
                </button>

                <button
                  type="button"
                  onClick={() => setUserType("advisor")}
                  className={
                    userType === "advisor"
                      ? "rounded-xl border-2 border-violet-500 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-700"
                      : "rounded-xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  }
                >
                  Danışman
                </button>
              </div>

              <div className="mt-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="font-semibold">Yatırımcı girişi ayrı</div>
                  <div className="text-blue-800/80">
                    Yatırımcı hesabınız varsa{" "}
                    <Link to="/investor-login" className="underline font-semibold">
                      Yatırımcı Girişi
                    </Link>{" "}
                    sayfasını kullanın.
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700" htmlFor="email">
                E-posta
              </label>
              <input
                id="email"
                type="email"
                placeholder="ornek@email.com"
                value={loginData.email}
                onChange={(e) => setLoginData({ ...loginData, email: e.currentTarget.value })}
                className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
                autoComplete="email"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700" htmlFor="password">
                Şifre
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.currentTarget.value })}
                  className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 pr-12 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
                  autoComplete="current-password"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleLogin();
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900"
                  aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.currentTarget.checked)}
                  className="h-4 w-4 rounded border-black/20 accent-violet-600"
                />
                Beni hatırla
              </label>

              <Link to="/forgot-password" className="text-sm font-semibold text-violet-700 hover:underline">
                Şifremi Unuttum
              </Link>
            </div>

            <button
              type="button"
              onClick={handleLogin}
              disabled={!canSubmit || submitting}
              className={
                canSubmit && !submitting
                  ? "w-full rounded-xl bg-violet-600 px-5 py-3.5 text-white font-extrabold hover:bg-violet-700 transition shadow-lg shadow-violet-600/20"
                  : "w-full rounded-xl bg-slate-200 px-5 py-3.5 text-slate-500 font-extrabold cursor-not-allowed"
              }
            >
              {submitting ? "Giriş yapılıyor…" : "Giriş Yap"}
            </button>

            <div className="text-center text-sm text-slate-600">
              Hesabınız yok mu?{" "}
              <Link to={`/register?type=${userType}`} className="text-violet-700 font-semibold hover:underline">
                Kayıt Olun
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center">
          <div className="inline-flex items-center gap-2 text-sm text-slate-500">
            <Shield className="h-4 w-4" />
            <span>256-bit SSL şifreleme ile korunmaktadır</span>
          </div>
        </div>
      </div>
    </div>
  );
}
