import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";

function RoleCard({
  title,
  desc,
  to,
  tag,
}: {
  title: string;
  desc: string;
  to: string;
  tag: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 hover:bg-white/10 transition">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-semibold text-white">{title}</h3>
        <Badge className="border-cyan-500/30 text-cyan-300 bg-cyan-500/10">{tag}</Badge>
      </div>
      <p className="mt-3 text-sm text-white/60 leading-relaxed">{desc}</p>
      <div className="mt-5">
        <Button asChild className="bg-gradient-to-r from-cyan-500 to-violet-500 text-white border-0">
          <Link to={to}>Continue</Link>
        </Button>
      </div>
    </div>
  );
}

export default function RoleSelectPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Choose your role</h1>
        <p className="text-white/60 mt-2">
          Panelleri doğru yönlendirmek için rolünü seç. Sonra auth eklediğimizde otomatik hatırlatacağız.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <RoleCard
          title="Investor"
          desc="Startupları filtrele, MatchScore sonuçlarını yorumla, portföy ve pipeline yönet."
          to="/dashboard/investor"
          tag="Decision"
        />
        <RoleCard
          title="Entrepreneur"
          desc="Profilini oluştur, yatırımcı uyumunu gör, dokümanlarını güçlendir, yatırım sürecini yönet."
          to="/dashboard/entrepreneur"
          tag="Growth"
        />
        <RoleCard
          title="Advisor"
          desc="Girişimcilere mentorluk ver, analizleri yorumla, öneriler ve aksiyonlar üret."
          to="/dashboard/advisor"
          tag="Mentor"
        />
        <RoleCard
          title="Campus Ambassador"
          desc="Topluluk büyüt, başvuruları yönlendir, etkinlik ve kampüs ağını yönet."
          to="/dashboard/campus"
          tag="Community"
        />
      </div>
    </div>
  );
}
