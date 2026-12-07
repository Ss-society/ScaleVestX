import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card.tsx";
import { Button } from "../../../components/ui/button.tsx";
import { Badge } from "../../../components/ui/badge.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../components/ui/select.tsx";
import { getWatchlistIds, toggleWatchlist as toggleWL } from "../../../utils/watchlist";
import { buildXai } from "../../../utils/xai";



import { toast } from "sonner";
import {
  Crown,
  Lock,
  Sparkles,
  Filter,
  Search,
  MapPin,
  Target,
  Users,
  Shield,
  DollarSign,
  ChevronRight,
} from "lucide-react";

import {
  startupProfilesMock,
  investorMatchScoreMock,
} from "../../../data/investor.mock";

export default function InvestorMatches() {
  const navigate = useNavigate();

  // MVP: Pro/Free state (sonra auth/profile’dan gelir)
  const [isPro, setIsPro] = useState(false);
  const [showProModal, setShowProModal] = useState(false);

  // Filters
  const [selectedSector, setSelectedSector] = useState("all");
  const [selectedStage, setSelectedStage] = useState("all");
  const [selectedRange, setSelectedRange] = useState("all");

  // Search
  const [query, setQuery] = useState("");

  // Watchlist (MVP local state)
  const [watchlist, setWatchlist] = useState<Record<string, boolean>>(() => {
  const ids = getWatchlistIds();
  return Object.fromEntries(ids.map((id) => [id, true]));
});

  const startups = startupProfilesMock;
  const investorScore = investorMatchScoreMock;

  // MVP: sabit bir match yüzdesi üret (sonra algoritmadan gelecek)
  const getMockMatchPercent = (id: string) => {
    // id bazlı deterministik küçük fark
    const base = 86;
    const bump = (parseInt(id, 10) * 3) % 10; // 0..9
    return Math.min(96, base + bump);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return startups.filter((s) => {
      if (selectedSector !== "all" && s.sector !== selectedSector) return false;
      if (selectedStage !== "all" && s.stage !== selectedStage) return false;
      if (selectedRange !== "all" && s.rangeKey !== selectedRange) return false;

      if (q) {
        const hay = `${s.companyName} ${s.founderName} ${s.sector} ${s.stage} ${s.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [startups, selectedSector, selectedStage, selectedRange, query]);

  const handleUpgradeToPro = () => {
    setIsPro(true);
    setShowProModal(false);
    toast.success("Pro üyeliğe yükseltildiniz!");
  };

  const toggleWatchlist = (id: string, name: string) => {
  const res = toggleWL(id);
  setWatchlist(Object.fromEntries(res.ids.map((x) => [x, true])));
  toast.success(`${name} ${res.nowInWatchlist ? "takip listesine eklendi" : "listeden çıkarıldı"}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0f1e] via-[#0f1629] to-[#0a0f1e]">
      {/* Top bar */}
      <div className="border-b border-gray-800/50 bg-[#0f1629]/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-green-500 to-yellow-500 flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl text-white">ScaleVestX</span>
            </Link>

            <Badge className="bg-green-500/20 text-green-300 border-green-500/30">Matches</Badge>

            {!isPro && <Badge className="bg-gray-700/50 text-gray-300">Free</Badge>}
            {isPro && (
              <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                <Crown className="h-3 w-3 mr-1" /> Pro
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-3">
            {!isPro && (
              <Button
                onClick={() => setShowProModal(true)}
                className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
              >
                <Crown className="h-4 w-4 mr-2" /> Pro'ya Geç
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              className="border-0 bg-transparent text-gray-400 hover:text-white hover:bg-white/5"
              onClick={() => navigate(-1)}
            >
              Geri
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6">
        {/* Header cards */}
        <div className="grid grid-cols-12 gap-6">
          <Card className="col-span-12 lg:col-span-4 border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-green-400" />
                Profil Uyum Skoru
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl text-white mb-2">{investorScore.overall}</div>
              <p className="text-sm text-gray-400">{investorScore.description}</p>
            </CardContent>
          </Card>

          <Card className="col-span-12 lg:col-span-8 border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Filter className="h-5 w-5" /> Filtreler ve Arama
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <Select value={selectedSector} onValueChange={setSelectedSector}>
                  <SelectTrigger className="bg-[#0f172a] border-gray-700 text-white">
                    <SelectValue placeholder="Sektör" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1e293b] border-gray-700">
                    <SelectItem value="all">Tüm Sektörler</SelectItem>
                    <SelectItem value="E-Ticaret & AI">E-Ticaret & AI</SelectItem>
                    <SelectItem value="SaaS">SaaS</SelectItem>
                    <SelectItem value="FinTech">FinTech</SelectItem>
                    <SelectItem value="HealthTech">HealthTech</SelectItem>
                    <SelectItem value="EdTech">EdTech</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={selectedStage} onValueChange={setSelectedStage}>
                  <SelectTrigger className="bg-[#0f172a] border-gray-700 text-white">
                    <SelectValue placeholder="Aşama" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1e293b] border-gray-700">
                    <SelectItem value="all">Tüm Aşamalar</SelectItem>
                    <SelectItem value="MVP">MVP</SelectItem>
                    <SelectItem value="Seed">Seed</SelectItem>
                    <SelectItem value="Series A">Series A</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={selectedRange} onValueChange={setSelectedRange}>
                  <SelectTrigger className="bg-[#0f172a] border-gray-700 text-white">
                    <SelectValue placeholder="Aralık" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1e293b] border-gray-700">
                    <SelectItem value="all">Tüm Aralıklar</SelectItem>
                    <SelectItem value="0-3">₺0 - ₺3M</SelectItem>
                    <SelectItem value="3-5">₺3M - ₺5M</SelectItem>
                    <SelectItem value="5-10">₺5M - ₺10M</SelectItem>
                    <SelectItem value="10+">₺10M+</SelectItem>
                  </SelectContent>
                </Select>

                <div className="relative">
                  <Search className="h-4 w-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Şirket, sektör, konum..."
                    className="w-full rounded-lg bg-[#0f172a] border border-gray-700 text-white text-sm pl-9 pr-3 py-2 outline-none"
                  />
                </div>
              </div>

              <div className="mt-3 text-sm text-gray-400">
                Eşleşmeler: <span className="text-white">{filtered.length}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Match list */}
        <div className="space-y-4">
          {filtered.map((s) => {
            const match = getMockMatchPercent(s.id);
            const xai = buildXai(s);

            return (
              <Card
                key={s.id}
                className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm hover:border-green-500/50 transition-all"
              >
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl text-white">{s.companyName}</h3>

                        {isPro ? (
                          <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                            <Sparkles className="h-3 w-3 mr-1" />
                            {match}% Match
                          </Badge>
                        ) : (
                          <Badge className="bg-gray-700/50 text-gray-300">Uyum</Badge>
                        )}

                        {!isPro && (
                          <Lock className="h-4 w-4 text-gray-600" />
                        )}
                      </div>

                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">{s.sector}</Badge>
                        <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">{s.stage}</Badge>
                        <div className="flex items-center gap-1 text-xs text-gray-400">
                          <MapPin className="h-3 w-3" />
                          <span>{s.location}</span>
                        </div>
                      </div>

                      <p className="text-sm text-gray-300 mb-3">{s.description}</p>

                      <div className="flex items-center gap-2 text-sm text-gray-300">
                        <DollarSign className="h-4 w-4 text-yellow-400" />
                        <span>{s.investmentRange}</span>
                      </div>

                      {/* Metrics */}
                      <div className="grid grid-cols-3 gap-3 mt-4">
                        <div className={`p-3 rounded-lg text-center ${!isPro ? "blur-sm" : ""}`}>
                          <div className="flex items-center justify-center gap-1 mb-1">
                            <Shield className="h-4 w-4 text-yellow-400" />
                            <span className="text-xs text-gray-400">Risk</span>
                          </div>
                          <div className="text-xl text-white">{s.metrics.risk}</div>
                        </div>

                        <div className={`p-3 rounded-lg text-center ${!isPro ? "blur-sm" : ""}`}>
                          <div className="flex items-center justify-center gap-1 mb-1">
                            <Users className="h-4 w-4 text-blue-400" />
                            <span className="text-xs text-gray-400">Ekip</span>
                          </div>
                          <div className="text-xl text-white">{s.metrics.team}</div>
                        </div>

                        <div className={`p-3 rounded-lg text-center ${!isPro ? "blur-sm" : ""}`}>
                          <div className="flex items-center justify-center gap-1 mb-1">
                            <Target className="h-4 w-4 text-purple-400" />
                            <span className="text-xs text-gray-400">Market</span>
                          </div>
                          <div className="text-xl text-white">{s.metrics.marketFit}</div>
                        </div>
                      </div>

                      {!isPro && (
                        <div className="mt-4">
                          <Button
                            size="sm"
                            onClick={() => setShowProModal(true)}
                            className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
                          >
                            <Crown className="h-4 w-4 mr-2" />
                            Pro ile Detayları Aç
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2 min-w-[220px]">
                      <Button
                        onClick={() => navigate("/investor/overview")}
                        className="bg-[#0f172a] hover:bg-[#1e293b] text-white border border-gray-700 justify-between"
                      >
                        Detaya Git <ChevronRight className="h-4 w-4" />
                      </Button>

                      <Button
                        onClick={() => toggleWatchlist(s.id, s.companyName)}
                        className="bg-gray-700 hover:bg-gray-600 text-white justify-between"
                      >
                        {watchlist[s.id] ? "Takipten Çıkar" : "Takip Listesine Ekle"}
                        <ChevronRight className="h-4 w-4" />
                      </Button>

                      {isPro && (
                        <Button
                          className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white justify-between"
                          onClick={() => toast.info("MVP: Karar ekranı sonraki adım")}
                        >
                          Karar Ver <ChevronRight className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Pro modal (minimal) */}
        {showProModal && (
          <div className="fixed inset-0 z-[999] bg-black/60 flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-xl border border-gray-700 bg-[#1e293b] text-white p-6">
              <div className="flex items-center gap-2 text-xl font-semibold mb-2">
                <Crown className="h-6 w-6 text-yellow-500" /> Pro Üyeliğe Geç
              </div>
              <div className="text-sm text-gray-400 mb-4">
                Detaylı MatchScore, metrikler ve karar araçları Pro’da.
              </div>

              <div className="space-y-2 mb-4">
                {[
                  "Detaylı eşleşme yüzdesi",
                  "Skor açıklamaları (XAI)",
                  "Karşılaştırma & portföy içgörüleri",
                  "Gelişmiş filtreleme",
                ].map((t, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-gray-300">
                    <Sparkles className="h-4 w-4 text-yellow-400" />
                    <span>{t}</span>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  className="border-gray-700 bg-transparent hover:bg-white/5 text-white"
                  onClick={() => setShowProModal(false)}
                >
                  Kapat
                </Button>
                <Button
                  className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
                  onClick={handleUpgradeToPro}
                >
                  Yükselt
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
