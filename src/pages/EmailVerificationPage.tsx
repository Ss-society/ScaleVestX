import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Mail, Shield, RefreshCw } from "lucide-react";
import { supabase } from "../lib/supabase";
import { getSiteUrl } from "../lib/siteUrl";

type UserType = "entrepreneur" | "advisor";

function isUserType(v: string): v is UserType {
  return v === "entrepreneur" || v === "advisor";
}

export default function EmailVerificationPage() {
  const [searchParams] = useSearchParams();

  const email = useMemo(() => (searchParams.get("email") || "ornek@email.com").trim(), [searchParams]);
  const type = useMemo<UserType>(() => {
    const t = (searchParams.get("type") || "entrepreneur").trim();
    return isUserType(t) ? t : "entrepreneur";
  }, [searchParams]);

  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, []);

  const startCooldown = () => {
    if (cooldown > 0) return;

    setCooldown(20);

    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setCooldown((s) => {
        if (s <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          timerRef.current = null;
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const onResend = async () => {
    if (cooldown > 0 || submitting) return;

    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      // ✅ PROD-SAFE: window.location.origin yerine sabit site URL
      const redirectTo = `${getSiteUrl()}/auth/callback?type=${type}`;

      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: redirectTo },
      });

      if (error) throw error;

      setInfo("Doğrulama e-postasını tekrar gönderdik. Gelen kutunu ve Spam klasörünü kontrol et.");
      startCooldown();
    } catch (e: any) {
      setError(e?.message || "E-posta yeniden gönderilemedi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-slate-900">E-postanı doğrula</h1>
          <p className="text-slate-600 mt-2">
            <span className="font-semibold text-slate-800">{email}</span> adresine doğrulama linki gönderdik.
            <br />
            E-postadaki <span className="font-semibold">“Emailimi Doğrula”</span> butonuna tıkla.
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-black/10 bg-white shadow-xl p-6">
          <div className="mx-auto h-14 w-14 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center mb-4">
            <Mail className="h-7 w-7 text-blue-600" />
          </div>

          {/* Status */}
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {info && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {info}
            </div>
          )}

          {/* Resend */}
          <button
            type="button"
            onClick={onResend}
            disabled={submitting || cooldown > 0}
            className="w-full rounded-xl bg-blue-600 text-white font-extrabold py-4 hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                Gönderiliyor… <RefreshCw className="inline h-5 w-5 ml-2 animate-spin" />
              </>
            ) : cooldown > 0 ? (
              <>
                Yeniden Gönder ({cooldown}s) <RefreshCw className="inline h-5 w-5 ml-2" />
              </>
            ) : (
              <>
                Doğrulama Mailini Yeniden Gönder <RefreshCw className="inline h-5 w-5 ml-2" />
              </>
            )}
          </button>

          <div className="mt-4 text-center text-sm text-slate-600">
            Maili göremiyor musun? Spam / Gereksiz klasörünü kontrol et.
          </div>

          <div className="mt-4 text-center text-sm">
            <Link to={`/register?type=${type}`} className="text-slate-600 hover:underline">
              ← Kayıt sayfasına dön
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <div className="inline-flex items-center gap-2 text-sm text-slate-500">
            <Shield className="h-4 w-4" />
            <span>Tüm verileriniz 256-bit SSL şifreleme ile korunmaktadır</span>
          </div>
        </div>
      </div>
    </div>
  );
}
