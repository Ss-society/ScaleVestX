import type { EntrepreneurDashboardData } from "../types/entrepreneur";

export const entrepreneurDashboardMock: EntrepreneurDashboardData = {
  startup: {
    name: "AI Commerce Pro",
    tagline:
      "Yapay zeka destekli kişiselleştirilmiş alışveriş deneyimi sunan next-gen e-ticaret platformu",
    sector: "E-commerce & AI",
    stage: "MVP",
    readinessScore: 78,
  },

  dataRoomScore: 72,

  dataRoom: [
    { id: "dr-1", title: "Pitch Deck v3.2", fileType: "PDF", updatedAt: "2 gün önce", status: "ready" },
    { id: "dr-2", title: "Financial Model 2025", fileType: "XLSX", updatedAt: "5 gün önce", status: "ready" },
    { id: "dr-3", title: "Cap Table", fileType: "XLSX", updatedAt: "1 hafta önce", status: "ready" },
    { id: "dr-4", title: "Product Demo Video", fileType: "VIDEO", updatedAt: "3 gün önce", status: "ready" },
    { id: "dr-5", title: "Business Model Canvas", fileType: "PDF", updatedAt: "1 hafta önce", status: "ready" },
    { id: "dr-6", title: "Market Research", fileType: "PDF", updatedAt: "2 hafta önce", status: "ready" },
  ],

  meetings: [
    { id: "m-1", title: "Pitch Sunumu", dateLabel: "12 Şub 2025 - 14:00", status: "completed" },
    { id: "m-2", title: "Due Diligence", dateLabel: "14 Şub 2025 - 10:30", status: "pending" },
    { id: "m-3", title: "Financial Review", dateLabel: "18 Şub 2025 - 15:00", status: "scheduled" },
  ],

  investorMatches: [
    { id: "inv-1", code: "INV-A472", focus: "E-commerce & AI", score: 85 },
    { id: "inv-2", code: "INV-BK63", focus: "MVP aşaması, hızlı büyüme", score: 82 },
    { id: "inv-3", code: "INV-CM19", focus: "Fon büyüklüğü uyumu", score: 78 },
  ],

  matchScore: 47,
  progressPercent: 75,
};
