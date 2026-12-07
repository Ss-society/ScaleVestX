import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getInvestorKycStatus } from "../utils/kycStatus";

export default function KycPendingPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const { status } = await getInvestorKycStatus();
      if (status === "approved") navigate("/dashboard/investor", { replace: true });
      if (status === "rejected") navigate("/investor/kyc?status=rejected", { replace: true });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // ilk kontrol
    refresh();
    // polling
    const t = setInterval(() => refresh(), 15000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0f1e] via-[#0f1629] to-[#0a0f1e] text-white">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl">
          <h1 className="text-3xl font-semibold">KYC Incelemede</h1>
          <p className="mt-2 text-white/70">
            Belgelerin alindi. Inceleme bitince otomatik yonlendirileceksin.
          </p>

          <div className="mt-8 flex justify-end">
            <button
              onClick={refresh}
              disabled={loading}
              className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm hover:bg-white/15 disabled:opacity-60"
            >
              {loading ? "Kontrol ediliyor..." : "Yenile"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
