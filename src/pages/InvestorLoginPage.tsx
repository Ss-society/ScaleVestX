import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { TrendingUp, Mail, Lock, DollarSign, Target, Shield } from "lucide-react";

function cn(...classes: Array<string | undefined | null | false>) {
  return classes.filter(Boolean).join(" ");
}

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

function normalizeRole(v: any) {
  const r = String(v ?? "").toLowerCase().trim();
  return r;
}

export function InvestorLoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true); // UI-only

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (!email.trim() || !password) {
      setErrorMsg("E-posta ve şifre zorunludur.");
      return;
    }

    try {
      setLoading(true);

      // 1) Auth
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;

      // 2) User kesin gelsin (race fix)
      const user = await getUserWithRetry();
      if (!user) {
        setErrorMsg("Oturum oluşturulamadı. Lütfen tekrar deneyin.");
        return;
      }

      // 3) profiles.role çek (KRİTİK: user_id ile)
      const { data: profile, error: pErr } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (pErr) {
        await supabase.auth.signOut();
        setErrorMsg("Profil okunamadı. Lütfen tekrar deneyin.");
        return;
      }

      const role = normalizeRole(profile?.role);

      // Profil/rol yoksa: güvenli çık
      if (!role) {
        await supabase.auth.signOut();
        setErrorMsg("Hesap rolü bulunamadı. Lütfen kendi giriş sayfanızı kullanın.");
        return;
      }

      // ✅ SADECE INVESTOR İZİN
      if (role !== "investor") {
        await supabase.auth.signOut();
        setErrorMsg("Bu giriş sayfası sadece Yatırımcı hesapları içindir.");
        return;
      }

      // ✅ investor ise gir
      navigate("/dashboard/investor", { replace: true });
    } catch (err: any) {
      setErrorMsg(err?.message || "Giriş yapılamadı.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 w-screen h-screen bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-emerald-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Tech Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(5,150,105,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(5,150,105,0.05)_1px,transparent_1px)] bg-[size:4rem_4rem]" />

      {/* Floating Particles */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-emerald-400 rounded-full animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      <div className="w-full max-w-6xl grid md:grid-cols-2 gap-8 items-center relative z-10">
        {/* Left Side - Branding */}
        <div className="text-white space-y-8 hidden md:block">
          <div>
            <Link to="/">
              <span className="text-4xl bg-gradient-to-r from-emerald-400 to-amber-400 bg-clip-text text-transparent">
                ScaleVestX
              </span>
            </Link>
          </div>

          <div>
            <h1 className="text-5xl mb-4 leading-tight">
              <span className="text-white">Yatırım</span>
              <br />
              <span className="bg-gradient-to-r from-emerald-400 to-amber-400 bg-clip-text text-transparent">
                Fırsatlarını Keşfet
              </span>
            </h1>
            <p className="text-xl text-gray-300 leading-relaxed">
              Güven ve istikrar ile büyüyen girişimcilere yatırım yapın. AI destekli eşleştirme ile doğru fırsatları
              bulun.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Shield, label: "Güvenli Yatırım", desc: "KYC Doğrulama" },
              { icon: TrendingUp, label: "Büyüme Odaklı", desc: "Yüksek Potansiyel" },
              { icon: Target, label: "Akıllı Eşleştirme", desc: "AI Destekli" },
              { icon: DollarSign, label: "Şeffaf Süreç", desc: "Anlık Raporlama" },
            ].map((item, i) => (
              <div
                key={i}
                className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 backdrop-blur-sm"
              >
                <item.icon className="h-8 w-8 text-emerald-400 mb-2" />
                <h3 className="text-sm mb-1">{item.label}</h3>
                <p className="text-xs text-gray-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side - Login Form */}
        <Card className="border border-gray-700/50 bg-[#1e293b]/80 backdrop-blur-xl shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl text-white">Yatırımcı Girişi</CardTitle>
            <div className="h-2" />
            <CardDescription className="text-gray-400">
              Hesabınıza giriş yapın veya yeni hesap oluşturun
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form className="space-y-4" onSubmit={handleLogin}>
              <div className="space-y-2">
                <Label htmlFor="login-email" className="text-gray-300">
                  E-posta
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="yatirimci@email.com"
                    className="pl-10 bg-[#0f172a] border-gray-700 text-white"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="login-password" className="text-gray-300">
                  Şifre
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="••••••••"
                    className="pl-10 bg-[#0f172a] border-gray-700 text-white"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="remember"
                    className="border-gray-600"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />
                  <label htmlFor="remember" className="text-sm text-gray-400 cursor-pointer">
                    Beni hatırla
                  </label>
                </div>
                <Link to="/forgot-password" className="text-sm text-emerald-400 hover:text-emerald-300">
                  Şifremi unuttum
                </Link>
              </div>

              {errorMsg ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  {errorMsg}
                </div>
              ) : null}

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-emerald-600 to-amber-600 hover:opacity-90 text-white disabled:opacity-50"
                size="lg"
              >
                {loading ? "Giriş yapılıyor..." : "Giriş Yap"}
              </Button>
            </form>

            {/* Bottom Links */}
            <div className="mt-6 pt-6 border-t border-gray-700/50">
              <p className="text-center text-sm text-gray-400">
                Yatırımcı değil misiniz?{" "}
                <Link to="/investor/register" className="text-emerald-400 hover:text-emerald-300 font-semibold">
                  Buradan kayıt olun
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* =====================================================================================
   UI FALLBACKS (shadcn/ui yoksa hata vermesin diye)
===================================================================================== */

/* Button */
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: "default" | "lg" | "sm";
};
function Button({ className, size = "default", ...props }: ButtonProps) {
  const sizes =
    size === "lg"
      ? "h-11 px-6 text-base rounded-md"
      : size === "sm"
      ? "h-8 px-3 text-sm rounded-md"
      : "h-10 px-4 text-sm rounded-md";
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center font-semibold transition disabled:opacity-50 disabled:pointer-events-none",
        sizes,
        className
      )}
    />
  );
}

/* Input */
type InputProps = React.InputHTMLAttributes<HTMLInputElement>;
function Input({ className, ...props }: InputProps) {
  return (
    <input
      {...props}
      className={cn("w-full h-10 rounded-md border px-3 outline-none focus:ring-0 focus:border-emerald-500/60", className)}
    />
  );
}

/* Label */
type LabelProps = React.LabelHTMLAttributes<HTMLLabelElement>;
function Label({ className, ...props }: LabelProps) {
  return <label {...props} className={cn("text-sm font-medium", className)} />;
}

/* Checkbox */
type CheckboxProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">;
function Checkbox({ className, ...props }: CheckboxProps) {
  return <input type="checkbox" {...props} className={cn("h-4 w-4 rounded border bg-transparent accent-emerald-600", className)} />;
}

/* Card */
type DivProps = React.HTMLAttributes<HTMLDivElement>;
function Card({ className, ...props }: DivProps) {
  return <div {...props} className={cn("rounded-xl", className)} />;
}
function CardHeader({ className, ...props }: DivProps) {
  return <div {...props} className={cn("p-6 pb-3", className)} />;
}
function CardContent({ className, ...props }: DivProps) {
  return <div {...props} className={cn("p-6 pt-3", className)} />;
}
function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 {...props} className={cn("font-bold leading-none tracking-tight", className)} />;
}
function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p {...props} className={cn("text-sm", className)} />;
}
