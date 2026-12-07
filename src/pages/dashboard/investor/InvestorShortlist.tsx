import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card.tsx";
import { Button } from "../../../components/ui/button.tsx";
import { Badge } from "../../../components/ui/badge.tsx";
import { toast } from "sonner";
import { DollarSign, Eye, Trash2, ChevronRight, MapPin } from "lucide-react";

import { startupProfilesMock } from "../../../data/investor.mock";
import { getWatchlistIds, toggleWatchlist, clearWatchlist } from "../../../utils/watchlist";

export default function InvestorShortlist() {
  const navigate = useNavigate();
  const [ids, setIds] = useState<string[]>(() => getWatchlistIds());

  const items = useMemo(() => {
    const set = new Set(ids);
    return startupProfilesMock.filter((s) => set.has(s.id));
  }, [ids]);

  const removeOne = (id: string, name: string) => {
    const res = toggleWatchlist(id);
    setIds(res.ids);
    toast.success(`${name} listeden çıkarıldı`);
  };

  const removeAll = () => {
    clearWatchlist();
    setIds([]);
    toast.success("Takip listesi temizlendi");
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
            <Badge className="bg-gray-700/50 text-gray-200">Shortlist</Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="border-0 bg-transparent text-gray-400 hover:text-white hover:bg-white/5"
              onClick={() => navigate(-1)}
            >
              Geri
            </Button>

            <Button
              size="sm"
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={removeAll}
              disabled={ids.length === 0}
            >
              <Trash2 className="h-4 w-4 mr-2" /> Temizle
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-4">
        <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white flex items-center justify-between">
              <span>Takip Listem</span>
              <span className="text-sm text-gray-400">{items.length} girişim</span>
            </CardTitle>
          </CardHeader>
        </Card>

        {items.length === 0 ? (
          <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
            <CardContent className="p-8 text-center">
              <p className="text-gray-300 mb-2">Takip listen boş.</p>
              <p className="text-sm text-gray-500 mb-4">Matches sayfasından girişim ekleyebilirsin.</p>
              <Button
                className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
                onClick={() => navigate("/investor/matches")}
              >
                Matches’e Git <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {items.map((s) => (
              <Card
                key={s.id}
                className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm hover:border-green-500/50 transition-all"
              >
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl text-white">{s.companyName}</h3>
                        <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">{s.sector}</Badge>
                        <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">{s.stage}</Badge>
                      </div>

                      <div className="flex items-center gap-1 text-xs text-gray-400 mb-2">
                        <MapPin className="h-3 w-3" />
                        <span>{s.location}</span>
                      </div>

                      <p className="text-sm text-gray-300">{s.description}</p>
                    </div>

                    <div className="flex flex-col gap-2 min-w-[220px]">
                      <Button
                        className="bg-[#0f172a] hover:bg-[#1e293b] text-white border border-gray-700 justify-between"
                        onClick={() => navigate("/investor/overview")}
                      >
                        Gör <Eye className="h-4 w-4" />
                      </Button>

                      <Button
                        className="bg-gray-700 hover:bg-gray-600 text-white justify-between"
                        onClick={() => removeOne(s.id, s.companyName)}
                      >
                        Listeden Çıkar <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
