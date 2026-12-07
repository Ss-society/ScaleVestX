import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Avatar, AvatarFallback } from "../../components/ui/avatar";
import { Progress } from "../../components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../components/ui/dialog";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Mail,
  MessageSquare,
  Bell,
  Calendar,
  Lock,
  Crown,
  Settings,
  LogOut,
  ChevronRight,
  Trophy,
  CheckCircle2,
  Clock,
  Share2,
  Gift,
  MapPin,
  GraduationCap,
  Edit,
  Send,
  Plus,
  BarChart3,
  Users,
  Zap,
} from "lucide-react";

/**
 * ✅ THEME-SAFE DASHBOARD SHELL
 * - Dark theme varsa bile bu sayfa light olarak görünür.
 */
function LightShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full !bg-[#F7F8FA] !text-slate-900 [color-scheme:light]">
      <div className="min-h-screen w-full">{children}</div>
    </div>
  );
}

export function CampusAmbassadorDashboard() {
  const navigate = useNavigate();
  const [isPro, setIsPro] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [showProfileEditDialog, setShowProfileEditDialog] = useState(false);
  const [showMessageDialog, setShowMessageDialog] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<any>(null);
  const [showEventDialog, setShowEventDialog] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [showNewEventDialog, setShowNewEventDialog] = useState(false);
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [showRewardsDialog, setShowRewardsDialog] = useState(false);

  // ✅ tasarım tokenları (4. ekran gibi daha tok görünüm)
  const cardStrong =
    "bg-white border border-slate-200 shadow-md hover:shadow-lg transition-shadow rounded-2xl";
  const cardInner =
    "bg-white border border-slate-200/70 shadow-sm hover:shadow-md transition-shadow rounded-xl";
  const titleText = "text-[#1D3557] !text-[#1D3557]";
  const bodyText = "text-slate-700 !text-slate-700";
  const mutedText = "text-slate-500 !text-slate-500";

  const messages = [
    {
      name: "ScaleVestX Team",
      sender: "Platform Yönetimi",
      message: "Yeni görev: Kampüs etkinliği",
      time: "1s önce",
      unread: true,
      type: "system",
    },
    {
      name: "Mentor Ahmet",
      sender: "Mehmet Kaya",
      message: "Harika iş çıkarıyorsun!",
      time: "2s önce",
      unread: true,
      type: "mentor",
    },
    {
      name: "Diğer Elçiler",
      sender: "Elçi Grubu",
      message: "Toplantı bugün 15:00'te",
      time: "4s önce",
      unread: false,
      type: "group",
    },
  ];

  const upcomingEvents = [
    {
      id: "1",
      title: "Kampüs Networking",
      date: "15 Eki 2025",
      time: "14:00",
      location: "Ana Kampüs",
      participants: 45,
      status: "upcoming",
      description: "Girişimciler ve yatırımcılar için networking etkinliği",
    },
    {
      id: "2",
      title: "Workshop: Girişimcilik",
      date: "18 Eki 2025",
      time: "16:30",
      location: "Konferans Salonu",
      participants: 60,
      status: "upcoming",
      description: "Girişimcilik temellerini öğrenme workshop'u",
    },
    {
      id: "3",
      title: "Yatırımcı Buluşması",
      date: "22 Eki 2025",
      time: "18:00",
      location: "İnovasyon Merkezi",
      participants: 30,
      status: "upcoming",
      description: "Angel yatırımcılar ile buluşma etkinliği",
    },
  ];

  const monthlyStats = [
    {
      label: "Toplam Davet",
      value: 32,
      target: 50,
      icon: Users,
      color: "text-blue-600",
    },
    {
      label: "Kayıtlı Kullanıcı",
      value: 18,
      target: 30,
      icon: CheckCircle2,
      color: "text-green-600",
    },
    {
      label: "Düzenlenen Etkinlik",
      value: 3,
      target: 4,
      icon: Calendar,
      color: "text-purple-600",
    },
    { label: "Toplam Puan", value: 850, icon: Trophy, color: "text-orange-600" },
  ];

  const tasks = [
    {
      id: "1",
      title: "Kampüs Etkinliği Planla",
      deadline: "15 Eki 2025",
      points: 200,
      status: "pending",
      description: "50+ katılımcılı bir networking etkinliği düzenle",
    },
    {
      id: "2",
      title: "Sosyal Medya Paylaşımı",
      deadline: "12 Eki 2025",
      points: 50,
      status: "completed",
      description: "ScaleVestX hakkında Instagram'da paylaşım yap",
    },
    {
      id: "3",
      title: "5 Yeni Üye Davet Et",
      deadline: "20 Eki 2025",
      points: 150,
      status: "pending",
      description: "Kampüsten 5 yeni üye kaydı sağla",
    },
  ];

  const leaderboard = [
    {
      rank: 1,
      name: "Ayşe Yılmaz",
      university: "Boğaziçi Üniversitesi",
      points: 1250,
      avatar: "AY",
    },
    { rank: 2, name: "Mehmet Kaya", university: "İTÜ", points: 1180, avatar: "MK" },
    { rank: 3, name: "Zeynep Demir", university: "ODTÜ", points: 1050, avatar: "ZD" },
    {
      rank: 4,
      name: "Sen",
      university: "Koç Üniversitesi",
      points: 850,
      isCurrentUser: true,
      avatar: "EA",
    },
  ];

  const rewards = [
    { title: "Elçi Rozeti", type: "Badge", unlocked: true, points: 0 },
    { title: "50 Davet Ödülü", type: "Achievement", unlocked: false, points: 200 },
    { title: "Etkinlik Uzmanı", type: "Badge", unlocked: true, points: 150 },
    { title: "Global Zirve Daveti", type: "Reward", unlocked: false, points: 500 },
  ];

  const handleEditProfile = () => setShowProfileEditDialog(true);

  const handleSaveProfile = () => {
    toast.success("Profil güncellendi!");
    setShowProfileEditDialog(false);
  };

  const handleOpenMessage = (msg: any) => {
    setSelectedMessage(msg);
    setShowMessageDialog(true);
  };

  const handleReplyMessage = () => {
    toast.success("Mesaj gönderildi!");
    setShowMessageDialog(false);
  };

  const handleViewEvent = (event: any) => {
    setSelectedEvent(event);
    setShowEventDialog(true);
  };

  const handleRegisterEvent = (event: any) => {
    toast.success(`${event.title} etkinliğine kaydoldunuz!`);
    setShowEventDialog(false);
  };

  const handleStartTask = (task: any) => {
    toast.success(`${task.title} görevine başladınız!`);
  };

  const handleNewEvent = () => setShowNewEventDialog(true);

  const handleCreateEvent = () => {
    toast.success("Yeni etkinlik oluşturuldu!");
    setShowNewEventDialog(false);
  };

  const handleInviteMember = () => setShowInviteDialog(true);

  const handleSendInvite = () => {
    toast.success("Davetiye gönderildi!");
    setShowInviteDialog(false);
  };

  const handleShareSocial = () => toast.success("Sosyal medya paylaşımı hazırlandı!");
  const handleViewRewards = () => setShowRewardsDialog(true);

  const handleViewAllEvents = () => navigate("/campus-events");
  const handleViewAllNotifications = () => navigate("/notifications");
  const handleOpenSettings = () => navigate("/settings");
  const handleOpenNotifications = () => toast.info("Bildirimler açıldı");

  // ✅ dialoglarda görünmeme olmasın diye “light content + yüksek z-index”
  const dialogContentFix =
    "bg-white text-slate-900 border border-slate-200 shadow-2xl z-[100]";

  return (
    <LightShell>
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/">
              <span className="text-2xl bg-gradient-to-r from-[#1D3557] to-[#FF9C42] bg-clip-text text-transparent">
                ScaleVestX
              </span>
            </Link>
            <Badge className="bg-[#1D3557] text-white">Kampüs Elçisi</Badge>
          </div>

          <div className="flex items-center gap-3">
            {!isPro && (
              <Button
                onClick={() => setShowProModal(true)}
                className="bg-[#4DA6FF] hover:bg-[#4DA6FF]/90 text-white shadow-lg gap-2 transition-all hover:shadow-[0_0_20px_rgba(255,156,66,0.5)]"
              >
                <Crown className="h-4 w-4" />
                <span>Pro'ya Geç</span>
              </Button>
            )}

            {isPro && (
              <Badge className="bg-gradient-to-r from-[#4DA6FF] to-[#FF9C42] text-white px-4 py-2 gap-2">
                <Crown className="h-4 w-4" />
                Pro Elçi
              </Badge>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="text-slate-600 hover:text-[#1D3557] relative"
              onClick={handleOpenNotifications}
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-1 right-1 h-2 w-2 bg-[#FF9C42] rounded-full" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="text-slate-600 hover:text-[#1D3557]"
              onClick={handleOpenSettings}
            >
              <Settings className="h-5 w-5" />
            </Button>

            <Link to="/login">
              <Button variant="ghost" className="gap-2 text-slate-600 hover:text-[#1D3557]">
                <LogOut className="h-4 w-4" />
                <span>Çıkış</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Pro Modal */}
      <Dialog open={showProModal} onOpenChange={setShowProModal}>
        <DialogContent className={`sm:max-w-2xl ${dialogContentFix}`}>
          <DialogHeader>
            <DialogTitle className="text-3xl bg-gradient-to-r from-[#1D3557] to-[#FF9C42] bg-clip-text text-transparent">
              Pro Kampüs Elçisi Paketi
            </DialogTitle>
            <DialogDescription className={mutedText}>
              Özel ödüller, öncelikli görevler ve global etkinliklere katılım hakkı
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              {[
                "Global Elçi Zirvelerine Davet",
                "Özel Ödül ve Hediyeler",
                "Öncelikli Görev Listesi",
                "Yurtdışı Gezi Fırsatları",
                "LinkedIn Premium Rozeti",
                "Mentor Network Erişimi",
                "Özel Eğitim İçerikleri",
                "Sertifika Programları",
              ].map((feature, i) => (
                <div key={i} className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-[#FF9C42]" />
                  <span className={bodyText}>{feature}</span>
                </div>
              ))}
            </div>

            <Card className="bg-gradient-to-br from-blue-50 to-orange-50 border border-[#FF9C42]/30 shadow-sm rounded-2xl">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className={`text-3xl ${titleText}`}>₺1,500</div>
                    <div className={mutedText}>/aylık</div>
                  </div>
                  <Badge className="bg-[#FF9C42] text-white">Öğrencilere %60 İndirim</Badge>
                </div>
                <Button
                  onClick={() => {
                    setIsPro(true);
                    setShowProModal(false);
                    toast.success("Pro elçi üyeliğine yükseltildiniz!");
                  }}
                  className="w-full bg-gradient-to-r from-[#4DA6FF] to-[#FF9C42] hover:opacity-90 text-white shadow-lg"
                  size="lg"
                >
                  <Crown className="h-5 w-5 mr-2" />
                  <span>Şimdi Yükselt</span>
                </Button>
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>

      {/* Profile Edit Dialog */}
      <Dialog open={showProfileEditDialog} onOpenChange={setShowProfileEditDialog}>
        <DialogContent className={`sm:max-w-lg ${dialogContentFix}`}>
          <DialogHeader>
            <DialogTitle className={titleText}>Profili Düzenle</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {[
              { label: "İsim", value: "Ece Arslan" },
              { label: "Üniversite", value: "Koç Üniversitesi" },
              { label: "E-posta", value: "ece@universite.edu.tr" },
            ].map((f) => (
              <div key={f.label}>
                <label className={`text-sm ${mutedText}`}>{f.label}</label>
                <input
                  defaultValue={f.value}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 outline-none focus:ring-2 focus:ring-[#4DA6FF]/30"
                />
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button
              onClick={handleSaveProfile}
              className="bg-gradient-to-r from-[#1D3557] to-[#FF9C42] hover:opacity-90 text-white"
            >
              Kaydet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Message Dialog */}
      <Dialog open={showMessageDialog} onOpenChange={setShowMessageDialog}>
        <DialogContent className={`sm:max-w-lg ${dialogContentFix}`}>
          <DialogHeader>
            <DialogTitle className={titleText}>{selectedMessage?.name}</DialogTitle>
            <DialogDescription className={mutedText}>{selectedMessage?.sender}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <p className={bodyText}>{selectedMessage?.message}</p>
              <p className={`text-xs ${mutedText} mt-2`}>{selectedMessage?.time}</p>
            </div>
            <textarea
              placeholder="Cevabınızı yazın..."
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 min-h-24 outline-none focus:ring-2 focus:ring-[#4DA6FF]/30"
            />
          </div>

          <DialogFooter>
            <Button
              onClick={handleReplyMessage}
              className="bg-[#4DA6FF] hover:bg-[#4DA6FF]/90 text-white"
            >
              <Send className="h-4 w-4 mr-2" />
              Gönder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Event Dialog */}
      <Dialog open={showEventDialog} onOpenChange={setShowEventDialog}>
        <DialogContent className={`sm:max-w-lg ${dialogContentFix}`}>
          <DialogHeader>
            <DialogTitle className={titleText}>{selectedEvent?.title}</DialogTitle>
            <DialogDescription className={mutedText}>{selectedEvent?.description}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className={mutedText}>Tarih</p>
                  <p className={titleText}>{selectedEvent?.date}</p>
                </div>
                <div>
                  <p className={mutedText}>Saat</p>
                  <p className={titleText}>{selectedEvent?.time}</p>
                </div>
                <div className="col-span-2">
                  <p className={mutedText}>Konum</p>
                  <p className={titleText}>{selectedEvent?.location}</p>
                </div>
                <div>
                  <p className={mutedText}>Katılımcı</p>
                  <p className={titleText}>{selectedEvent?.participants} kişi</p>
                </div>
              </div>
            </div>

            <Button
              onClick={() => handleRegisterEvent(selectedEvent)}
              className="w-full bg-gradient-to-r from-[#1D3557] to-[#FF9C42] hover:opacity-90 text-white"
            >
              Etkinliğe Katıl
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* New Event Dialog */}
      <Dialog open={showNewEventDialog} onOpenChange={setShowNewEventDialog}>
        <DialogContent className={`sm:max-w-lg ${dialogContentFix}`}>
          <DialogHeader>
            <DialogTitle className={titleText}>Yeni Etkinlik Oluştur</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {[
              { label: "Etkinlik Adı", placeholder: "Örn: Networking Buluşması", type: "text" },
              { label: "Tarih ve Saat", placeholder: "", type: "datetime-local" },
              { label: "Konum", placeholder: "Kampüs içi lokasyon...", type: "text" },
            ].map((f) => (
              <div key={f.label}>
                <label className={`text-sm ${mutedText}`}>{f.label}</label>
                <input
                  type={f.type}
                  placeholder={f.placeholder}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 outline-none focus:ring-2 focus:ring-[#4DA6FF]/30"
                />
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button
              onClick={handleCreateEvent}
              className="bg-gradient-to-r from-[#1D3557] to-[#FF9C42] hover:opacity-90 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Oluştur
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invite Dialog */}
      <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
        <DialogContent className={`sm:max-w-lg ${dialogContentFix}`}>
          <DialogHeader>
            <DialogTitle className={titleText}>Yeni Üye Davet Et</DialogTitle>
            <DialogDescription className={mutedText}>
              Kampüsten yeni üyeleri ScaleVestX&apos;e davet et
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className={`text-sm ${mutedText}`}>E-posta Adresi</label>
              <input
                type="email"
                placeholder="ornek@universite.edu.tr"
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 outline-none focus:ring-2 focus:ring-[#4DA6FF]/30"
              />
            </div>
            <div>
              <label className={`text-sm ${mutedText}`}>Mesaj (Opsiyonel)</label>
              <textarea
                placeholder="Kişisel davet mesajı..."
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 min-h-24 outline-none focus:ring-2 focus:ring-[#4DA6FF]/30"
              />
            </div>
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-700">💡 Her başarılı davet için 50 puan kazanacaksınız!</p>
            </div>
          </div>

          <DialogFooter>
            <Button
              onClick={handleSendInvite}
              className="bg-[#4DA6FF] hover:bg-[#4DA6FF]/90 text-white"
            >
              <Send className="h-4 w-4 mr-2" />
              Davetiye Gönder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rewards Dialog */}
      <Dialog open={showRewardsDialog} onOpenChange={setShowRewardsDialog}>
        <DialogContent className={`sm:max-w-2xl ${dialogContentFix}`}>
          <DialogHeader>
            <DialogTitle className={titleText}>Ödüllerim</DialogTitle>
            <DialogDescription className={mutedText}>
              Kazandığın ve kilidi açılacak ödüller
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {rewards.map((reward, i) => (
              <div
                key={i}
                className={`p-4 rounded-xl border transition-all ${
                  reward.unlocked
                    ? "border-green-200 bg-green-50 shadow-sm"
                    : "border-slate-200 bg-slate-50 shadow-sm"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                        reward.unlocked ? "bg-green-500" : "bg-slate-300"
                      }`}
                    >
                      {reward.unlocked ? (
                        <CheckCircle2 className="h-5 w-5 text-white" />
                      ) : (
                        <Lock className="h-5 w-5 text-white" />
                      )}
                    </div>
                    <div>
                      <p className={`text-sm ${titleText}`}>{reward.title}</p>
                      <Badge
                        className={
                          reward.unlocked
                            ? "bg-green-100 text-green-800 border border-green-200"
                            : "bg-slate-200 text-slate-700 border border-slate-300"
                        }
                      >
                        {reward.type}
                      </Badge>
                    </div>
                  </div>
                  {!reward.unlocked && (
                    <div className="text-right">
                      <p className={`text-sm ${mutedText}`}>{reward.points} puan daha</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Main Layout: 3 Column Grid */}
      <div className="grid grid-cols-12 gap-6 p-6">
        {/* LEFT SIDEBAR */}
        <div className="col-span-12 lg:col-span-3 space-y-6">
          {/* Profile Card */}
          <Card className={cardStrong}>
            <CardContent className="p-6">
              <div className="text-center">
                <Avatar className="h-24 w-24 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-[#1D3557] to-[#FF9C42] shadow-lg">
                  <AvatarFallback className="text-white text-2xl rounded-2xl">EA</AvatarFallback>
                </Avatar>
                <h3 className={`text-xl mb-1 ${titleText}`}>Ece Arslan</h3>
                <p className={`text-sm mb-1 ${mutedText}`}>Kampüs Elçisi</p>

                <div className="flex items-center justify-center gap-1 mb-4">
                  <Badge className="bg-gradient-to-r from-blue-500 to-purple-500 text-white">
                    Seviye 3
                  </Badge>
                </div>

                <div className="space-y-2 text-left">
                  <div className={`flex items-center gap-2 text-sm ${bodyText}`}>
                    <Mail className="h-4 w-4 text-[#1D3557]" />
                    <span>ece@universite.edu.tr</span>
                  </div>
                  <div className={`flex items-center gap-2 text-sm ${bodyText}`}>
                    <GraduationCap className="h-4 w-4 text-[#1D3557]" />
                    <span>Koç Üniversitesi</span>
                  </div>
                  <div className={`flex items-center gap-2 text-sm ${bodyText}`}>
                    <Trophy className="h-4 w-4 text-[#FF9C42]" />
                    <span>850 Puan</span>
                  </div>
                </div>

                <Button
                  onClick={handleEditProfile}
                  className="w-full mt-4 bg-gradient-to-r from-[#1D3557] to-[#FF9C42] hover:opacity-90 text-white"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Profili Düzenle
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Messages Center */}
          <Card className={cardStrong}>
            <CardHeader>
              <CardTitle className={`flex items-center justify-between ${titleText}`}>
                <span className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Bildirimler
                </span>
                <Badge className="bg-[#FF9C42] text-white">
                  {messages.filter((m) => m.unread).length}
                </Badge>
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  onClick={() => handleOpenMessage(msg)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    msg.unread
                      ? "border-[#FF9C42]/70 bg-orange-50 hover:shadow-md"
                      : "border-slate-200 bg-white hover:border-[#1D3557]/40 hover:shadow-md"
                  }`}
                >
                  <div className="flex items-start justify-between mb-1">
                    <p className={`text-sm ${titleText}`}>{msg.name}</p>
                    <span className={`text-xs ${mutedText}`}>{msg.time}</span>
                  </div>
                  <p className={`text-xs ${mutedText} truncate`}>{msg.message}</p>
                </div>
              ))}

              <Button
                onClick={handleViewAllNotifications}
                variant="outline"
                className="w-full border-[#1D3557] text-[#1D3557] hover:bg-[#1D3557] hover:text-white"
              >
                Tüm Bildirimler
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* CENTER */}
        <div className="col-span-12 lg:col-span-6 space-y-6">
          {/* Monthly Performance */}
          <Card className={cardStrong}>
            <CardHeader className="border-b border-slate-200">
              <CardTitle className={`text-2xl ${titleText}`}>Bu Ay Performansın</CardTitle>
            </CardHeader>

            <CardContent className="p-6">
              <div className="grid md:grid-cols-2 gap-4">
                {monthlyStats.map((stat, i) => (
                  <div key={i} className={`p-5 ${cardInner}`}>
                    <div className="flex items-center justify-between mb-3">
                      <stat.icon className={`h-8 w-8 ${stat.color}`} />
                      <div className="text-right">
                        <div className={`text-3xl ${titleText}`}>{stat.value}</div>
                        {"target" in stat && (stat as any).target ? (
                          <div className={`text-xs ${mutedText}`}>/ {(stat as any).target}</div>
                        ) : null}
                      </div>
                    </div>

                    <p className={`text-sm ${mutedText} mb-2`}>{stat.label}</p>

                    {"target" in stat && (stat as any).target ? (
                      <Progress
                        value={(stat.value / (stat as any).target) * 100}
                        className="h-2 bg-slate-100"
                      />
                    ) : null}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Active Tasks */}
          <Card className={cardStrong}>
            <CardHeader className="border-b border-slate-200">
              <CardTitle className={`text-2xl ${titleText}`}>Aktif Görevler</CardTitle>
            </CardHeader>

            <CardContent className="p-6 space-y-4">
              {tasks.map((task) => (
                <div key={task.id} className={`p-5 ${cardInner}`}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className={`text-lg mb-2 ${titleText}`}>{task.title}</h3>
                      <p className={`text-sm mb-3 ${mutedText}`}>{task.description}</p>

                      <div className={`flex items-center gap-4 text-sm ${mutedText}`}>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          <span>{task.deadline}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Trophy className="h-4 w-4 text-[#FF9C42]" />
                          <span>{task.points} Puan</span>
                        </div>
                      </div>
                    </div>

                    {task.status === "completed" ? (
                      <Badge className="bg-green-100 text-green-800 border border-green-200">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Tamamlandı
                      </Badge>
                    ) : (
                      <Badge className="bg-orange-50 text-orange-700 border border-orange-200">
                        Bekliyor
                      </Badge>
                    )}
                  </div>

                  {task.status === "pending" && (
                    <Button
                      onClick={() => handleStartTask(task)}
                      size="sm"
                      className="w-full bg-gradient-to-r from-[#1D3557] to-[#FF9C42] hover:opacity-90 text-white"
                    >
                      Göreve Başla
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Leaderboard */}
          <Card className="bg-white border border-slate-200 shadow-md hover:shadow-lg transition-shadow rounded-2xl relative overflow-hidden">
            <CardHeader className="border-b border-slate-200">
              <CardTitle className="flex items-center justify-between">
                <span className={`text-2xl ${titleText}`}>Liderlik Tablosu</span>
                {!isPro && <Lock className="h-6 w-6 text-slate-400" />}
              </CardTitle>
            </CardHeader>

            {!isPro ? (
              <CardContent className="p-12 text-center">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-100 to-blue-50 opacity-60" />
                <div className="relative">
                  <div className="h-24 w-24 rounded-full bg-gradient-to-br from-[#4DA6FF] to-[#FF9C42] flex items-center justify-center mx-auto mb-6 shadow-2xl">
                    <Lock className="h-12 w-12 text-white" />
                  </div>
                  <h3 className={`text-2xl mb-4 ${titleText}`}>Liderlik Tablosu Kilitli</h3>
                  <p className={`mb-6 max-w-md mx-auto ${mutedText}`}>
                    Türkiye genelindeki elçilerle yarış ve sıralamayı görmek için Pro&apos;ya geçin
                  </p>
                  <Button
                    onClick={() => setShowProModal(true)}
                    className="bg-[#4DA6FF] hover:bg-[#4DA6FF]/90 text-white shadow-lg gap-2 transition-all hover:shadow-[0_0_20px_rgba(255,156,66,0.5)]"
                    size="lg"
                  >
                    <Crown className="h-5 w-5" />
                    <span>Pro&apos;ya Geç ve Kilidi Aç</span>
                  </Button>
                </div>
              </CardContent>
            ) : (
              <CardContent className="p-6">
                <div className="space-y-3">
                  {leaderboard.map((item) => (
                    <div
                      key={item.rank}
                      className={`p-4 rounded-xl border transition-all ${
                        item.isCurrentUser
                          ? "border-[#FF9C42]/60 bg-orange-50 shadow-sm"
                          : "border-slate-200 bg-white hover:border-[#4DA6FF]/40 hover:shadow-sm"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div
                            className={`h-10 w-10 rounded-full flex items-center justify-center ${
                              item.rank === 1
                                ? "bg-gradient-to-br from-yellow-400 to-orange-500"
                                : item.rank === 2
                                ? "bg-gradient-to-br from-gray-300 to-gray-400"
                                : item.rank === 3
                                ? "bg-gradient-to-br from-orange-400 to-orange-600"
                                : "bg-gradient-to-br from-blue-400 to-indigo-500"
                            } text-white shadow-lg`}
                          >
                            <span className="text-lg">{item.rank}</span>
                          </div>
                          <div>
                            <p className={`mb-1 ${titleText}`}>{item.name}</p>
                            <p className={`text-xs ${mutedText}`}>{item.university}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-1 text-[#FF9C42]">
                            <Trophy className="h-4 w-4" />
                            <span className={`text-lg ${titleText}`}>{item.points}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            )}
          </Card>
        </div>

        {/* RIGHT SIDEBAR */}
        <div className="col-span-12 lg:col-span-3 space-y-6">
          {/* Upcoming Events */}
          <Card className={cardStrong}>
            <CardHeader>
              <CardTitle className={`flex items-center gap-2 ${titleText}`}>
                <Calendar className="h-5 w-5" />
                Yaklaşan Etkinlikler
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              {upcomingEvents.map((event) => (
                <div
                  key={event.id}
                  onClick={() => handleViewEvent(event)}
                  className={`p-4 ${cardInner} cursor-pointer hover:-translate-y-0.5 transition-transform`}
                >
                  <h4 className={`text-sm mb-2 ${titleText}`}>{event.title}</h4>
                  <div className={`space-y-1 text-xs mb-3 ${mutedText}`}>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>
                        {event.date} - {event.time}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      <span>{event.location}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      <span>{event.participants} Katılımcı</span>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewEvent(event);
                    }}
                    className="w-full bg-gradient-to-r from-[#1D3557] to-[#FF9C42] hover:opacity-90 text-white"
                  >
                    Detayları Gör
                  </Button>
                </div>
              ))}

              <Button
                onClick={handleViewAllEvents}
                variant="outline"
                className="w-full border-[#1D3557] text-[#1D3557] hover:bg-[#1D3557] hover:text-white"
              >
                Tüm Etkinlikler
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className={cardStrong}>
            <CardHeader>
              <CardTitle className={`flex items-center gap-2 ${titleText}`}>
                <Zap className="h-5 w-5" />
                Hızlı İşlemler
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              <Button
                onClick={handleInviteMember}
                className="w-full justify-start gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:opacity-90 text-white"
              >
                <Users className="h-4 w-4" />
                <span>Yeni Üye Davet Et</span>
              </Button>

              <Button
                onClick={handleNewEvent}
                variant="outline"
                className="w-full justify-start gap-2 border-slate-300 text-slate-800 hover:bg-slate-50"
              >
                <Calendar className="h-4 w-4" />
                <span>Etkinlik Oluştur</span>
              </Button>

              <Button
                onClick={handleShareSocial}
                variant="outline"
                className="w-full justify-start gap-2 border-slate-300 text-slate-800 hover:bg-slate-50"
              >
                <Share2 className="h-4 w-4" />
                <span>Sosyal Medyada Paylaş</span>
              </Button>

              <Button
                onClick={handleViewRewards}
                variant="outline"
                className="w-full justify-start gap-2 border-slate-300 text-slate-800 hover:bg-slate-50"
              >
                <Gift className="h-4 w-4" />
                <span>Ödüllerim</span>
              </Button>
            </CardContent>
          </Card>

          {/* This Week Activity */}
          <Card className={cardStrong}>
            <CardHeader>
              <CardTitle className={`flex items-center gap-2 ${titleText}`}>
                <BarChart3 className="h-5 w-5" />
                Bu Hafta
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl bg-blue-50 border border-blue-100">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600" />
                  <span className={`text-sm ${bodyText}`}>Yeni Üye</span>
                </div>
                <span className={`text-xl ${titleText}`}>8</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-purple-50 border border-purple-100">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-purple-600" />
                  <span className={`text-sm ${bodyText}`}>Etkinlik</span>
                </div>
                <span className={`text-xl ${titleText}`}>2</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-orange-50 border border-orange-100">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-orange-600" />
                  <span className={`text-sm ${bodyText}`}>Kazanılan Puan</span>
                </div>
                <span className={`text-xl ${titleText}`}>+250</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </LightShell>
  );
}
