export type StartupSummary = {
  name: string;
  tagline: string;
  sector: string;
  stage: string;
  readinessScore: number; // 0-100
};

export type DataRoomItem = {
  id: string;
  title: string;
  fileType: "PDF" | "XLSX" | "DOC" | "VIDEO" | "LINK";
  updatedAt: string;
  status: "ready" | "missing";
};

export type MeetingItem = {
  id: string;
  title: string;
  dateLabel: string; // ör: "12 Şub 2025 - 14:00"
  status: "scheduled" | "pending" | "completed";
};

export type InvestorMatch = {
  id: string;
  code: string; // INV-A472
  focus: string; // "E-commerce & AI"
  score: number; // 0-100
};

export type EntrepreneurDashboardData = {
  startup: StartupSummary;
  dataRoomScore: number; // 0-100
  dataRoom: DataRoomItem[];
  meetings: MeetingItem[];
  investorMatches: InvestorMatch[];
  matchScore: number; // 0-100
  progressPercent: number; // 0-100
};
