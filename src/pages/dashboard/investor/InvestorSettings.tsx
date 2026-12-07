import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card.tsx";
import { Button } from "../../../components/ui/button.tsx";
import { Badge } from "../../../components/ui/badge.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../components/ui/select.tsx";

import { toast } from "sonner";
import {
  DollarSign,
  Settings,
  Bell,
  Shield,
  Crown,
  LogOut,
  Save,
  Trash2,
} from "lucide-react";

import { investorProfileMock } from "../../../data/investor.mock";

// Panel üst bar icon buton standardı (beyazı da çözer)
const iconBtn =
  "border-0 bg-transparent text-gray-400 hover:text-white hover:bg-white/5";

export default function InvestorSettings() {
  const navigate = useNavigate();

  // MVP: local state
  const [isPro, setIsPro] = useState(false);

  // Profil
  const [name, setName] = useState(investorProfileMock.name);
  const [email, setEmail] = useState(investorProfileMock.email);
  const [company, setCompany] = useState("TechVentures Capital");
  const [title, setTitle] = useState("Partner");

  // Tercihler
  const [preferredSector, setPreferredSector] = useState("all");
  const [preferredStage, setPreferredStage] = useState("all");
  const [ticketSize, setTicketSize] = useState("3-5");

  // Bildirim
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifProduct, setNotifProduct] = useState(false);

  const saveAll = () => {
    toast.success("Ayarlar kaydedildi (M知道P: local state)");
  };

  const upgradeToPro = () => {
    setIsPro(true);
    toast.success("Pro aktif edildi (MVP)");
  };

  const logout = () => {
    toast.info("Çıkış (MVP)");
    navigate("/");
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

            <Badge className="bg-gray-700/50 text-gray-200 flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </Badge>

            {!isPro && <Badge className="bg-gray-700/50 text-gray-300">Free</Badge>}
            {isPro && (
              <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                <Crown className="h-3 w-3 mr-1" /> Pro
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className={iconBtn}
              onClick={() => toast.info("Bildirimler (MVP)")}
            >
              <Bell className="h-5 w-5" />
            </Button>

            {!isPro && (
              <Button
                onClick={upgradeToPro}
                className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
              >
                <Crown className="h-4 w-4 mr-2" />
                Pro'ya Geç
              </Button>
            )}

            <Button variant="outline" size="sm" className={iconBtn} onClick={logout}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6 max-w-5xl">
        {/* Profil */}
        <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white">Profil</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-400">İsim</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full mt-1 p-2 rounded-lg bg-[#0f172a] border border-gray-700 text-white outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-gray-400">E-posta</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full mt-1 p-2 rounded-lg bg-[#0f172a] border border-gray-700 text-white outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-gray-400">Firma</label>
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full mt-1 p-2 rounded-lg bg-[#0f172a] border border-gray-700 text-white outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-gray-400">Ünvan</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full mt-1 p-2 rounded-lg bg-[#0f172a] border border-gray-700 text-white outline-none"
                />
              </div>
            </div>

            <Button
              onClick={saveAll}
              className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
            >
              <Save className="h-4 w-4 mr-2" />
              Kaydet
            </Button>
          </CardContent>
        </Card>

        {/* Yatırım Tercihleri */}
        <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white">Yatırım Tercihleri</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-6 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm text-gray-400">Sektör</label>
              <Select value={preferredSector} onValueChange={setPreferredSector}>
                <SelectTrigger className="mt-1 bg-[#0f172a] border-gray-700 text-white">
                  <SelectValue placeholder="Sektör" />
                </SelectTrigger>
                <SelectContent className="bg-[#1e293b] border-gray-700">
                  <SelectItem value="all">Tümü</SelectItem>
                  <SelectItem value="SaaS">SaaS</SelectItem>
                  <SelectItem value="FinTech">FinTech</SelectItem>
                  <SelectItem value="E-Ticaret & AI">E-Ticaret & AI</SelectItem>
                  <SelectItem value="HealthTech">HealthTech</SelectItem>
                  <SelectItem value="EdTech">EdTech</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm text-gray-400">Aşama</label>
              <Select value={preferredStage} onValueChange={setPreferredStage}>
                <SelectTrigger className="mt-1 bg-[#0f172a] border-gray-700 text-white">
                  <SelectValue placeholder="Aşama" />
                </SelectTrigger>
                <SelectContent className="bg-[#1e293b] border-gray-700">
                  <SelectItem value="all">Tümü</SelectItem>
                  <SelectItem value="MVP">MVP</SelectItem>
                  <SelectItem value="Seed">Seed</SelectItem>
                  <SelectItem value="Series A">Series A</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm text-gray-400">Ticket Size</label>
              <Select value={ticketSize} onValueChange={setTicketSize}>
                <SelectTrigger className="mt-1 bg-[#0f172a] border-gray-700 text-white">
                  <SelectValue placeholder="Ticket" />
                </SelectTrigger>
                <SelectContent className="bg-[#1e293b] border-gray-700">
                  <SelectItem value="0-3">₺0 - ₺3M</SelectItem>
                  <SelectItem value="3-5">₺3M - ₺5M</SelectItem>
                  <SelectItem value="5-10">₺5M - ₺10M</SelectItem>
                  <SelectItem value="10+">₺10M+</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-3">
              <Button
                onClick={saveAll}
                className="bg-[#0f172a] hover:bg-[#1e293b] text-white border border-gray-700"
              >
                Kaydet
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Bildirimler */}
        <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white">Bildirimler</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <label className="flex items-center justify-between p-3 rounded-lg bg-[#0f172a]/60 border border-gray-700">
              <div>
                <div className="text-white text-sm">E-posta bildirimleri</div>
                <div className="text-gray-500 text-xs">Yeni eşleşmeler ve mesajlar</div>
              </div>
              <input
                type="checkbox"
                checked={notifEmail}
                onChange={(e) => setNotifEmail(e.target.checked)}
                className="h-5 w-5"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-lg bg-[#0f172a]/60 border border-gray-700">
              <div>
                <div className="text-white text-sm">Ürün duyuruları</div>
                <div className="text-gray-500 text-xs">Yeni özellikler, sürümler</div>
              </div>
              <input
                type="checkbox"
                checked={notifProduct}
                onChange={(e) => setNotifProduct(e.target.checked)}
                className="h-5 w-5"
              />
            </label>
          </CardContent>
        </Card>

        {/* Güvenlik */}
        <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Güvenlik
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              className="bg-[#0f172a] hover:bg-[#1e293b] text-white border border-gray-700"
              onClick={() => toast.info("MVP: Şifre değiştir ekranı sonraki faz")}
            >
              Şifreyi Değiştir (MVP)
            </Button>
            <Button
              className="bg-[#0f172a] hover:bg-[#1e293b] text-white border border-gray-700"
              onClick={() => toast.info("MVP: 2FA sonraki faz")}
            >
              2FA Aç (MVP)
            </Button>
          </CardContent>
        </Card>

        {/* Danger zone */}
        <Card className="border border-red-500/20 bg-[#1e293b]/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-red-400" />
              Danger Zone
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => toast.info("MVP: Hesap silme sonraki faz")}
            >
              Hesabı Sil (MVP)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
