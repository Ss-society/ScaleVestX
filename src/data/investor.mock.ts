// src/data/investor.mock.ts

export type ScoreType = "risk" | "team" | "marketFit";

export type MessageItem = {
  companyName: string;
  founderName: string;
  message: string;
  time: string;
  unread: boolean;
  sector: string;
};

export type MeetingItem = {
  companyName: string;
  founderName: string;
  type: string;
  date: string;
  time: string;
  meetingType: "Video" | "Ofis";
  status: "confirmed" | "pending";
  meetingLink?: string;
  location?: string;
  sector: string;
};

export type StartupProfile = {
  id: string;
  companyName: string;
  founderName: string;
  founderTitle: string;
  sector: string;
  stage: "MVP" | "Seed" | "Series A";
  location: string;
  investmentRange: string;
  // filtre için pratik anahtar:
  rangeKey: "0-3" | "3-5" | "5-10" | "10+";
  description: string;
  metrics: { risk: number; team: number; marketFit: number };
  highlights: string[];
};

export const investorProfileMock = {
  name: "Ahmet Yıldız",
  title: "Partner @ TechVentures",
  email: "ahmet@venture.com",
  activeInvestmentsLabel: "12 Aktif Yatırım",
  avatarFallback: "AY",
};

export const messagesMock: MessageItem[] = [
  {
    companyName: "AI Commerce Pro",
    founderName: "Can Yılmaz",
    message: "Pitch sunumu için uygun musunuz?",
    time: "1dk önce",
    unread: true,
    sector: "E-Ticaret & AI",
  },
  {
    companyName: "DataFlow Analytics",
    founderName: "Elif Demir",
    message: "Due diligence dokümanlarını gönderdik",
    time: "2s önce",
    unread: true,
    sector: "SaaS",
  },
  {
    companyName: "FinTech Solutions",
    founderName: "Mehmet Kaya",
    message: "Görüşme talebinizi aldık",
    time: "5s önce",
    unread: false,
    sector: "FinTech",
  },
];

export const upcomingMeetingsMock: MeetingItem[] = [
  {
    companyName: "AI Commerce Pro",
    founderName: "Can Yılmaz",
    type: "Pitch İnceleme",
    date: "12 Eki 2025",
    time: "15:00",
    meetingType: "Video",
    status: "confirmed",
    meetingLink: "https://meet.google.com/xyz",
    sector: "E-Ticaret & AI",
  },
  {
    companyName: "DataFlow Analytics",
    founderName: "Elif Demir",
    type: "Due Diligence",
    date: "13 Eki 2025",
    time: "11:00",
    meetingType: "Ofis",
    status: "confirmed",
    location: "Maslak Office Park, Kat 5",
    sector: "SaaS",
  },
  {
    companyName: "FinTech Solutions",
    founderName: "Mehmet Kaya",
    type: "Financial Review",
    date: "15 Eki 2025",
    time: "14:30",
    meetingType: "Video",
    status: "pending",
    meetingLink: "https://zoom.us/j/123456",
    sector: "FinTech",
  },
];

export const investorMatchScoreMock = {
  overall: 88,
  description: "Yatırım tercihleri, portföy stratejisi ve sektör odağı bazlı genel uyumluluk skorunuz",
};

export const startupProfilesMock: StartupProfile[] = [
  {
    id: "1",
    companyName: "AI Commerce Pro",
    founderName: "Can Yılmaz",
    founderTitle: "CEO & Founder",
    sector: "E-Ticaret & AI",
    stage: "MVP",
    location: "İstanbul, Türkiye",
    investmentRange: "₺3M - ₺5M",
    rangeKey: "3-5",
    description:
      "Yapay zeka destekli kişiselleştirilmiş alışveriş deneyimi sunan next-gen e-ticaret platformu",
    metrics: { risk: 78, team: 92, marketFit: 85 },
    highlights: ["10K+ Aktif Kullanıcı", "₺45K MRR", "%23 Aylık Büyüme"],
  },
  {
    id: "2",
    companyName: "DataFlow Analytics",
    founderName: "Elif Demir",
    founderTitle: "CTO & Co-Founder",
    sector: "SaaS",
    stage: "Seed",
    location: "İstanbul, Türkiye",
    investmentRange: "₺2M - ₺5M",
    rangeKey: "3-5",
    description: "İşletmeler için gerçek zamanlı veri analizi ve raporlama platformu",
    metrics: { risk: 85, team: 88, marketFit: 90 },
    highlights: ["25 Kurumsal Müşteri", "₺120K ARR", "Fortune 500 Pilot"],
  },
  {
    id: "3",
    companyName: "FinTech Solutions",
    founderName: "Mehmet Kaya",
    founderTitle: "CEO",
    sector: "FinTech",
    stage: "Series A",
    location: "İstanbul, Türkiye",
    investmentRange: "₺5M - ₺10M",
    rangeKey: "5-10",
    description: "KOBİ'ler için yapay zeka destekli finansal yönetim ve tahsilat çözümleri",
    metrics: { risk: 82, team: 95, marketFit: 87 },
    highlights: ["150+ KOBİ Müşteri", "₺2.5M ARR", "Karlı Büyüme"],
  },
];

export const portfolioStatsMock = { active: 12, reviewing: 8, completed: 24 };

// (Şimdilik) yatırım karar özetleri vs. buraya taşınabilir,
// ama ilk adımda temel listeler yeter.
