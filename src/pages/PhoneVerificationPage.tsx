import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Smartphone, Shield, ArrowRight } from "lucide-react";

type UserType = "entrepreneur" | "advisor";

export default function PhoneVerificationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const email = searchParams.get("email") || "ornek@email.com";
  const type = (searchParams.get("type") || "entrepreneur") as UserType;

  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(false);

  const [code, setCode] = useState("");
  const canSend = useMemo(() => phone.trim().length >= 10, [phone]);
  const canVerify = useMemo(() => code.trim().length === 6, [code]);

  const goNext = () => {
    // MVP: doğrulama sonrası direkt login’e dönelim (istersen dashboard’a da atabiliriz)
    navigate(`/login`);
  };

  const onSend = () => {
    if (!canSend) return;
    setSent(true);
  };

  const onVerify = () => {
    if (!canVerify) return;
    goNext();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center justify-center gap-2 mb-6">
            <img src="/scalevestx_icon.svg" alt="ScaleVestX" className="h-10 w-10"/>
          </Link>

          <h1 className="text-2xl font-semibold text-slate-900">Telefon Doğrulama (Opsiyonel)</h1>
          <p className="text-slate-600 mt-2">
            Hesap güvenliğini artırmak için telefon numaranızı doğrulayabilirsiniz.
          </p>
        </div>

        <div className="rounded-2xl border border-black/10 bg-white shadow-xl p-6">
          <div className="mx-auto h-14 w-14 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center mb-4">
            <Smartphone className="h-7 w-7 text-blue-600" />
          </div>

          {!sent ? (
            <>
              <label className="text-sm font-semibold text-slate-700">Telefon Numarası</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.currentTarget.value)}
                placeholder="+90 5XX XXX XX XX"
                className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />

              <button
                type="button"
                onClick={onSend}
                disabled={!canSend}
                className="mt-5 w-full rounded-xl bg-blue-600 text-white font-extrabold py-4 hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                SMS Kodu Gönder <ArrowRight className="inline h-5 w-5 ml-2" />
              </button>

              <button
                type="button"
                onClick={goNext}
                className="mt-3 w-full rounded-xl border border-black/10 bg-white font-semibold py-4 hover:bg-slate-50 transition"
              >
                Şimdilik Atla
              </button>

              <div className="mt-4 text-center text-xs text-slate-500">
                Email: <span className="font-semibold">{email}</span>
              </div>
            </>
          ) : (
            <>
              <label className="text-sm font-semibold text-slate-700">SMS Kodu</label>
              <input
                value={code}
                onChange={(e) => setCode(e.currentTarget.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                placeholder="000000"
                className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-4 text-center text-2xl tracking-[0.4em] text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />

              <button
                type="button"
                onClick={onVerify}
                disabled={!canVerify}
                className="mt-5 w-full rounded-xl bg-blue-600 text-white font-extrabold py-4 hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Doğrula <ArrowRight className="inline h-5 w-5 ml-2" />
              </button>

              <button
                type="button"
                onClick={goNext}
                className="mt-3 w-full rounded-xl border border-black/10 bg-white font-semibold py-4 hover:bg-slate-50 transition"
              >
                Şimdilik Atla
              </button>

              <div className="mt-4 text-center text-xs text-slate-500">
                Kod gelmedi mi? <button className="font-semibold text-blue-600 hover:underline">Yeniden Gönder</button>
              </div>
            </>
          )}
        </div>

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
