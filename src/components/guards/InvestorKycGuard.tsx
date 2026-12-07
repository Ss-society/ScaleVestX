import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getInvestorKycStatus, type KycStatus } from "../../utils/kycStatus";

export default function InvestorKycGuard({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<KycStatus | null>(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const res = await getInvestorKycStatus();
        if (alive) setStatus(res.status);
      } catch {
        // Hata varsa güvenli tarafa kaç: KYC sayfasına
        if (alive) setStatus("none");
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  if (status === null) {
    return (
      <div className="min-h-screen bg-[#0a0f1e] text-white flex items-center justify-center">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-4">
          Kontrol ediliyor...
        </div>
      </div>
    );
  }

  if (status === "approved") return <>{children}</>;
  if (status === "submitted") return <Navigate to="/investor/kyc/pending" replace />;
  if (status === "rejected") return <Navigate to="/investor/kyc?status=rejected" replace />;
  return <Navigate to="/investor/kyc" replace />;
}
