import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { buildInvestorPackDataFromTemplateAnswers } from "../../features/data-room/investor-pack/buildInvestorPackDataFromTemplateAnswers";

// UI
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Avatar, AvatarFallback } from "../../components/ui/avatar";
import { TemplateFormContainer } from "../../features/data-room/templates/components/TemplateFormContainer";
import { getTemplateByDocType } from "../../features/data-room/templates";
import { InvestorPackPdfHost } from "../../features/data-room/investor-pack/InvestorPackPdfHost";
import { downloadPdfFromElement } from "../../features/data-room/templates/pdf/templatePdf";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Progress } from "../../components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";

// Icons (lucide)
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Bell,
  Boxes,
  Briefcase,
  Calendar,
  CheckCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  DollarSign,
  Download,
  Eye,
  FileCheck,
  FileText,
  Landmark,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Rocket,
  Scale,
  Send,
  Settings,
  Shield,
  Sparkles,
  Star,
  Target,
  Trash2,
  TrendingUp,
  Users,
  Video,
} from "lucide-react";

// Charts (recharts)
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/** =========================
 *  Constants / Types / Utils
 *  ========================= */

const BUCKET = "startup-docs" as const;

type LocOption = {
  label: string;
  value: string;
  secondary?: string;
  lat?: number;
  lon?: number;
};

type ReviewQueueStatus = "pending" | "approved" | "rejected" | "changes_requested";
type StartupVisibilityStatus = "review_pending" | "approved" | "rejected" | "changes_requested" | "draft" | "private";

type ReviewQueueRow = {
  id?: string;
  startup_id: string;
  status: ReviewQueueStatus;
  notes?: string | null;
  is_override?: boolean | null;
  decision_type?: string | null;
  created_at?: string;
  updated_at?: string;
};

type MatchScorePayload = {
  overall: number;
  categories: Array<{ name: string; score: number }>;
  _debug?: any;
};

// UI'da coverage gösterebilir (demo video dahil)
const REQUIRED_DOC_TYPES = ["pitch_deck", "legal", "other"] as const;

// ✅ Admin submit gate (demo video hariç)
const REQUIRED_DOC_TYPES_GATE = ["pitch_deck"] as const;

function clamp01(x: number) {
  if (!Number.isFinite(x)) return 0;
  return Math.max(0, Math.min(1, x));
}

function escapeRegExp(str: string) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function docTypeLabel(t: string) {
  const m: Record<string, string> = {
    pitch_deck: "Pitch Deck",
    other: "Diğer",
  };
  return m[t] ?? t;
}

function formatBytes(bytes?: number | null) {
  if (bytes == null || !Number.isFinite(bytes)) return "—";
  const b = Number(bytes);
  if (b < 1024) return `${b} B`;
  const kb = b / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

function timeAgo(iso?: string | null) {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "—";
  const diff = Date.now() - t;
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}sn önce`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}dk önce`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}s önce`;
  const d = Math.floor(h / 24);
  return `${d}g önce`;
}

function formatTRDate(iso?: string | null) {
  if (!iso) return { date: "—", time: "—" };
  const dt = new Date(iso);
  if (!Number.isFinite(dt.getTime())) return { date: "—", time: "—" };
  return {
    date: dt.toLocaleDateString("tr-TR"),
    time: dt.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }),
  };
}

// Nominatim (free) – TR odaklı
async function searchLocationsNominatim(q: string, signal?: AbortSignal): Promise<LocOption[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "json");
  url.searchParams.set("q", q);
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "6");
  url.searchParams.set("accept-language", "tr");

  const res = await fetch(url.toString(), {
    method: "GET",
    signal,
    headers: { "Accept-Language": "tr" },
  });

  if (!res.ok) throw new Error(`Nominatim error: ${res.status}`);
  const data = (await res.json()) as any[];

  return (data ?? []).map((x) => {
    const display = String(x?.display_name ?? "");
    const addr = x?.address ?? {};
    const secondary =
      [addr?.suburb, addr?.town, addr?.city_district, addr?.county, addr?.city, addr?.state, addr?.country]
        .filter(Boolean)
        .join(" • ") || undefined;

    return {
      label: display,
      value: display,
      secondary,
      lat: x?.lat ? Number(x.lat) : undefined,
      lon: x?.lon ? Number(x.lon) : undefined,
    };
  });
}

/** ========= Upload rules ========= */

function acceptForDocType(docType: string) {
  switch (docType) {
    case "pitch_deck":
      return ".pdf,.ppt,.pptx";
    case "financial":
    case "unit_economics":
      return ".pdf,.xls,.xlsx,.csv";
    case "legal":
      return ".pdf";
    case "demo_video":
      return ".mp4,.mov,.m4v";
    default:
      return "";
  }
}

function softRuleMessage(docType: string) {
  switch (docType) {
    case "pitch_deck":
      return "Pitch Deck: PDF/PPT/PPTX önerilir.";
    case "financial":
      return "Financials: PDF/XLSX/CSV önerilir.";
    case "unit_economics":
      return "Unit Economics: PDF/XLSX/CSV önerilir.";
    case "legal":
      return "Legal: PDF önerilir.";
    case "demo_video":
      return "Demo Video: MP4/MOV önerilir.";
    default:
      return "Doküman seç.";
  }
}

function isAllowedForDocType(docType: string, file: File) {
  const name = (file?.name ?? "").toLowerCase();
  const mime = (file?.type ?? "").toLowerCase();

  const hasExt = (exts: string[]) => exts.some((e) => name.endsWith(e));
  const anyMime = (m: string[]) => m.some((x) => mime.includes(x));

  if (docType === "pitch_deck") return hasExt([".pdf", ".ppt", ".pptx"]) || anyMime(["pdf", "presentation"]);
  if (docType === "financial" || docType === "unit_economics")
    return hasExt([".pdf", ".xls", ".xlsx", ".csv"]) || anyMime(["pdf", "excel", "spreadsheet", "csv"]);
  if (docType === "legal") return hasExt([".pdf"]) || anyMime(["pdf"]);
  if (docType === "demo_video") return hasExt([".mp4", ".mov", ".m4v"]) || anyMime(["video"]);
  return true;
}

/** =========================
 *  Component
 *  ========================= */

export function EntrepreneurDashboard() {
  const navigate = useNavigate();

  const TOP_SECTORS = [
    "SaaS",
    "Fintech",
    "HealthTech",
    "AI / ML",
    "E-commerce",
    "Marketplace",
    "Cybersecurity",
    "EdTech",
    "ClimateTech",
    "Gaming",
  ] as const;

  const STAGES = ["Fikir", "MVP", "Pre-Seed", "Seed", "Series A", "Series B+"] as const;

  type ActiveTemplateDocType = "pitch_deck" | null;
  type ProRequestStatus = "none" | "pending" | "approved" | null;
  type ProfileTab = "profile" | "startup" | "security";

  const [stSectorMode, setStSectorMode] = useState<"preset" | "other">("preset");
  const [stSectorOther, setStSectorOther] = useState("");

  // UI state
  const [isPro, setIsPro] = useState(false);
  const [showProModal, setShowProModal] = useState(false);

  // Template-only Data Room modal state
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [activeTemplateDocType, setActiveTemplateDocType] = useState<ActiveTemplateDocType>(null);

  // Pro request gate (anti-spam)
  const [proRequestStatus, setProRequestStatus] = useState<ProRequestStatus>(null);
  const [checkingProReq, setCheckingProReq] = useState(false);

  const [showProfileEditDialog, setShowProfileEditDialog] = useState(false);

  // Profile modal tabs
  const [profileTab, setProfileTab] = useState<ProfileTab>("profile");

  // sağ panel scroll kontrolü
  const rightPaneRef = useRef<HTMLDivElement | null>(null);
  function selectTab(t: ProfileTab) {
    setProfileTab(t);
    requestAnimationFrame(() => {
      rightPaneRef.current?.scrollTo({ top: 0 });
    });
  }

  // Startup edit state (BASIC)
  const [stName, setStName] = useState("");
  const [stOneLiner, setStOneLiner] = useState("");
  const [stSector, setStSector] = useState("");
  const [stStage, setStStage] = useState("");
  const [stLocation, setStLocation] = useState("");
  const [stWebsite, setStWebsite] = useState("");
  const [stTargetUsd, setStTargetUsd] = useState("");

  // ✅ Eksik olanlar (startupDirty ve UI kullanıyor)
  const [stTeamSize, setStTeamSize] = useState("");
  const [stTractionSummary, setStTractionSummary] = useState("");
  const [stValuationUsd, setStValuationUsd] = useState("");

  // ✅ Location autocomplete (free)
  const [locQuery, setLocQuery] = useState("");
  const [locOptions, setLocOptions] = useState<LocOption[]>([]);
  const [locOpen, setLocOpen] = useState(false);
  const [locPicked, setLocPicked] = useState(false);
  const locAbortRef = useRef<AbortController | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  // TEAM (MVP)
  const [stFounders, setStFounders] = useState<{ name: string; role: string; linkedin: string; background: string }[]>([
    { name: "", role: "", linkedin: "", background: "" },
  ]);

  const [stKeyHires, setStKeyHires] = useState<{ role: string; status: "planned" | "hiring" | "hired"; note: string }[]>([
    { role: "CTO / Tech Lead", status: "planned", note: "" },
  ]);

  // TRACTION (MVP)
  const [stUsers, setStUsers] = useState("");
  const [stActiveUsers, setStActiveUsers] = useState("");
  const [stMRR, setStMRR] = useState("");
  const [stMoMGrowth, setStMoMGrowth] = useState("");
  const [stRetention, setStRetention] = useState("");
  const [stPilots, setStPilots] = useState("");
  const [stPaidCustomers, setStPaidCustomers] = useState("");
  const [stTractionNote, setStTractionNote] = useState("");


  // LEGAL (extended)
  const [stIncorporationStatus, setStIncorporationStatus] = useState<
    "" | "not_incorporated" | "incorporated_tr" | "incorporated_global"
  >("");
  const [stCapTableReady, setStCapTableReady] = useState<"unknown" | "yes" | "no">("unknown");
  const [stIpStatus, setStIpStatus] = useState<"unknown" | "owned" | "mixed" | "personal">("unknown");
  const [stContractsStatus, setStContractsStatus] = useState<"unknown" | "basic" | "advanced" | "none">("unknown");
  const [stPrivacyCompliance, setStPrivacyCompliance] = useState<"unknown" | "not_needed" | "in_progress" | "ready">("unknown");
  const [stLitigation, setStLitigation] = useState<"unknown" | "none" | "potential" | "active">("unknown");
  const [stLegalNotes, setStLegalNotes] = useState("");

  // DB state
  const [loadingDb, setLoadingDb] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [profileRow, setProfileRow] = useState<any>(null);
  const [startupRow, setStartupRow] = useState<any>(null);
  const [dbDocuments, setDbDocuments] = useState<any[]>([]);
  const [dbMeetings, setDbMeetings] = useState<any[]>([]);

  // ✅ Kaydet butonunda kullanıyorsun (footer’da)
  const [savingStartup, setSavingStartup] = useState(false);

  // ✅ Dirty check
  const startupDirty = useMemo(() => {
    const a = (v: any) => (v == null ? "" : String(v));
    const same =
      a(stName) === a(startupRow?.name) &&
      a(stOneLiner) === a(startupRow?.one_liner) &&
      a(stSector) === a(startupRow?.sector) &&
      a(stStage) === a(startupRow?.stage) &&
      a(stLocation) === a(startupRow?.location) &&
      a(stWebsite) === a(startupRow?.website) &&
      a(stTargetUsd) === a(startupRow?.fundraising_target_usd) &&
      a(stTeamSize) === a(startupRow?.team_size) &&
      a(stTractionSummary) === a(startupRow?.traction_summary) &&
      a(stValuationUsd) === a(startupRow?.valuation_usd);

    return !same;
  }, [
    stName,
    stOneLiner,
    stSector,
    stStage,
    stLocation,
    stWebsite,
    stTargetUsd,
    stTeamSize,
    stTractionSummary,
    stValuationUsd,
    startupRow,
  ]);

  // Security
  const [newPass, setNewPass] = useState("");
  const [newPass2, setNewPass2] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);

  const [showDocumentDialog, setShowDocumentDialog] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<any>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [showMessageDialog, setShowMessageDialog] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<any>(null);

  const [showMeetingDialog, setShowMeetingDialog] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<any>(null);

  // Header dropdowns
  const [showNotif, setShowNotif] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);

  // Review queue state (startup_review_queue)
  const [reviewRow, setReviewRow] = useState<ReviewQueueRow | null>(null);

  // PRE-SEED view state (startup_preseed_readiness) - legacy / supporting only
  const [preseedGateOk, setPreseedGateOk] = useState<boolean>(false);
  const [preseedScore, setPreseedScore] = useState<number>(0);
  const [preseedLabel, setPreseedLabel] = useState<string>("BLOCKED");
  const [preseedUpdatedAt, setPreseedUpdatedAt] = useState<string | null>(null);

  // Profile edit form state
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState("");

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadDocType, setUploadDocType] = useState<string>("pitch_deck");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Kontrol Merkezi → Upload'a scroll için
  const uploadSectionRef = useRef<HTMLDivElement | null>(null);

  const TEMPLATE_ONLY_DOC_TYPES = useMemo(
    () => new Set(["pitch_deck"]),
    []
  );

  const UPLOAD_ONLY_DOC_TYPES = useMemo(
    () => new Set(["other"]),
    []
  );

  const activeTemplate = useMemo(() => {
    if (!activeTemplateDocType) return null;
    return getTemplateByDocType(activeTemplateDocType as any);
  }, [activeTemplateDocType]);

  const openTemplateForDocType = (docType: "pitch_deck") => {
    setActiveTemplateDocType(docType);
    setShowTemplateModal(true);
  };

  const closeTemplateModal = () => {
    setShowTemplateModal(false);
    setActiveTemplateDocType(null);
  };

  const isTemplateDocType = (docType: string) => TEMPLATE_ONLY_DOC_TYPES.has(docType);
  const isUploadDocType = (docType: string) => UPLOAD_ONLY_DOC_TYPES.has(docType);

  const investorPackRef = useRef<HTMLDivElement | null>(null);

  const buildInvestorPackFileName = () => {
    const rawName = startupData?.name?.trim() || "startup";

    const safeName = rawName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ı/g, "i")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/-+/g, "-");

    return `${safeName || "startup"}-investor-pack.pdf`;
  };

  const handleDownloadInvestorPack = async () => {
    try {
      if (!investorPackRef.current) return;

      await new Promise((resolve) => setTimeout(resolve, 80));

      await downloadPdfFromElement({
        element: investorPackRef.current,
        fileName: buildInvestorPackFileName(),
      });

      toast.success("Investor Pack indirildi.");
    } catch (error) {
      console.error(error);
      toast.error("Investor Pack oluşturulurken hata oluştu.");
    }
  };

  const [pitchTemplateAnswers, setPitchTemplateAnswers] = useState<any[]>([]);

  const loadInvestorPackTemplateAnswers = async (startupId: string) => {
    try {
      const { data: submissions, error: submissionsError } = await supabase
        .from("startup_template_submissions")
        .select("id, doc_type, updated_at")
        .eq("startup_id", startupId)
        .in("doc_type", ["pitch_deck"])
        .order("updated_at", { ascending: false });

      if (submissionsError) throw submissionsError;

      const latestByDocType = (submissions ?? []).reduce<Record<string, any>>((acc, row) => {
        if (!acc[row.doc_type]) acc[row.doc_type] = row;
        return acc;
      }, {});

      const submissionIds = Object.values(latestByDocType)
        .map((row: any) => row.id)
        .filter(Boolean);

      if (!submissionIds.length) {
        setPitchTemplateAnswers([]);
        return;
      }

      const { data: answers, error: answersError } = await supabase
        .from("startup_template_answers")
        .select("submission_id, field_key, value_json, normalized_value")
        .in("submission_id", submissionIds);

      if (answersError) throw answersError;

      const grouped = (answers ?? []).reduce<Record<string, any[]>>((acc, row) => {
        if (!acc[row.submission_id]) acc[row.submission_id] = [];
        acc[row.submission_id].push(row);
        return acc;
      }, {});

      setPitchTemplateAnswers(grouped[latestByDocType.pitch_deck?.id] ?? []);
    } catch (error) {
      console.error("loadInvestorPackTemplateAnswers error", error);
    }
  };


  // ✅ Derived flags (Pro request)
  const isProPending = proRequestStatus === "pending";
  const isProApprovedRequest = proRequestStatus === "approved";

  // =======================
  // ✅ MatchScore (Backend state)
  // =======================
  type MatchScoreRpc = {
    ok?: boolean;
    error?: string;
    overall?: number; // bazı çıktılarda overall
    match_score?: number; // bazı çıktılarda match_score
    categories?: Array<{ name: string; score: number }>;
    breakdown?: Record<string, any>;
    xai?: any;
  };

  const [matchScoreAnalysis, setMatchScoreAnalysis] = useState<MatchScorePayload>({ overall: 0, categories: [] });
  const [loadingMatchScore, setLoadingMatchScore] = useState(false);
  const [matchScoreRpc, setMatchScoreRpc] = useState<MatchScoreRpc | null>(null);

  // =======================
  // ✅ Entrepreneur Inbox + Investor Events (DB)
  // =======================
  type InboxThread = {
    investor_user_id: string;
    investorId: string; // INV-XXXX
    investorType: string; // investors.investor_type
    companyName?: string | null;
    lastMessage: string;
    time: string; // timeAgo
    unread: boolean;
    lastMessageRow: any | null;
  };

  type InvestorEventUiRow = {
    action: string;
    time: string;
    investorId: string;
    investorType?: string;
    raw: any;
  };

  const [loadingInbox, setLoadingInbox] = useState(false);
  const [inboxThreads, setInboxThreads] = useState<InboxThread[]>([]);
  const [loadingInvestorEvents, setLoadingInvestorEvents] = useState(false);
  const [investorEventsDb, setInvestorEventsDb] = useState<InvestorEventUiRow[]>([]);

  // ✅ Minimum message compose UI state
  const [showComposeMessage, setShowComposeMessage] = useState(false);
  const [composeInvestorUserId, setComposeInvestorUserId] = useState<string | null>(null);
  const [composeBody, setComposeBody] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);

  const invCode = (uid: string | null | undefined) => {
    const s = String(uid || "");
    const short = s ? s.slice(0, 4).toUpperCase() : "****";
    return `INV-${short}`;
  };

  const normalizeInvestorType = (t: any) => {
    const v = String(t ?? "").trim();
    return v || "Investor";
  };

  const eventLabel = (eventType: any, meta: any) => {
    const t = String(eventType ?? "").toLowerCase().trim();
    if (t === "pitch_view" || t === "pitch_deck_view" || t === "pitch_deck_viewed") return "Pitch Deck görüntülendi";
    if (t === "financial_download" || t === "financial_downloaded") return "Financial indirildi";
    if (t === "meeting_request" || t === "meeting_requested") return "Toplantı isteği";
    // fallback (deterministik)
    const docType = String(meta?.doc_type ?? "").trim();
    if (docType === "pitch_deck") return "Pitch Deck görüntülendi";
    if (docType === "financial") return "Financial indirildi";
    if (docType === "unit_economics") return "Unit economics incelendi";
    if (docType === "legal") return "Legal incelendi";
    return "Etkileşim";
  };

  const fetchInvestorEvents = async (startupId: string) => {
    try {
      setLoadingInvestorEvents(true);

      const { data, error } = await supabase
        .from("startup_investor_events")
        .select("id, startup_id, investor_id, event_type, ref_type, ref_id, meta, created_at")
        .eq("startup_id", startupId)
        .order("created_at", { ascending: false })
        .limit(6);

      if (error) throw error;

      const rows = Array.isArray(data) ? data : [];
      const invIds = Array.from(new Set(rows.map((r: any) => String(r?.investor_id || "")).filter(Boolean)));

      let invMap = new Map<string, { investor_type: string; company_name: string | null }>();
      if (invIds.length) {
        const { data: invRows, error: invErr } = await supabase
          .from("investors")
          .select("user_id, investor_type, company_name")
          .in("user_id", invIds);

        if (!invErr && Array.isArray(invRows)) {
          for (const r of invRows) {
            invMap.set(String((r as any).user_id), {
              investor_type: normalizeInvestorType((r as any).investor_type),
              company_name: (r as any).company_name ?? null,
            });
          }
        }
      }

      const ui = rows.slice(0, 3).map((r: any) => {
        const iid = String(r?.investor_id || "");
        const meta = r?.meta ?? null;
        const inv = invMap.get(iid);
        return {
          action: eventLabel(r?.event_type, meta),
          time: timeAgo(r?.created_at),
          investorId: invCode(iid),
          investorType: inv?.investor_type ?? undefined,
          raw: r,
        } as InvestorEventUiRow;
      });

      setInvestorEventsDb(ui);
    } catch (e: any) {
      console.warn("fetchInvestorEvents error:", e);
      setInvestorEventsDb([]);
    } finally {
      setLoadingInvestorEvents(false);
    }
  };

  const fetchInboxThreads = async (startupId: string, entrepreneurId: string) => {
    try {
      setLoadingInbox(true);

      // 1) startup'ın investor listesi (matches) — source of truth
      const { data: matchRows, error: mErr } = await supabase
        .from("matches")
        .select("investor_id, match_score, updated_at, created_at")
        .eq("startup_id", startupId)
        .order("match_score", { ascending: false })
        .limit(50);

      if (mErr) throw mErr;

      const investorIds = Array.from(
        new Set((matchRows ?? []).map((r: any) => String(r?.investor_id || "")).filter(Boolean))
      );

      if (!investorIds.length) {
        setInboxThreads([]);
        return;
      }

      // 2) messages (startup scope)
      const { data: msgRows, error: msgErr } = await supabase
        .from("messages")
        .select("id, startup_id, sender_id, receiver_id, body, read_at, created_at")
        .eq("startup_id", startupId)
        .order("created_at", { ascending: false })
        .limit(300);

      if (msgErr) throw msgErr;

      const msgs = Array.isArray(msgRows) ? msgRows : [];

      // 3) investor meta
      const { data: invRows, error: invErr } = await supabase
        .from("investors")
        .select("user_id, investor_type, company_name")
        .in("user_id", investorIds);

      if (invErr) {
        console.warn("investors meta fetch warn:", invErr);
      }

      const invMap = new Map<string, { investor_type: string; company_name: string | null }>();
      if (Array.isArray(invRows)) {
        for (const r of invRows) {
          invMap.set(String((r as any).user_id), {
            investor_type: normalizeInvestorType((r as any).investor_type),
            company_name: (r as any).company_name ?? null,
          });
        }
      }

      // 4) thread compute: investor_id -> last msg
      const threadMap = new Map<string, any>(); // investor_user_id => message row
      const unreadMap = new Map<string, boolean>(); // investor_user_id => unread bool

      for (const msg of msgs) {
        const sid = String((msg as any)?.sender_id || "");
        const rid = String((msg as any)?.receiver_id || "");
        const other = sid === entrepreneurId ? rid : sid;

        // only threads with matched investors
        if (!investorIds.includes(other)) continue;

        if (!threadMap.has(other)) {
          threadMap.set(other, msg);
        }

        // unread: receiver is entrepreneur & read_at null
        if (rid === entrepreneurId && (msg as any)?.read_at == null) {
          unreadMap.set(other, true);
        }
      }

      // 5) build threads list; if no message exists yet for a matched investor, still show (optional)
      const threads: InboxThread[] = investorIds
        .map((invId) => {
          const last = threadMap.get(invId) ?? null;
          const invMeta = invMap.get(invId);

          const lastBody = last ? String(last.body ?? "").trim() : "";
          const lastMessage = lastBody ? (lastBody.length > 72 ? lastBody.slice(0, 72) + "…" : lastBody) : "Henüz mesaj yok. İlk mesajı gönder.";
          const time = last ? timeAgo(last.created_at) : "";
          const unread = Boolean(unreadMap.get(invId));

          return {
            investor_user_id: invId,
            investorId: invCode(invId),
            investorType: invMeta?.investor_type ?? "Investor",
            companyName: invMeta?.company_name ?? null,
            lastMessage,
            time,
            unread,
            lastMessageRow: last,
          };
        })
        // sort by last message time desc (threads without message to bottom)
        .sort((a, b) => {
          const ta = a.lastMessageRow ? new Date(a.lastMessageRow.created_at).getTime() : 0;
          const tb = b.lastMessageRow ? new Date(b.lastMessageRow.created_at).getTime() : 0;
          return tb - ta;
        })
        .slice(0, 12);

      setInboxThreads(threads);
    } catch (e: any) {
      console.warn("fetchInboxThreads error:", e);
      setInboxThreads([]);
    } finally {
      setLoadingInbox(false);
    }
  };

  const openComposeToInvestor = (investorUserId: string) => {
    setComposeInvestorUserId(investorUserId);
    setComposeBody("");
    setShowComposeMessage(true);
  };

  const handleSendMessage = async () => {
    try {
      if (!startupRow?.id) return toast.error("Startup bulunamadı.");
      if (!userId) return toast.error("User bulunamadı.");
      if (!composeInvestorUserId) return toast.error("Yatırımcı seçilmedi.");
      const body = (composeBody ?? "").trim();
      if (!body) return toast.error("Mesaj boş olamaz.");

      setSendingMessage(true);

      const { error } = await supabase.from("messages").insert({
        startup_id: startupRow.id,
        sender_id: userId,
        receiver_id: composeInvestorUserId,
        body,
      });

      if (error) throw error;

      toast.success("Mesaj gönderildi ✅");
      setShowComposeMessage(false);

      // refresh inbox
      try {
        await fetchInboxThreads(startupRow.id, userId);
      } catch {}
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message ?? "Mesaj gönderilemedi");
    } finally {
      setSendingMessage(false);
    }
  };

  // =======================
  // ✅ Debounced location search (modal açıkken)
  // =======================
  useEffect(() => {
    if (!showProfileEditDialog) return;
    if (locPicked) return;

    const q = (locQuery ?? "").trim();
    if (q.length < 3) {
      setLocOptions([]);
      setLocOpen(false);
      setLocLoading(false);
      setLocError(null);

      if (locAbortRef.current) {
        try {
          locAbortRef.current.abort();
        } catch {}
        locAbortRef.current = null;
      }
      return;
    }

    const t = window.setTimeout(async () => {
      if (locAbortRef.current) {
        try {
          locAbortRef.current.abort();
        } catch {}
      }
      const ac = new AbortController();
      locAbortRef.current = ac;

      setLocLoading(true);
      setLocError(null);

      try {
        const res = await searchLocationsNominatim(q, ac.signal);
        setLocOptions(res);
        setLocOpen(true);
      } catch (e: any) {
        const name = String(e?.name || "");
        if (name !== "AbortError") {
          console.warn("loc search error:", e);
          setLocError("Konum araması başarısız. Tekrar dene.");
        }
      } finally {
        setLocLoading(false);
      }
    }, 350);

    return () => window.clearTimeout(t);
  }, [showProfileEditDialog, locQuery, locPicked]);

  // =======================
  // Demo content (anon) - fallback
  // =======================
  const messagesMock = useMemo(
    () => [
      {
        investor_user_id: "INV-A472",
        investorId: "INV-A472",
        lastMessage: "Projeniz çok ilginç, pitch deck'inizi inceledim...",
        time: "2dk önce",
        unread: true,
        investorType: "VC Fund",
        companyName: null,
        lastMessageRow: null,
      },
      {
        investor_user_id: "INV-B8K3",
        investorId: "INV-B8K3",
        lastMessage: "Toplantı için müsait misiniz? Q1 rakamlarını görüşmek isterim.",
        time: "1s önce",
        unread: true,
        investorType: "Angel Investor",
        companyName: null,
        lastMessageRow: null,
      },
      {
        investor_user_id: "INV-C1M9",
        investorId: "INV-C1M9",
        lastMessage: "Cap table ve MRR detayları için data room erişimi rica ediyorum",
        time: "3s önce",
        unread: false,
        investorType: "Seed Fund",
        companyName: null,
        lastMessageRow: null,
      },
    ],
    []
  );

  // ✅ UI thread source: DB varsa DB, yoksa mock
  const messages = useMemo(() => {
    if (inboxThreads?.length) return inboxThreads;
    return messagesMock;
  }, [inboxThreads, messagesMock]);

  const weeklyData = useMemo(
    () => [
      { day: "Pzt", views: 45, interest: 5, meetings: 1 },
      { day: "Sal", views: 62, interest: 8, meetings: 2 },
      { day: "Çar", views: 55, interest: 6, meetings: 1 },
      { day: "Per", views: 78, interest: 12, meetings: 3 },
      { day: "Cum", views: 90, interest: 15, meetings: 2 },
      { day: "Cmt", views: 34, interest: 4, meetings: 1 },
      { day: "Paz", views: 28, interest: 3, meetings: 0 },
    ],
    []
  );

  const progressMetrics = useMemo(() => ({ mvpCompletion: 75, userGrowth: 450, monthlyGrowth: 23, mrr: 45000, mrrGrowth: 18 }), []);
  const developmentChecklist = useMemo(
    () => [
      { task: "MVP Development", completed: true },
      { task: "Beta Testing", completed: true },
      { task: "First 100 Users", completed: true },
      { task: "Product-Market Fit", completed: false },
      { task: "Revenue Generation", completed: false },
      { task: "Scale to 1000 Users", completed: false },
    ],
    []
  );

  // =======================
  // Derived data (DB)
  // =======================
  const startupData = useMemo(() => {
    const goalUsd = startupRow?.fundraising_target_usd ?? null;
    const goalText = goalUsd ? `$${Number(goalUsd).toLocaleString("en-US")}` : "$5M";
    return {
      name: startupRow?.name ?? "AI Commerce Pro",
      stage: startupRow?.stage ?? "MVP",
      sector: startupRow?.sector ?? "E-Ticaret & AI",
      shortDescription:
        startupRow?.one_liner ?? "Yapay zeka destekli kişiselleştirilmiş alışveriş deneyimi sunan next-gen e-ticaret platformu",
      fundingGoal: goalText,
      raised: "$1.2M",
    };
  }, [startupRow]);

  const documents = useMemo(() => {
    return (dbDocuments ?? []).map((d: any) => {
      const ext = (d.file_name?.split(".").pop() || "").toUpperCase();

      const jobs = Array.isArray(d.startup_document_jobs) ? d.startup_document_jobs : [];
      const insights = Array.isArray(d.startup_document_insights) ? d.startup_document_insights : [];

      const lastJob =
        jobs
          .slice()
          .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0] ?? null;

      const lastInsight =
        insights
          .slice()
          .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0] ?? null;

      const aiStatus = lastInsight
        ? "done"
        : lastJob?.status === "processing"
        ? "processing"
        : lastJob?.status === "pending"
        ? "pending"
        : lastJob?.status === "error"
        ? "error"
        : "none";

      return {
        id: d.id,
        file_path: d.file_path,
        name: d.file_name,
        file_name: d.file_name,
        doc_type: d.doc_type,

        type: ext || "FILE",
        size: formatBytes(d.size_bytes),
        uploaded: timeAgo(d.created_at),
        views: 0,
        status: "active",
        category: d.doc_type ?? "other",

        aiStatus,
        aiConfidence: lastInsight?.confidence ?? null,
      };
    });
  }, [dbDocuments]);

  const upcomingMeetings = useMemo(() => {
    if (!dbMeetings?.length) return [];

    return dbMeetings.slice(0, 6).map((m: any) => {
      const dt = formatTRDate(m.scheduled_at);
      const status = String(m.status || "").toLowerCase();
      const confirmed = status === "confirmed" || status === "onaylandi" || status === "approved" || status === "accepted";

      const other = m.requester_id === userId ? m.participant_id : m.requester_id;
      const short = other ? String(other).slice(0, 4).toUpperCase() : "****";
      const inv = `INV-${short}`;

      return {
        title: m.note ? String(m.note).slice(0, 28) : "Toplantı",
        investorId: inv,
        date: dt.date,
        time: dt.time,
        type: m.meeting_link ? "Video" : "Ofis",
        status: confirmed ? "confirmed" : "pending",
        meetingLink: m.meeting_link ?? null,
        location: null,
      };
    });
  }, [dbMeetings, userId]);

  const handleViewMeeting = (meeting: any) => {
    setSelectedMeeting(meeting);
    setShowMeetingDialog(true);
  };

  // =======================
  // Kontrol Merkezi (derived)
  // =======================
  const docCoverage = useMemo(() => {
    const list = dbDocuments ?? [];
    const has = (t: string) => list.some((d: any) => d?.doc_type === t);

    return {
      pitch_deck: has("pitch_deck"),
      other: has("other"),
    };
  }, [dbDocuments]);

  const actionItems = useMemo(() => {
    const items: Array<{
      key: string;
      title: string;
      docType?: string;
      level: "high" | "med" | "low";
      mode: "template" | "upload";
    }> = [];

    if (!docCoverage.pitch_deck) {
      items.push({
        key: "pitch",
        title: "Pitch Deck şablonunu tamamla",
        docType: "pitch_deck",
        level: "high",
        mode: "template",
      });
    }

    if (!docCoverage.other) {
      items.push({
        key: "other",
        title: "Destekleyici belge yükle",
        docType: "other",
        level: "low",
        mode: "upload",
      });
    }

    return items;
  }, [docCoverage]);

  const adminNote = useMemo(() => {
    const st = String(reviewRow?.status ?? "").toLowerCase();
    if (st !== "changes_requested" && st !== "rejected") return null;

    const note = String(reviewRow?.notes || startupRow?.visibility_reason || "").trim();
    if (!note) return null;

    return { status: st, note, short: note.length > 90 ? note.slice(0, 90) + "…" : note };
  }, [reviewRow?.status, reviewRow?.notes, startupRow?.visibility_reason]);

  // =======================
  // Data Room Health (DB RPC - SOURCE OF TRUTH)
  // =======================
  type DataroomHealthRpc = {
    overall: number;
    label: string;
    gate_ok: boolean;
    required_total: number;
    present_required: number;
    docs_with_insight: number;
    coverage_score: number;
    freshness_score: number;
    integrity_score: number;
    insight_coverage_score: number;
    insight_quality_score: number;
    evidence_coverage_score: number;
    consistency_score: number;
    missing_required: string[];
    missing_labels: string[];
    debug?: Record<string, any> | null;
  };

  const [loadingDataroomHealth, setLoadingDataroomHealth] = useState(false);
  const [dataroomRpc, setDataroomRpc] = useState<DataroomHealthRpc | null>(null);

  const refreshDataroomHealth = async (startupId: string) => {
    try {
      setLoadingDataroomHealth(true);

      const { data, error } = await supabase.rpc("svx_get_dataroom_health_v3", {
        p_startup_id: startupId,
      });
      if (error) throw error;

      const row = Array.isArray(data) ? data[0] : data;
      if (!row) {
        setDataroomRpc(null);
        return;
      }

      const next: DataroomHealthRpc = {
        overall: Math.max(0, Math.min(100, Math.round(Number((row as any)?.overall ?? 0) || 0))),
        label: String((row as any)?.label ?? "Kritik").trim() || "Kritik",
        gate_ok: Boolean((row as any)?.gate_ok ?? false),
        required_total: Number((row as any)?.required_total ?? 0) || 0,
        present_required: Number((row as any)?.present_required ?? 0) || 0,
        docs_with_insight: Number((row as any)?.docs_with_insight ?? 0) || 0,
        coverage_score: Number((row as any)?.coverage_score ?? 0) || 0,
        freshness_score: Number((row as any)?.freshness_score ?? 0) || 0,
        integrity_score: Number((row as any)?.integrity_score ?? 0) || 0,
        insight_coverage_score: Number((row as any)?.insight_coverage_score ?? 0) || 0,
        insight_quality_score: Number((row as any)?.insight_quality_score ?? 0) || 0,
        evidence_coverage_score: Number((row as any)?.evidence_coverage_score ?? 0) || 0,
        consistency_score: Number((row as any)?.consistency_score ?? 0) || 0,
        missing_required: Array.isArray((row as any)?.missing_required)
          ? (row as any).missing_required.map(String)
          : [],
        missing_labels: Array.isArray((row as any)?.missing_labels)
          ? (row as any).missing_labels.map(String)
          : [],
        debug:
          (row as any)?.debug && typeof (row as any).debug === "object"
            ? ((row as any).debug as Record<string, any>)
            : null,
      };

      setDataroomRpc(next);
    } catch (e: any) {
      console.warn("refreshDataroomHealth error:", e);
      setDataroomRpc(null);
    } finally {
      setLoadingDataroomHealth(false);
    }
  };

  // =======================
  // Investment Readiness (DB - SOURCE OF TRUTH)
  // =======================
  type InvestmentReadinessRpc = {
    overall: number;
    label: string;
    sendable: boolean;
    caps?: {
      cap: number;
      reason?: string | null;
    } | null;
    components?: {
      startup_core: number;
      market_execution: number;
      traction_signal: number;
      finance_operability: number;
      team_execution: number;
      dataroom: number;
    } | null;
    signals?: {
      has_revenue_signal: boolean;
      has_finance_core: boolean;
      has_team_core: boolean;
      has_traction_core: boolean;
      dataroom_gate_ok: boolean;
      extractor_confidence: number;
    } | null;
    missing_required_fields?: string[];
  };

  const [loadingReadiness, setLoadingReadiness] = useState(false);
  const [readinessRpc, setReadinessRpc] = useState<InvestmentReadinessRpc | null>(null);

  const refreshInvestmentReadiness = async (startupId: string) => {
    try {
      setLoadingReadiness(true);

      const { data, error } = await supabase.rpc("svx_get_investment_readiness_v3", {
        p_startup_id: startupId,
      });
      if (error) throw error;

      if (!data) {
        setReadinessRpc(null);
        return;
      }

      const raw = data as any;

      const capsRaw = raw?.caps ?? null;
      const componentsRaw = raw?.components ?? null;
      const signalsRaw = raw?.signals ?? null;

      const next: InvestmentReadinessRpc = {
        overall: Math.max(0, Math.min(100, Math.round(Number(raw?.overall ?? 0) || 0))),
        label: String(raw?.label ?? "Not Ready").trim() || "Not Ready",
        sendable: Boolean(raw?.sendable ?? false),
        caps:
          capsRaw && typeof capsRaw === "object"
            ? {
                cap: Math.max(0, Math.min(100, Math.round(Number(capsRaw?.cap ?? 100) || 100))),
                reason: capsRaw?.reason ?? null,
              }
            : null,
        components:
          componentsRaw && typeof componentsRaw === "object"
            ? {
                startup_core: Math.max(0, Math.min(12, Number(componentsRaw?.startup_core ?? 0) || 0)),
                market_execution: Math.max(0, Math.min(13, Number(componentsRaw?.market_execution ?? 0) || 0)),
                traction_signal: Math.max(0, Math.min(28, Number(componentsRaw?.traction_signal ?? 0) || 0)),
                finance_operability: Math.max(0, Math.min(22, Number(componentsRaw?.finance_operability ?? 0) || 0)),
                team_execution: Math.max(0, Math.min(12, Number(componentsRaw?.team_execution ?? 0) || 0)),
                dataroom: Math.max(0, Math.min(13, Number(componentsRaw?.dataroom ?? 0) || 0)),
              }
            : null,
        signals:
          signalsRaw && typeof signalsRaw === "object"
            ? {
                has_revenue_signal: Boolean(signalsRaw?.has_revenue_signal ?? false),
                has_finance_core: Boolean(signalsRaw?.has_finance_core ?? false),
                has_team_core: Boolean(signalsRaw?.has_team_core ?? false),
                has_traction_core: Boolean(signalsRaw?.has_traction_core ?? false),
                dataroom_gate_ok: Boolean(signalsRaw?.dataroom_gate_ok ?? false),
                extractor_confidence: Math.max(
                  0,
                  Math.min(1, Number(signalsRaw?.extractor_confidence ?? 0) || 0)
                ),
              }
            : null,
        missing_required_fields: Array.isArray(raw?.missing_required_fields)
          ? raw.missing_required_fields.map(String)
          : [],
      };

      setReadinessRpc(next);
    } catch (e: any) {
      console.warn("refreshInvestmentReadiness error:", e);
      setReadinessRpc(null);
    } finally {
      setLoadingReadiness(false);
    }
  };

  // =======================
  // ✅ Yatırım Hazırlık Seviyesi (ayrı skor) = Investment Readiness overall
  // =======================
  const investmentReadinessScore = useMemo(() => {
    const v = Number(readinessRpc?.overall ?? 0) || 0;
    return Math.max(0, Math.min(100, Math.round(v)));
  }, [readinessRpc?.overall]);

  const investmentReadinessLabelUi = useMemo(() => {
    const raw = String(readinessRpc?.label ?? "").trim().toLowerCase();

    if (raw === "strong") return "Güçlü";
    if (raw === "promising") return "Umut Verici";
    if (raw === "needs work") return "Güçlendirilmeli";
    return "Hazır Değil";
  }, [readinessRpc?.label]);

  const investorInsights = useMemo(() => {
    if (!readinessRpc) return [];

    const s = readinessRpc.signals ?? {};

    return [
      {
        metric: "Hikaye Netliği",
        perception:
          (s.extractor_confidence ?? 0) >= 0.7
            ? "Güçlü"
            : (s.extractor_confidence ?? 0) >= 0.5
            ? "Orta"
            : "Zayıf",
        detail:
          (s.extractor_confidence ?? 0) >= 0.7
            ? "Anlatım net ve yatırımcı tarafından hızlı anlaşılır."
            : (s.extractor_confidence ?? 0) >= 0.5
            ? "Anlatım kısmen net ancak daha yapılandırılmış olabilir."
            : "Belge anlatımı yatırımcı açısından hâlâ zayıf görünüyor.",
      },
      {
        metric: "Traction",
        perception: s.has_traction_core ? "Olumlu" : "Eksik",
        detail: s.has_traction_core
          ? "Temel traction sinyalleri mevcut."
          : "Traction verisi zayıf veya eksik.",
      },
      {
        metric: "Finansal Disiplin",
        perception: s.has_finance_core ? "Orta" : "Zayıf",
        detail: s.has_finance_core
          ? "Temel finans verileri mevcut."
          : "Finansal yapı yatırımcı açısından henüz yeterince net değil.",
      },
    ];
  }, [readinessRpc]);

  const improvementItems = useMemo(() => {
    if (!readinessRpc) return [];

    const s = readinessRpc.signals ?? {};
    const items: { title: string; priority: "Yüksek" | "Orta"; detail: string }[] = [];

    if (!s.has_traction_core) {
      items.push({
        title: "Traction Katmanını Güçlendir",
        priority: "Yüksek",
        detail: "MRR, kullanıcı büyümesi, aktif müşteri ve doğrulama metriklerini net ekle.",
      });
    }

    if (!s.has_finance_core) {
      items.push({
        title: "Finansal Çekirdeği Tamamla",
        priority: "Yüksek",
        detail: "Burn, runway, pricing ve unit economics alanlarını yatırımcı standardında doldur.",
      });
    }

    if ((s.extractor_confidence ?? 0) < 0.6) {
      items.push({
        title: "Pitch Anlatımını Netleştir",
        priority: "Orta",
        detail: "Problem, çözüm, GTM ve roadmap anlatısını daha structured hale getir.",
      });
    }

    if (!s.has_team_core) {
      items.push({
        title: "Takım Netliğini Artır",
        priority: "Orta",
        detail: "Kurucu ekip rolleri, sorumluluklar ve kritik işe alım planını daha net yaz.",
      });
    }

    if (!items.length) {
      items.push({
        title: "Yapı Güçlü",
        priority: "Orta",
        detail: "Şu an belirgin kritik eksik görünmüyor. Sonraki adım kalite ve kanıt seviyesini artırmak.",
      });
    }

    return items;
  }, [readinessRpc]);

  const scoreImprovementTracks = useMemo(() => {
    if (!readinessRpc) {
      return [
        {
          title: "Pitch Anlatımı",
          currentScore: 40,
          targetScore: 80,
          impact: "+10 skor",
          actions: ["Problem → çözüm anlatısını netleştir"],
          priority: "Orta" as const,
        },
      ];
    }

    const c = readinessRpc.components ?? {};
    const s = readinessRpc.signals ?? {};

    const startupCore = Math.max(0, Math.min(12, Number(c.startup_core ?? 0) || 0));
    const marketExecution = Math.max(0, Math.min(13, Number(c.market_execution ?? 0) || 0));
    const tractionSignal = Math.max(0, Math.min(28, Number(c.traction_signal ?? 0) || 0));
    const financeOperability = Math.max(0, Math.min(22, Number(c.finance_operability ?? 0) || 0));

    const pitchCurrent = Math.min(100, Math.round(((startupCore + marketExecution) / 25) * 100));
    const financeCurrent = Math.min(100, Math.round((financeOperability / 22) * 100));
    const tractionCurrent = Math.min(100, Math.round((tractionSignal / 28) * 100));

    const tracks = [
      {
        title: "Pitch Anlatımı",
        currentScore: pitchCurrent,
        targetScore: 90,
        impact: pitchCurrent < 70 ? "+12 skor" : "+6 skor",
        priority: ((s.extractor_confidence ?? 0) < 0.6 ? "Yüksek" : "Orta") as "Yüksek" | "Orta",
        actions: [
          "Problem → çözüm → neden şimdi akışını sadeleştir",
          "Pazar ve rekabet anlatısını daha net ayır",
          "Roadmap ve GTM kurgusunu daha structured yaz",
        ],
      },
      {
        title: "Finansal Model",
        currentScore: financeCurrent,
        targetScore: 85,
        impact: !s.has_finance_core ? "+15 skor" : "+7 skor",
        priority: (!s.has_finance_core ? "Yüksek" : "Orta") as "Yüksek" | "Orta",
        actions: [
          "Burn, runway ve pricing modelini netleştir",
          "Unit economics alanını daha yatırımcı odaklı doldur",
          "Gelir modeli ve finansal varsayımları sadeleştir",
        ],
      },
      {
        title: "Traction Katmanı",
        currentScore: tractionCurrent,
        targetScore: 88,
        impact: !s.has_traction_core ? "+18 skor" : "+8 skor",
        priority: (!s.has_traction_core ? "Yüksek" : "Orta") as "Yüksek" | "Orta",
        actions: [
          "MRR, ARR ve müşteri doğrulama metriklerini güçlendir",
          "Kullanıcı büyümesi / aktif kullanım sinyalini net göster",
          "Kanıt seviyesini sayısal verilerle artır",
        ],
      },
    ];

    return tracks;
  }, [readinessRpc]);

  const readinessUpdatedAgo = useMemo(() => {
  if (!preseedUpdatedAt) return null;

  const t = new Date(preseedUpdatedAt).getTime();
  if (!Number.isFinite(t)) return null;

  const diffMs = Date.now() - t;
  const sec = Math.floor(diffMs / 1000);

  if (sec < 60) return "Son güncelleme: az önce";

  const min = Math.floor(sec / 60);
  if (min < 60) return `Son güncelleme: ${min} dk önce`;

  const hour = Math.floor(min / 60);
  if (hour < 24) return `Son güncelleme: ${hour} sa önce`;

  const day = Math.floor(hour / 24);
  return `Son güncelleme: ${day} g önce`;
}, [preseedUpdatedAt]);

const investmentReadinessMeta = useMemo(() => {
  const overall = Math.max(0, Math.min(100, Number(readinessRpc?.overall ?? 0) || 0));
  const sendable = Boolean(readinessRpc?.sendable ?? false);
  const rawLabel = String(readinessRpc?.label ?? "").trim().toLowerCase();

  const components = readinessRpc?.components ?? null;
  const signals = readinessRpc?.signals ?? null;

  const startupCore = Math.max(0, Math.min(12, Number(components?.startup_core ?? 0) || 0));
  const marketExecution = Math.max(0, Math.min(13, Number(components?.market_execution ?? 0) || 0));
  const tractionSignal = Math.max(0, Math.min(28, Number(components?.traction_signal ?? 0) || 0));
  const financeOperability = Math.max(0, Math.min(22, Number(components?.finance_operability ?? 0) || 0));
  const teamExecution = Math.max(0, Math.min(12, Number(components?.team_execution ?? 0) || 0));
  const dataroomComponent = Math.max(0, Math.min(13, Number(components?.dataroom ?? 0) || 0));

  const dataroomGateOk = Boolean(signals?.dataroom_gate_ok ?? false);
  const hasRevenueSignal = Boolean(signals?.has_revenue_signal ?? false);
  const hasFinanceCore = Boolean(signals?.has_finance_core ?? false);
  const hasTeamCore = Boolean(signals?.has_team_core ?? false);
  const hasTractionCore = Boolean(signals?.has_traction_core ?? false);
  const extractorConfidence = Math.max(0, Math.min(1, Number(signals?.extractor_confidence ?? 0) || 0));

  let label = "Hazır Değil";
  if (rawLabel === "strong") label = "Güçlü";
  else if (rawLabel === "promising") label = "Umut Verici";
  else if (rawLabel === "needs work") label = "Güçlendirilmeli";

  let tone: "good" | "warn" | "bad" = "bad";
  if (rawLabel === "strong") tone = "good";
  else if (rawLabel === "promising" || rawLabel === "needs work") tone = "warn";

  let message =
    "Startup profilin yatırımcı standardına yaklaşmış olsa da, daha güçlü kanıt ve güven seviyesi için birkaç kritik alanı iyileştirmen gerekiyor.";

  if (!dataroomGateOk) {
    message =
      "Veri odası kapısı henüz açılmadı. Pitch deck, finansal netlik ve temel yatırımcı alanları daha tutarlı hale gelmeli.";
  } else if (!hasTractionCore) {
    message =
      "En kritik eksiklerden biri traction sinyali. Ticari ilerleme ve doğrulama netleşmeden skor üst banda çıkmaz.";
  } else if (!hasRevenueSignal) {
    message =
      "Gelir sinyali henüz yeterli değil. MRR veya ARR olmadan yatırım hazırlık seviyesi sınırlı kalır.";
  } else if (!hasFinanceCore) {
    message =
      "Finansal çekirdek eksik. Burn, runway, pricing ve unit economics tarafı daha net hale gelmeli.";
  } else if (!hasTeamCore) {
    message =
      "Takım özeti yatırımcı güveni için kritik. Kim, neyi, hangi geçmişle yürütüyor net görünmeli.";
  } else if (extractorConfidence < 0.6) {
    message =
      "Yapı güçlü olsa da belge güven sinyali hâlâ orta seviyede. Anlatı netliği ve belge kalitesi arttıkça skor daha yukarı taşınabilir.";
  } else if (sendable && rawLabel === "strong") {
    message =
      "Startup’ın yatırımcıya sunulabilirlik seviyesi güçlü görünüyor. Belgeler, metrikler ve operasyonel sinyaller iyi hizalanmış durumda.";
  } else if (sendable) {
    message =
      "Yatırımcıya çıkabilecek seviyedesin. Birkaç kalite artışı ile profilini daha üst banda taşıyabilirsin.";
  }

  return {
    overall,
    sendable,
    label,
    tone,
    message,
    readinessUpdatedAgo,
    startupCore,
    marketExecution,
    tractionSignal,
    financeOperability,
    teamExecution,
    dataroomComponent,
    dataroomGateOk,
    hasRevenueSignal,
    hasFinanceCore,
    hasTeamCore,
    hasTractionCore,
    extractorConfidence,
  };
}, [readinessRpc, readinessUpdatedAgo]);

  // =======================
  // Data Room Health (UI fallback + DB override)
  // =======================
  const dataRoomHealth = useMemo(() => {
  const overall = Math.max(0, Math.min(100, Number(dataroomRpc?.overall ?? 0) || 0));
  const label = String(dataroomRpc?.label ?? "").trim() || "Zayıf";
  const gateOk = Boolean(dataroomRpc?.gate_ok ?? false);

  const requiredCount = Number(dataroomRpc?.required_total ?? 0) || 0;
  const uploadedCount = Number(dataroomRpc?.present_required ?? 0) || 0;
  const docsWithInsight = Number(dataroomRpc?.docs_with_insight ?? 0) || 0;

  const missingTypes = Array.isArray(dataroomRpc?.missing_required) ? dataroomRpc!.missing_required : [];
  const missingLabels = Array.isArray(dataroomRpc?.missing_labels) ? dataroomRpc!.missing_labels : [];

  let summary = "Veri odası gelişiyor. Belgelerin kalitesi ve kanıt kapsamı artırıldıkça yatırımcı güveni güçlenir.";

  if (overall >= 80) {
    summary = "Veri odası güçlü seviyede. İçgörü kalitesi ve kanıt kapsamını koruyarak yatırımcı incelemesine hazır tutabilirsin.";
  } else if (overall >= 60) {
    summary = "Veri odası iyi seviyede. Eksik içgörü, tutarlılık ve kanıt alanlarını tamamlayarak daha güçlü hale getirebilirsin.";
  } else if (overall >= 40) {
    summary = "Data room'unuz genel olarak iyi durumda";
  }

  const strengths =
    uploadedCount > 0
      ? [
          ...(uploadedCount >= 1
            ? [
                {
                  doc: "Pitch Deck Hazır",
                  status: "Hazır",
                  note: "En güncel pitch deck veri odasında mevcut ve yatırımcı değerlendirmesi için temel kaynak olarak kullanılabilir.",
                },
              ]
            : []),
          ...(docsWithInsight >= 3
            ? [
                {
                  doc: "İçgörü Kapsamı",
                  status: "Güçlü",
                  note: "Veri odası belgelerinin önemli kısmı analiz edilerek içgörü üretmiş durumda.",
                },
              ]
            : []),
          ...(Number(dataroomRpc?.evidence_coverage_score ?? 0) >= 40
            ? [
                {
                  doc: "Kanıt Kapsamı",
                  status: "İyi",
                  note: "Belgeler yatırımcı değerlendirmesini destekleyecek düzeyde kanıt üretmeye başlıyor.",
                },
              ]
            : []),
        ]
      : [];

  const improvements = [
    ...(missingLabels.length
      ? missingLabels.map((doc) => ({
          doc,
          priority: "Kritik",
          issue: "Zorunlu veri odası dokümanı eksik.",
          action: "Eksik belgeyi yükleyerek veri odası bütünlüğünü tamamla.",
        }))
      : []),
    ...(docsWithInsight < 3
      ? [
          {
            doc: "İçgörü Üretimi",
            priority: "Yüksek",
            issue: "Belgelerin yeterli kısmında analiz/içgörü katmanı henüz oluşmamış.",
            action: "Belgeleri doğrulayıp analiz süreçlerinin tamamlanmasını sağla.",
          },
        ]
      : []),
    ...((Number(dataroomRpc?.evidence_coverage_score ?? 0) < 40)
      ? [
          {
            doc: "Kanıt Kapsamı",
            priority: "Yüksek",
            issue: "Veri odası yatırımcıya yeterli kanıt derinliği sunmuyor.",
            action: "Belgeleri daha güçlü veri, metrik ve destekleyici içerikle zenginleştir.",
          },
        ]
      : []),
    ...((Number(dataroomRpc?.consistency_score ?? 0) < 25)
      ? [
          {
            doc: "Tutarlılık",
            priority: "Orta",
            issue: "Belgeler arasında anlatım ve veri tutarlılığı zayıf görünüyor.",
            action: "Pitch, finansal model ve operasyonel anlatıyı aynı hikâyede hizala.",
          },
        ]
      : []),
  ];

  const mostViewed: Array<{ doc: string; views: number; avgTime: string }> = [];

  return {
    overall,
    label,
    requiredCount,
    uploadedCount,
    docsWithInsight,
    missingTypes,
    missingLabels,
    summary,
    freeSummary: summary,
    gateOk,
    proAnalysis: {
      strengths,
      improvements,
      mostViewed,
    },
  };
}, [dataroomRpc]);


  // ✅ Investor interactions: DB varsa DB, yoksa fallback
  const investorInteractions = useMemo(() => {
    const freeFallback = [
      { action: "Pitch Deck görüntülendi", time: "2s önce", investorId: "INV-A472" },
      { action: "Financial indirildi", time: "6s önce", investorId: "INV-C1M9" },
      { action: "Toplantı isteği", time: "1g önce", investorId: "INV-B8K3" },
    ];

    if (investorEventsDb?.length) {
      return {
        freeView: investorEventsDb.map((x) => ({ action: x.action, time: x.time, investorId: x.investorId })),
        proView: investorEventsDb,
      };
    }

    return { freeView: freeFallback, proView: [] as any[] };
  }, [investorEventsDb]);

  const investorMatchStats = useMemo(() => {
    const totalMatches = isPro ? 48 : 12;
    const highMatches = isPro ? 9 : 3;

    return {
      totalMatches,
      highMatches,
      freePreview: preseedScore >= 70 ? "İyi sinyal: bazı yatırımcı profilleriyle güçlü eşleşme var." : "Eşleşme düşük; önce data room ve metrikleri güçlendir.",
      proMatches: [
        { investorId: "INV-A472", match: 92, type: "Seed VC", reasons: ["Sektör uyumu", "B2B büyüme tecrübesi", "Ticket uyumu"] },
        { investorId: "INV-B8K3", match: 87, type: "Angel", reasons: ["GTM desteği", "Network", "Operasyonel destek"] },
        { investorId: "INV-C1M9", match: 81, type: "Pre-Seed Fund", reasons: ["AI thesis", "Erken aşama odak", "Hızlı karar"] },
      ],
    };
  }, [isPro, preseedScore]);

  // =======================
  // Helpers (DB)
  // =======================
  const fetchPreseed = async (startupId: string) => {
    const { data, error } = await supabase
      .from("startup_preseed_readiness")
      .select("readiness_score, readiness_label, updated_at")
      .eq("startup_id", startupId)
      .maybeSingle();

    if (error) throw error;

    const scoreNum = Math.max(0, Math.min(100, Number(data?.readiness_score ?? 0) || 0));
    const rawLabel = String(data?.readiness_label ?? "BLOCKED").trim();
    const label = rawLabel.length ? rawLabel : "BLOCKED";

    const blockedByLabel = label.toUpperCase() === "BLOCKED";
    const gate = !blockedByLabel && scoreNum >= 70;

    setPreseedGateOk(gate);
    setPreseedScore(scoreNum);
    setPreseedLabel(label);
    setPreseedUpdatedAt(data?.updated_at ?? null);

    return data;
  };

  const recomputePreseed = async (startupId: string) => {
    try {
      // DB: recompute (upsert ediyor varsayımıyla)
      const { error } = await supabase.rpc("svx_recompute_preseed_readiness_v3", {
        p_startup_id: startupId,
      });
      if (error) throw error;

      // ardından tekrar oku (UI state güncellensin)
      await fetchPreseed(startupId);
    } catch (e: any) {
      console.warn("recomputePreseed error:", e);
      // recompute fail olursa yine fetchPreseed ile en azından state set edelim
      try {
        await fetchPreseed(startupId);
      } catch {}
    }
  };

  const fetchProRequestStatus = async (uid: string) => {
    const { data, error } = await supabase
      .from("pro_requests")
      .select("status, created_at")
      .eq("user_id", uid)
      .in("status", ["pending", "approved"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    const st = String(data?.status ?? "").toLowerCase().trim();
    if (st === "pending" || st === "approved") return st as "pending" | "approved";
    return "none" as const;
  };

  const fetchReviewQueue = async (startupId: string) => {
    const { data, error } = await supabase.from("startup_review_queue").select("*").eq("startup_id", startupId).maybeSingle();
    if (error) throw error;

    const row = (data as any) ?? null;
    if (!row) {
      setReviewRow(null);
      return null;
    }

    const raw = String(row.status ?? "").toLowerCase().trim();
    const ok: ReviewQueueStatus[] = ["pending", "approved", "rejected", "changes_requested"];
    const status: ReviewQueueStatus = ok.includes(raw as ReviewQueueStatus) ? (raw as ReviewQueueStatus) : "pending";

    const fixed: ReviewQueueRow = { ...(row as ReviewQueueRow), status };
    setReviewRow(fixed);
    return fixed;
  };

  // =======================
  // Admin submit state (DB gates)
  // =======================
  const submitUi = useMemo(() => {
    const sVis = String(startupRow?.visibility_status ?? "").toLowerCase().trim();
    const qStat = String(reviewRow?.status ?? "").toLowerCase().trim();

    if (qStat === "pending" || sVis === "review_pending") {
      return { label: "İncelemede", disabled: true, reason: "Admin incelemesi devam ediyor." };
    }

    if (sVis === "approved" || qStat === "approved") {
      return { label: "Onaylandı", disabled: true, reason: "Zaten onaylandı." };
    }

    if (!readinessRpc?.sendable) {
      const reasons: string[] = [];

      if (!Boolean(readinessRpc?.signals?.dataroom_gate_ok ?? false)) {
        reasons.push("veri odası kapısı henüz açık değil");
      }

      if (!Boolean(readinessRpc?.signals?.has_traction_core ?? false)) {
        reasons.push("traction sinyali eksik");
      }

      if (!Boolean(readinessRpc?.signals?.has_revenue_signal ?? false)) {
        reasons.push("gelir sinyali yetersiz");
      }

      if (!Boolean(readinessRpc?.signals?.has_finance_core ?? false)) {
        reasons.push("finansal çekirdek eksik");
      }

      if (!Boolean(readinessRpc?.signals?.has_team_core ?? false)) {
        reasons.push("takım özeti yetersiz");
      }

      const capReason = String(readinessRpc?.caps?.reason ?? "").trim();
      if (capReason) reasons.push(capReason);

      return {
        label: "Admin Onayına Gönder",
        disabled: true,
        reason:
          reasons.length > 0
            ? `Henüz gönderime hazır değil: ${reasons.join(", ")}.`
            : "Henüz gönderime hazır değil.",
      };
    }

    return { label: "Admin Onayına Gönder", disabled: false, reason: "" };
  }, [
    startupRow?.visibility_status,
    reviewRow?.status,
    readinessRpc?.sendable,
    readinessRpc?.signals?.dataroom_gate_ok,
    readinessRpc?.signals?.has_traction_core,
    readinessRpc?.signals?.has_revenue_signal,
    readinessRpc?.signals?.has_finance_core,
    readinessRpc?.signals?.has_team_core,
    readinessRpc?.caps?.reason,
  ]);

  // =======================
  // ✅ MatchScore refresh helper (Backend)
  // =======================
  const refreshMatchScoreNow = async (startupId: string) => {
    try {
      setLoadingMatchScore(true);

      const { data, error } = await supabase.rpc("compute_startup_matchscore_v4", {
        p_startup_id: startupId,
      });
      if (error) throw error;

      const res = (data as any) ?? null;
      setMatchScoreRpc(res);

      // ✅ Overall
      const rawOverall = Number(res?.match_score ?? 0) || 0;
      const overall = Math.max(0, Math.min(100, Math.round(rawOverall)));

      // ✅ v4 → components
      const componentsRaw = Array.isArray(res?.components) ? res.components : [];

      const categories = componentsRaw
        .map((c: any) => ({
          name: String(c?.name ?? "").trim(),
          score: Math.max(0, Math.min(100, Math.round(Number(c?.score ?? 0) || 0))),
        }))
        .filter((x: any) => x.name.length > 0)
        .slice(0, 12);

      setMatchScoreAnalysis({
        overall,
        categories,
        _debug: res?.xai ?? null, // 🔥 debug artık burada
      });

    } catch (e: any) {
      console.warn("refreshMatchScoreNow(DB) error:", e);
      setMatchScoreRpc(null);
      setMatchScoreAnalysis({ overall: 0, categories: [] });
    } finally {
      setLoadingMatchScore(false);
    }
  };

  useEffect(() => {
    if (!startupRow?.id) {
      setMatchScoreAnalysis({ overall: 0, categories: [] });
      return;
    }
    refreshMatchScoreNow(startupRow.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startupRow?.id]);

  const overallScore = useMemo(() => {
    const v = Number(matchScoreAnalysis?.overall ?? 0) || 0;
    return Math.max(0, Math.min(100, Math.round(v)));
  }, [matchScoreAnalysis?.overall]);

  // =======================
  // Modal açılınca form hydrate
  // =======================
  useEffect(() => {
    if (!showProfileEditDialog) return;

    setEditName(profileRow?.full_name ?? "");
    setEditRole(profileRow?.headline ?? "");
    setEditEmail(profileRow?.email ?? "");

    setStName(startupRow?.name ?? "");
    setStOneLiner(startupRow?.one_liner ?? "");
    setStSector(startupRow?.sector ?? "");
    setStStage(startupRow?.stage ?? "");
    setStLocation(startupRow?.location ?? "");
    setStWebsite(startupRow?.website ?? "");

    setStTargetUsd(startupRow?.fundraising_target_usd == null ? "" : String(startupRow.fundraising_target_usd));
    setStTeamSize(startupRow?.team_size == null ? "" : String(startupRow.team_size));
    setStTractionSummary(startupRow?.traction_summary ?? "");
    setStValuationUsd(startupRow?.valuation_usd == null ? "" : String(startupRow.valuation_usd));

    // ✅ sector mode auto-detect
    const s = String(startupRow?.sector ?? "").trim();
    if (s && (TOP_SECTORS as readonly string[]).includes(s)) {
      setStSectorMode("preset");
      setStSector(s);
      setStSectorOther("");
    } else if (s) {
      setStSectorMode("other");
      setStSector("");
      setStSectorOther(s);
    } else {
      setStSectorMode("preset");
      setStSector("");
      setStSectorOther("");
    }

    const locFromDb = String(startupRow?.location ?? "").trim();
    setLocQuery(locFromDb);
    setLocPicked(Boolean(locFromDb));
    setLocOptions([]);
    setLocOpen(false);
    setLocLoading(false);
    setLocError(null);

    setNewPass("");
    setNewPass2("");
  }, [showProfileEditDialog, profileRow, startupRow]); // TOP_SECTORS stable

  // =======================
  // Load DB
  // =======================
  useEffect(() => {
    let alive = true;

    async function loadAll() {
      try {
        setLoadingDb(true);

        const { data: uRes, error: uErr } = await supabase.auth.getUser();
        if (uErr) throw uErr;

        const u = uRes.user;
        if (!u) {
          toast.error("Oturum bulunamadı. Lütfen giriş yapın.");
          navigate("/login");
          return;
        }

        if (!alive) return;
        setUserId(u.id);
        setEditEmail(u.email ?? "");

        // Pro request status
        try {
          setCheckingProReq(true);
          const stReq = await fetchProRequestStatus(u.id);
          if (!alive) return;
          setProRequestStatus(stReq);
        } catch (e) {
          console.warn("pro_requests fetch error:", e);
          setProRequestStatus("none");
        } finally {
          if (alive) setCheckingProReq(false);
        }

        // Profile
        const { data: p, error: pErr } = await supabase.from("profiles").select("*").eq("user_id", u.id).maybeSingle();
        if (pErr) throw pErr;

        let profile = p;

        if (!profile) {
          const { error: upErr } = await supabase
            .from("profiles")
            .upsert(
              { user_id: u.id, email: u.email, role: "entrepreneur", full_name: "", is_pro: false },
              { onConflict: "user_id", ignoreDuplicates: true }
            );

          if (upErr && (upErr as any).code !== "23505") throw upErr;

          const { data: p2, error: p2Err } = await supabase.from("profiles").select("*").eq("user_id", u.id).maybeSingle();
          if (p2Err) throw p2Err;

          profile = p2;
        }

        if (!alive) return;
        setProfileRow(profile);

        setIsPro(Boolean(profile?.is_pro));
        setEditName(profile?.full_name || "");
        setEditRole(profile?.headline || "");

        // Startup
        const { data: sList, error: sErr } = await supabase
          .from("startups")
          .select("*")
          .eq("owner_id", u.id)
          .order("created_at", { ascending: true })
          .limit(1);

        if (sErr) throw sErr;

        const st = sList?.[0] ?? null;
        if (!alive) return;

        setStartupRow(st);

        setStName(st?.name ?? "");
        setStOneLiner(st?.one_liner ?? "");
        setStSector(st?.sector ?? "");
        setStStage(st?.stage ?? "");
        setStLocation(st?.location ?? "");
        setStWebsite(st?.website ?? "");
        setStTargetUsd(st?.fundraising_target_usd ? String(st.fundraising_target_usd) : "");
        setStTeamSize(st?.team_size == null ? "" : String(st.team_size));
        setStTractionSummary(st?.traction_summary ?? "");
        setStValuationUsd(st?.valuation_usd == null ? "" : String(st.valuation_usd));

        if (!st?.id) {
          setDbDocuments([]);
          setDbMeetings([]);
          setReviewRow(null);
          setPreseedGateOk(false);
          setPreseedScore(0);
          setPreseedLabel("BLOCKED");
          setDataroomRpc(null);
          setReadinessRpc(null);
          setInboxThreads([]);
          setInvestorEventsDb([]);
          return;
        }

        // Documents
        const { data: dList, error: dErr } = await supabase
          .from("startup_documents")
          .select(
            `
            id,
            startup_id,
            owner_id,
            doc_type,
            file_name,
            file_path,
            mime_type,
            size_bytes,
            created_at,
            startup_document_jobs ( status, created_at ),
            startup_document_insights (
              doc_type,
              extracted,
              missing_fields,
              warnings,
              confidence,
              model_name,
              prompt_version,
              created_at
            )
          `
          )
          .eq("startup_id", st.id)
          .order("created_at", { ascending: false });

        if (dErr) throw dErr;
        if (!alive) return;
        setDbDocuments(dList ?? []);

        // ✅ DataRoom + Investment Readiness (DB source of truth)
        try {
          await loadDocuments(st.id);
        } catch {}

        try {
          await loadInvestorPackTemplateAnswers(st.id);
        } catch {}

        try {
          await refreshDataroomHealth(st.id);
        } catch {}

        try {
          await refreshInvestmentReadiness(st.id);
        } catch {}

        // Meetings
        const { data: mList, error: mErr } = await supabase
          .from("meetings")
          .select("*")
          .eq("startup_id", st.id)
          .or(`requester_id.eq.${u.id},participant_id.eq.${u.id}`)
          .order("scheduled_at", { ascending: true });

        if (mErr) {
          console.warn("meetings fetch error:", mErr);
          setDbMeetings([]);
        } else {
          if (!alive) return;
          setDbMeetings(mList ?? []);
        }

        // Preseed readiness
        try {
          await recomputePreseed(st.id);
        } catch (e: any) {
          console.warn("preseed recompute error:", e);
          setPreseedGateOk(false);
          setPreseedScore(0);
          setPreseedLabel("BLOCKED");
        }

        // Review queue
        try {
          await fetchReviewQueue(st.id);
        } catch (e: any) {
          console.warn("startup_review_queue fetch error:", e);
          setReviewRow(null);
        }

        // ✅ Investor Events + Inbox Threads (DB)
        try {
          await fetchInvestorEvents(st.id);
        } catch {}
        try {
          await fetchInboxThreads(st.id, u.id);
        } catch {}
      } catch (e: any) {
        console.error(e);
        toast.error(e?.message ?? "Veriler yüklenemedi");
      } finally {
        if (alive) setLoadingDb(false);
      }
    }

    loadAll();
    return () => {
      alive = false;
    };
  }, [navigate]);

  // =======================
  // Handlers (DB + Storage)
  // =======================
  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      navigate("/login");
    } catch (e: any) {
      toast.error(e?.message ?? "Çıkış yapılamadı");
    }
  };

  const handleSaveProfile = async () => {
    try {
      if (!userId) return toast.error("User bulunamadı");

      const { data, error } = await supabase
        .from("profiles")
        .upsert(
          {
            user_id: userId,
            email: editEmail || null,
            full_name: (editName ?? "").trim() || null,
            headline: (editRole ?? "").trim() || null,
            role: "entrepreneur",
          },
          { onConflict: "user_id" }
        )
        .select("*")
        .maybeSingle();

      if (error) throw error;

      setProfileRow(data ?? null);
      toast.success("Profil güncellendi!");
      setShowProfileEditDialog(false);
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message ?? "Profil kaydedilemedi");
    }
  };

  const handleSaveStartup = async () => {
    try {
      if (!userId) return toast.error("User bulunamadı");
      if (!startupRow?.id) return toast.error("Startup bulunamadı");

      setSavingStartup(true);

      const startupId = startupRow.id;
      const finalSector =
        stSectorMode === "other" ? (stSectorOther ?? "").trim() : (stSector ?? "").trim();

      // -----------------------------
      // 1) STARTUPS
      // -----------------------------
      const startupPayload: Record<string, any> = {
        name: (stName ?? "").trim() || null,
        one_liner: (stOneLiner ?? "").trim() || null,
        sector: finalSector || null,
        stage: (stStage ?? "").trim() || null,
        location: (stLocation ?? "").trim() || null,
        website: (stWebsite ?? "").trim() || null,
        fundraising_target_usd:
          (stTargetUsd ?? "").trim() === "" ? null : Number(stTargetUsd),
        team_size:
          (stTeamSize ?? "").trim() === "" ? null : Number(stTeamSize),
        traction_summary: (stTractionSummary ?? "").trim() || null,
        valuation_usd:
          (stValuationUsd ?? "").trim() === "" ? null : Number(stValuationUsd),
      };

      const { data: startupData, error: startupErr } = await supabase
        .from("startups")
        .update(startupPayload)
        .eq("id", startupId)
        .select("*")
        .single();

      if (startupErr) throw startupErr;

      // -----------------------------
      // 2) TRACTION
      // -----------------------------
      const tractionPayload: Record<string, any> = {
        startup_id: startupId,
        total_users: (stUsers ?? "").trim() === "" ? null : Number(stUsers),
        active_users:
          (stActiveUsers ?? "").trim() === "" ? null : String(stActiveUsers).trim(),
        mrr_usd: (stMRR ?? "").trim() === "" ? null : Number(stMRR),
        monthly_growth_rate:
          (stMoMGrowth ?? "").trim() === "" ? null : Number(stMoMGrowth),
        retention_30d_pct:
          (stRetention ?? "").trim() === "" ? null : Number(stRetention),
        pilots_count: (stPilots ?? "").trim() === "" ? null : Number(stPilots),
        paying_customers:
          (stPaidCustomers ?? "").trim() === "" ? null : Number(stPaidCustomers),
        traction_note: (stTractionNote ?? "").trim() || null,
        updated_at: new Date().toISOString(),
      };

      const { error: tractionErr } = await supabase
        .from("startup_traction_metrics")
        .upsert(tractionPayload, { onConflict: "startup_id" });

      if (tractionErr) throw tractionErr;

      // -----------------------------
      // 4) LEGAL & RISK
      // text field'lerden boolean türetme
      // -----------------------------
      const legalPayload: Record<string, any> = {
        startup_id: startupId,

        // legacy boolean kolonlar
        is_incorporated:
          stIncorporationStatus === "incorporated_tr" ||
          stIncorporationStatus === "incorporated_global",
        ip_clear: stIpStatus === "owned",
        operates_in_regulated_sector: false, // ileride ayrı alan eklenirse bağlarız
        has_key_dependency_risk: false, // ileride founder/team verisinden türetilebilir
        has_pitch_deck: Array.isArray(dbDocuments)
          ? dbDocuments.some((d: any) => d?.doc_type === "pitch_deck")
          : false,
        has_shareholders_agreement: false,
        has_ip_assignment: stIpStatus === "owned",
        has_privacy_policy: stPrivacyCompliance === "ready",
        has_terms_of_service: stContractsStatus === "advanced",

        // extended text kolonlar
        incorporation_status: (stIncorporationStatus ?? "").trim() || null,
        cap_table_ready: (stCapTableReady ?? "").trim() || null,
        ip_status: (stIpStatus ?? "").trim() || null,
        contracts_status: (stContractsStatus ?? "").trim() || null,
        privacy_compliance: (stPrivacyCompliance ?? "").trim() || null,
        litigation_status: (stLitigation ?? "").trim() || null,
        notes: (stLegalNotes ?? "").trim() || null,

        updated_at: new Date().toISOString(),
      };

      const { error: legalErr } = await supabase
        .from("startup_legal_risk")
        .upsert(legalPayload, { onConflict: "startup_id" });

      if (legalErr) throw legalErr;

      // -----------------------------
      // 5) KEY HIRES
      // mevcut listeyi sil + yeniden insert
      // -----------------------------
      const { error: delHiresErr } = await supabase
        .from("startup_key_hires")
        .delete()
        .eq("startup_id", startupId);

      if (delHiresErr) throw delHiresErr;

      const keyHireRows = (stKeyHires ?? [])
        .map((h) => ({
          startup_id: startupId,
          role: String(h?.role ?? "").trim(),
          status: String(h?.status ?? "").trim(),
          note: String(h?.note ?? "").trim() || null,
        }))
        .filter((h) => h.role.length > 0 && h.status.length > 0);

      if (keyHireRows.length > 0) {
        const { error: insHiresErr } = await supabase
          .from("startup_key_hires")
          .insert(keyHireRows);

        if (insHiresErr) throw insHiresErr;
      }

      // -----------------------------
      // 6) local state refresh
      // -----------------------------
      setStartupRow(startupData ?? null);

      toast.success("Startup kaydedildi ✅");

      // -----------------------------
      // 7) recompute / refresh
      // -----------------------------
      try {
        await recomputePreseed(startupId);
      } catch {}

      try {
        await fetchPreseed(startupId);
      } catch {}

      try {
        await refreshDataroomHealth(startupId);
      } catch {}

      try {
        await refreshInvestmentReadiness(startupId);
      } catch {}

      try {
        await refreshMatchScoreNow(startupId);
      } catch {}

      try {
        await fetchInvestorEvents(startupId);
      } catch {}

      try {
        await fetchInboxThreads(startupId, userId);
      } catch {}
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message ?? "Startup kaydedilemedi");
    } finally {
      setSavingStartup(false);
    }
  };

  const handleChangePassword = async () => {
    try {
      const p1 = (newPass ?? "").trim();
      const p2 = (newPass2 ?? "").trim();

      if (!p1 || p1.length < 8) return toast.error("Şifre en az 8 karakter olmalı.");
      if (p1 !== p2) return toast.error("Şifreler eşleşmiyor.");

      setSavingSettings(true);
      const { error } = await supabase.auth.updateUser({ password: p1 });
      if (error) throw error;

      toast.success("Şifre güncellendi ✅");
      setNewPass("");
      setNewPass2("");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message ?? "Şifre güncellenemedi");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleOpenPitchDeck = async () => {
    try {
      if (!startupRow?.id) return toast.error("Startup bulunamadı.");

      if (startupRow?.pitch_deck_url) {
        window.open(String(startupRow.pitch_deck_url), "_blank", "noopener,noreferrer");
        return;
      }

      const pitch = (documents ?? []).find((d: any) => String(d?.doc_type ?? d?.type) === "pitch_deck");
      if (!pitch?.file_path) {
        setShowPitchDeckDialog(true);
        toast.info("Pitch Deck bulunamadı. Yükle sekmesinden ekleyebilirsin.");
        return;
      }

      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(pitch.file_path, 60 * 10);
      if (error) throw error;
      if (!data?.signedUrl) throw new Error("Signed URL üretilemedi.");

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message ?? "Pitch Deck açılamadı.");
    }
  };

  const handleDeleteDocument = async (doc: any) => {
    try {
      const docId = String(doc?.id || "");
      if (!docId) return toast.error("Doküman ID bulunamadı.");

      setDeletingId(docId);

      if (doc.file_path) {
        const { error: stErr } = await supabase.storage.from(BUCKET).remove([doc.file_path]);
        if (stErr) throw stErr;
      }

      const { error: dbErr } = await supabase.from("startup_documents").delete().eq("id", docId);
      if (dbErr) throw dbErr;

      setDbDocuments((prev) => (prev ?? []).filter((x: any) => x.id !== docId));
      toast.success("Doküman silindi.");

      if (startupRow?.id) {
        try {
          await refreshDataroomHealth(startupRow.id);
        } catch {}
        try {
          await refreshInvestmentReadiness(startupRow.id);
        } catch {}
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Silme hatası");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownloadDocument = async (doc: any) => {
    try {
      if (!doc) return toast.error("Doküman seçilmedi.");

      const filePath = doc.file_path ?? doc.filePath;
      const fileName = doc.file_name ?? doc.name ?? "document";
      if (!filePath) return toast.error("Dosya yolu (file_path) bulunamadı.");

      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(filePath, 60 * 10);
      if (error) throw error;
      if (!data?.signedUrl) throw new Error("Signed URL üretilemedi.");

      const a = document.createElement("a");
      a.href = data.signedUrl;
      a.download = fileName;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      a.remove();

      // ✅ Eğer financial indirildiyse events tarafında investor log'u InvestorDashboard'dan gelecek.
      // Entrepreneur tarafı download yapınca event üretmek istemiyoruz (bu girişimci aksiyonu).
    } catch (e: any) {
      console.error("handleDownloadDocument error:", e);
      toast.error(e?.message || "İndirme başarısız.");
    }
  };

  const openSelectedDocument = async (docArg?: any) => {
    try {
      const doc = docArg ?? selectedDocument;
      if (!doc) return toast.error("Doküman seçilmedi.");

      const filePath = doc.file_path ?? doc.filePath;
      if (!filePath) return toast.error("Dosya yolu (file_path) bulunamadı.");

      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(filePath, 60 * 10);
      if (error) throw error;
      if (!data?.signedUrl) throw new Error("Signed URL üretilemedi.");

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (e: any) {
      console.error("openSelectedDocument error:", e);
      toast.error(e?.message || "Doküman açılamadı.");
    }
  };

  const startUpload = (docType: string) => {
    if (!docType) return toast.error("Doküman tipi belirtilmedi.");
    if (uploading) return toast.message("Yükleme devam ediyor...");

    if (isTemplateDocType(docType)) {
      openTemplateForDocType(docType as "pitch_deck");
      return;
    }

    const input = fileInputRef.current;
    if (!input) return toast.error("Upload input bulunamadı.");

    setUploadDocType(docType);

    input.value = "";
    input.accept = acceptForDocType(docType) || "";

    const ruleMsg = softRuleMessage(docType);
    if (ruleMsg) toast.message(ruleMsg);

    input.click();
  };

  const goUpload = (docType: string) => {
    if (!docType) return;
    setUploadDocType(docType);

    requestAnimationFrame(() => {
      uploadSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      startUpload(docType);
    });
  };

  const onFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;

    setTimeout(() => {
      uploadFileToDataRoom(f, uploadDocType);
    }, 0);
  };

  const uploadFileToDataRoom = async (file: File, docType: string) => {
    let insertedRow: any = null;

    // ✅ Popup blocker'a yakalanmamak için: kullanıcı aksiyonu anında boş pencere aç (best effort)
    let preOpened: Window | null = null;
    try {
      preOpened = window.open("", "_blank");
    } catch {
      preOpened = null;
    }

    try {
      if (!userId) throw new Error("User yok");
      if (!startupRow?.id) throw new Error("Startup yok (DB)");

      if (!isAllowedForDocType(docType, file)) {
        toast.error(softRuleMessage(docType));
        return;
      }

      setUploading(true);

      const cleanName = file.name.replace(/[^\w.\-()+\s]/g, "_");
      const path = `${userId}/${startupRow.id}/${docType}/${Date.now()}_${cleanName}`;

      // 1) Storage upload
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, {
        upsert: false,
        contentType: file.type || "application/octet-stream",
        cacheControl: "3600",
      });
      if (upErr) throw upErr;

      // 2) DB insert
      const { data: row, error: dbErr } = await supabase
        .from("startup_documents")
        .insert({
          startup_id: startupRow.id,
          owner_id: userId,
          doc_type: docType,
          file_name: cleanName,
          file_path: path,
          mime_type: file.type || null,
          size_bytes: file.size ?? null,
        })
        .select("*")
        .single();

      if (dbErr) throw dbErr;
      if (!row?.id) throw new Error("startup_documents insert başarılı ama id yok");

      insertedRow = row;

      // 3) Queue job (RPC)
      try {
        const { error: rpcErr } = await supabase.rpc("enqueue_startup_document_job", {
          p_startup_document_id: row.id,
          p_startup_id: row.startup_id,
        });
        if (rpcErr) console.warn("enqueue_startup_document_job rpc error:", rpcErr);
      } catch (e: any) {
        console.warn("job enqueue try/catch:", e);
      }

      toast.success("Dosya yüklendi ✅");

      // 4) UI refresh: doc + relations
      try {
        const { data: freshDoc, error: freshErr } = await supabase
          .from("startup_documents")
          .select(
            `
            id,
            startup_id,
            owner_id,
            doc_type,
            file_name,
            file_path,
            mime_type,
            size_bytes,
            created_at,
            startup_document_jobs ( status, created_at ),
            startup_document_insights ( confidence, created_at )
          `
          )
          .eq("id", row.id)
          .single();

        if (!freshErr && freshDoc) {
          setDbDocuments((prev) => {
            const rest = (prev ?? []).filter((x: any) => x.id !== row.id);
            return [freshDoc, ...rest];
          });
        } else {
          setDbDocuments((prev) => [row, ...(prev ?? [])]);
        }
      } catch (e) {
        console.warn("fresh doc refetch failed:", e);
        setDbDocuments((prev) => [row, ...(prev ?? [])]);
      }

      // ✅ 5) Upload biter bitmez otomatik aç (signed url)
      try {
        const filePath = insertedRow?.file_path || path;

        const { data: signed, error: sErr } = await supabase.storage.from(BUCKET).createSignedUrl(filePath, 60 * 10);
        if (sErr) throw sErr;
        if (!signed?.signedUrl) throw new Error("Signed URL üretilemedi.");

        // pre-opened varsa onu url'e yönlendir
        if (preOpened && !preOpened.closed) {
          preOpened.location.href = signed.signedUrl;
        } else {
          const w = window.open(signed.signedUrl, "_blank", "noopener,noreferrer");
          if (!w) toast.message("Tarayıcı popup engelledi. Dokümanı listeden açabilirsin.");
        }
      } catch (e) {
        console.warn("auto-open failed:", e);
        // boş pencere kaldıysa kapat
        try {
          if (preOpened && !preOpened.closed) preOpened.close();
        } catch {}
      }

      // ✅ DataRoom + Readiness refresh
      try {
        await refreshDataroomHealth(startupRow.id);
      } catch {}
      try {
        await refreshInvestmentReadiness(startupRow.id);
      } catch {}
      try {
        await fetchPreseed(startupRow.id);
      } catch {}
      try {
        await refreshMatchScoreNow(startupRow.id);
      } catch {}
    } catch (e: any) {
      console.error(e);
      try {
        if (preOpened && !preOpened.closed) preOpened.close();
      } catch {}
      toast.error(e?.message ?? "Yükleme başarısız");
    } finally {
      setUploading(false);
    }

    // ✅ sona aldığın recompute aynen kalsın ama startupRow yoksa patlamasın
    try {
      if (startupRow?.id) await recomputePreseed(startupRow.id);
    } catch {}
  };

  // ✅ Pro talep
  const handleSubmitProRequest = async () => {
    try {
      if (!userId) return toast.error("User bulunamadı");
      if (isProPending) return toast.info("Pro talebin zaten incelemede.");

      const { error } = await supabase.from("pro_requests").insert({ user_id: userId, status: "pending" });
      if (error) throw error;

      setProRequestStatus("pending");
      toast.success("Pro talebin alındı. İncelemeye gönderildi ✅");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message ?? "Pro talebi gönderilemedi");
    }
  };

  const handleUpgradeToPro = () => {
    if (isProPending) return toast.info("Pro talebin incelemede. Sonuçlanmadan yükseltme yapılamaz.");
    setShowProModal(false);
    navigate("/billing/checkout?plan=pro_beta");
  };

  // ✅ Admin submit (review queue + visibility)
  const handleAdminSubmit = async () => {
    try {
      if (!startupRow?.id) {
        toast.error("Startup bulunamadı.");
        return;
      }

      // ✅ Tek gate: demo video hariç zorunlu 4 doküman
      if (!readinessRpc?.sendable) {
        toast.error(
          submitUi.reason || "Startup henüz admin incelemesine gönderilecek hazır seviyede değil."
        );
        return;
      }

      // UI state kontrolü
      if (submitUi.disabled) {
        if (submitUi.reason) toast.info(submitUi.reason);
        return;
      }

      // 1) startup_review_queue: upsert pending
      const { data: qRow, error: qErr } = await supabase
        .from("startup_review_queue")
        .upsert({ startup_id: startupRow.id, status: "pending", notes: null }, { onConflict: "startup_id" })
        .select("*")
        .maybeSingle();
      if (qErr) throw qErr;

      // 2) startups.visibility_status => review_pending
      const { data: stUpd, error: stErr } = await supabase
        .from("startups")
        .update({ visibility_status: "review_pending", visibility_reason: null })
        .eq("id", startupRow.id)
        .select("*")
        .single();
      if (stErr) throw stErr;

      setReviewRow((qRow as any) ?? { startup_id: startupRow.id, status: "pending" });
      setStartupRow(stUpd ?? startupRow);

      toast.success("Admin incelemesine gönderildi ✅");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message ?? "Admin’e gönderilemedi");
    }
  };

  type CompatTopItem = {
    investor_id: string;
    match_score: number;
    detail: any; // xai jsonb
  };

  type CompatSummary = {
    top: CompatTopItem[];
    threshold: number;
    total_good: number;
    best: number;
  };

  const [compatLoading, setCompatLoading] = useState(false);
  const [compatSummary, setCompatSummary] = useState<CompatSummary>({
    top: [],
    threshold: 0,
    total_good: 0,
    best: 0,
  });

  const shortInvestorCode = (id?: string) => {
    if (!id) return "INV-????";
    return `INV-${String(id).replace(/-/g, "").slice(0, 4).toUpperCase()}`;
  };

  const labelByBest = (best: number) => {
    if (best >= 70) return "Yüksek uyum. Detayları Pro’da aç.";
    if (best >= 55) return "Orta uyum. Data Room + metriklerle yükselt.";
    if (best >= 45) return "Düşük uyum. Önce sinyalleri güçlendir.";
    return "Sinyal az. Doküman ve temel metrikleri tamamla.";
  };

  const badgeByBest = (best: number) => {
    if (best >= 70) return "Yüksek Uyum";
    if (best >= 55) return "Orta Uyum";
    if (best >= 45) return "Zayıf Uyum";
    return "Sinyal Az";
  };

  const typeFromProfile = (detail: any) => {
    const m = String(detail?.debug?.investor_profile?.mandate_type ?? detail?.debug?.investor_profile?.aum_band ?? "")
      .trim()
      .toLowerCase();
    if (!m) return "Investor";
    if (m.includes("angel")) return "Angel";
    if (m.includes("seed")) return "Seed VC";
    if (m.includes("pre")) return "Pre-Seed Fund";
    if (m.includes("vc") || m.includes("fund")) return "Fund";
    return "Investor";
  };

  const reasonLabel = (k: string) => {
    switch (k) {
      case "sector":
        return "Sektör uyumu";
      case "stage":
        return "Aşama uyumu";
      case "geo":
        return "Coğrafya uyumu";
      case "ticket":
        return "Ticket uyumu";
      case "thesis":
        return "Thesis uyumu";
      case "investor_profile":
        return "Profil kalitesi";
      default:
        return k;
    }
  };

  const pickTopReasons = (detail: any, max = 3) => {
    const comps = detail?.components ?? detail?.detail?.components ?? {};
    const entries = Object.entries(comps)
      .map(([k, v]) => ({ key: String(k), val: Number(v ?? 0) }))
      .filter((x) => Number.isFinite(x.val));

    // en yüksek 3 bileşen (eşitlikte deterministik)
    entries.sort((a, b) => (b.val - a.val) || a.key.localeCompare(b.key));

    // Çok düşük bileşenleri gerekçe olarak göstermeyelim (UI daha doğru hisseder)
    const picked = entries.filter((x) => x.val >= 60).slice(0, max);

    // hiç yoksa fallback: en yüksek 2 taneyi göster (60 altı olsa bile)
    const final = picked.length ? picked : entries.slice(0, Math.min(2, max));

    return final.map((x) => reasonLabel(x.key));
  };

  const startupId = startupRow?.id ?? null;

  const fetchInvestorCompat = async () => {
  if (!startupId) return;

  setCompatLoading(true);
  try {
    const { data, error } = await supabase.rpc("svx_get_investor_compat_summary", {
      p_startup_id: startupId,
      p_limit: 3,
      p_threshold: 0, // ✅ dinamik
    });

    if (error) throw error;

    const raw = (data ?? {}) as any;

    const top: CompatTopItem[] = Array.isArray(raw?.top) ? raw.top : [];
    const threshold = Number(raw?.threshold ?? 0);
    const total_good = Number(raw?.total_good ?? 0);
    const best = Number(raw?.best ?? (top?.[0]?.match_score ?? 0));

    setCompatSummary({
      top,
      threshold: Number.isFinite(threshold) ? threshold : 0,
      total_good: Number.isFinite(total_good) ? total_good : 0,
      best: Number.isFinite(best) ? best : 0,
    });
  } catch (e: any) {
    console.error("svx_get_investor_compat_summary error:", e);
    setCompatSummary({ top: [], threshold: 0, total_good: 0, best: 0 });
    toast.error("Yatırımcı uyumu hesaplanamadı.");
  } finally {
    setCompatLoading(false);
  }
};

  // ✅ StartupId hazır olduğunda çağır
  useEffect(() => {
    if (!startupId) return; // senin kodunda startupId hangi state ise onu kullan
    fetchInvestorCompat(startupId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startupId]);


 // =======================
  // Render
  // =======================
  return (
    <div className="min-h-screen bg-[#0f172a]">
      <div className="fixed inset-0 bg-[linear-gradient(to_right,rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:4rem_4rem]" />

      <header className="bg-[#1e293b] border-b border-gray-700/50 sticky top-0 z-50 backdrop-blur-sm bg-opacity-95">
        <div className="px-6 py-4 flex items-center justify-between relative">
          <div className="flex items-center gap-4">
            <Link to="/">
              <span className="text-2xl bg-gradient-to-r from-blue-400 to-orange-400 bg-clip-text text-transparent">
                ScaleVestX
              </span>
            </Link>
            <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">Girişimci</Badge>
          </div>

          <div className="flex items-center gap-3">
            {!isPro && isProPending && (
              <Badge className="bg-yellow-500/15 text-yellow-300 border-yellow-500/30 px-4 py-2">
                <Clock className="h-4 w-4 mr-2" />
                Talep İncelemede
              </Badge>
            )}

            {!isPro && !isProPending && (
              <Button
                onClick={() => setShowProModal(true)}
                className="bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 text-white border-0 shadow-lg shadow-blue-500/20"
                disabled={checkingProReq}
                title={checkingProReq ? "Kontrol ediliyor..." : ""}
              >
                <Crown className="h-4 w-4 mr-2" />
                Pro'ya Geç
              </Button>
            )}

            {isPro && (
              <Badge className="bg-gradient-to-r from-blue-500 to-orange-500 text-white px-4 py-2">
                <Crown className="h-4 w-4 mr-2" />
                Pro Üye
              </Badge>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="text-gray-400 hover:text-blue-400 relative"
              onClick={() => {
                setShowNotif((v) => !v);
                setShowSettingsMenu(false);
              }}
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-1 right-1 h-2 w-2 bg-orange-500 rounded-full" />
            </Button>

            {showNotif && (
              <div className="absolute right-24 top-14 z-[999] w-[340px] rounded-xl border border-gray-700/60 bg-[#0f172a]/95 backdrop-blur p-3 shadow-2xl">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-white font-semibold">Bildirimler</div>
                  <button
                    className="text-xs text-gray-400 hover:text-white"
                    onClick={() => setShowNotif(false)}
                    type="button"
                  >
                    Kapat
                  </button>
                </div>

                <div className="space-y-2">
                  {[
                    { t: "Pitch Deck görüntülendi", d: "INV-A472 • 2 saat önce" },
                    { t: "Toplantı isteği geldi", d: "INV-B8K3 • 5 saat önce" },
                    { t: "Financial Model indirildi", d: "INV-C1M9 • 1 gün önce" },
                  ].map((n, i) => (
                    <div key={i} className="rounded-lg border border-gray-700/50 bg-white/5 p-3">
                      <div className="text-sm text-white">{n.t}</div>
                      <div className="text-xs text-gray-400 mt-1">{n.d}</div>
                    </div>
                  ))}
                </div>

                <Button
                  className="w-full mt-3 bg-[#1e293b] hover:bg-[#24324a] text-white border border-gray-700"
                  onClick={() => toast.info("Tüm bildirimler yakında")}
                  type="button"
                >
                  Tümünü Gör
                </Button>
              </div>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="text-gray-400 hover:text-blue-400"
              onClick={() => {
                setShowSettingsMenu((v) => !v);
                setShowNotif(false);
              }}
            >
              <Settings className="h-5 w-5" />
            </Button>

            {showSettingsMenu && (
              <div className="absolute right-12 top-14 z-[999] w-[240px] rounded-xl border border-gray-700/60 bg-[#0f172a]/95 backdrop-blur p-2 shadow-2xl">
                {[
                  {
                    label: "Profil",
                    onClick: () => {
                      setProfileTab("profile");
                      setShowProfileEditDialog(true);
                    },
                  },
                  {
                    label: "Startup",
                    onClick: () => {
                      setProfileTab("startup");
                      setShowProfileEditDialog(true);
                    },
                  },
                  {
                    label: "Hesap & Güvenlik",
                    onClick: () => {
                      setProfileTab("security");
                      setShowProfileEditDialog(true);
                    },
                  },
                  {
                    label: "Çıkış",
                    onClick: async () => {
                      await supabase.auth.signOut();
                      navigate("/", { replace: true });
                    },
                  },
                ].map((it) => (
                  <button
                    key={it.label}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm text-gray-200 hover:bg-white/5"
                    onClick={() => {
                      it.onClick();
                      setShowSettingsMenu(false);
                    }}
                    type="button"
                  >
                    {it.label}
                  </button>
                ))}
              </div>
            )}

            <Button
              variant="ghost"
              className="text-gray-400 hover:text-blue-400"
              onClick={async () => {
                await supabase.auth.signOut();
                navigate("/login");
              }}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Çıkış
            </Button>
          </div>
        </div>
      </header>

      {/* Pro Modal */}
      <Dialog open={showProModal} onOpenChange={setShowProModal}>
        <DialogContent className="sm:max-w-2xl bg-[#1e293b] border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-3xl bg-gradient-to-r from-blue-400 to-orange-400 bg-clip-text text-transparent">
              Pro Girişimci Paketi
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              MatchScore™ kilidi açılır ve tüm premium özellikler aktif hale gelir
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              {[
                "MatchScore™ Analizi",
                "Sınırsız Yatırımcı Eşleşmesi",
                "AI Destekli Öneriler",
                "Detaylı Metrik Raporları",
                "Öncelikli Görünürlük",
                "Video Pitch Desteği",
                "Mentor Network",
                "7/24 Destek",
              ].map((feature) => (
                <div key={feature} className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-orange-500" />
                  <span className="text-gray-300">{feature}</span>
                </div>
              ))}
            </div>

            <Card className="bg-gradient-to-br from-blue-950/30 to-orange-950/30 border border-orange-500/30">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-3xl text-white mb-1">₺2,500</div>
                    <div className="text-gray-400">/aylık</div>
                  </div>
                  <Badge className="bg-orange-500 text-white">İlk Ay %50 İndirim</Badge>
                </div>

                <Button
                  onClick={handleUpgradeToPro}
                  className="w-full bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 text-white disabled:opacity-60"
                  size="lg"
                  disabled={isProPending}
                  title={isProPending ? "Pro talebi incelemede" : ""}
                >
                  {isProPending ? (
                    <>
                      <Clock className="h-5 w-5 mr-2" />
                      Talep İncelemede
                    </>
                  ) : (
                    <>
                      <Crown className="h-5 w-5 mr-2" />
                      Şimdi Yükselt
                    </>
                  )}
                </Button>

                {isProPending && (
                  <div className="mt-3 text-xs text-yellow-300 flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    <span>Pro talebin sonuçlanınca yükseltme ekranı açılacak.</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>

      {/* Template-Only Data Room Modal */}
      {startupRow?.id && userId && activeTemplate && (
        <TemplateFormContainer
          open={showTemplateModal}
          onOpenChange={closeTemplateModal}
          startupId={startupRow.id}
          ownerId={userId}
          template={activeTemplate}
          onSaved={async () => {
            try {
              await loadDocuments(startupRow.id);
            } catch {}

            try {
              await refreshDataroomHealth(startupRow.id);
            } catch {}

            try {
              await refreshInvestmentReadiness(startupRow.id);
            } catch {}
          }}
          onSubmitted={async () => {
            try {
              await loadDocuments(startupRow.id);
            } catch {}

            try {
              await refreshDataroomHealth(startupRow.id);
            } catch {}

            try {
              await refreshInvestmentReadiness(startupRow.id);
            } catch {}
          }}
        />
      )}

      {/* Profil & Ayarlar */}
      <Dialog open={showProfileEditDialog} onOpenChange={setShowProfileEditDialog}>
        <DialogContent forceMount className="bg-[#0f172a] border border-gray-700/60 p-0 w-[min(1460px,calc(100vw-24px))] sm:max-w-none max-h-[87vh] overflow-hidden [&>button]:hidden">
          {(() => {
            const fieldClass =
              "!bg-[#0b1220] !text-white !placeholder:text-gray-500 border-gray-700 focus-visible:ring-0 focus-visible:ring-offset-0";

            return (
              <>
                {/* ✅ Radix a11y requirement (DialogTitle / Description) — görünmez */}
                <DialogHeader className="sr-only">
                  <DialogTitle>Profil & Ayarlar</DialogTitle>
                  <DialogDescription>Profil, güvenlik ve startup bilgilerini düzenle.</DialogDescription>
                </DialogHeader>

                {/* HEADER */}
                <div className="px-7 py-5 border-b border-gray-700/50 flex items-center justify-between">
                  <div>
                    <div className="text-lg text-white font-semibold">Profil & Ayarlar</div>
                    <div className="text-xs text-gray-400 mt-1">
                      Bilgilerini güncelle. Değişiklikler kaydedilince DB güncellenir.
                    </div>
                  </div>

                  {/* ✅ Tek X: default close butonu [&>button]:hidden ile gizlendi */}
                  <button
                    type="button"
                    onClick={() => setShowProfileEditDialog(false)}
                    className="h-9 w-9 rounded-lg hover:bg-white/5 text-gray-300 flex items-center justify-center"
                    aria-label="Kapat"
                    title="Kapat"
                  >
                    ✕
                  </button>
                </div>

                {/* BODY */}
                <div className="grid grid-cols-12 gap-0">
                  {/* LEFT SIDEBAR */}
                  <div className="col-span-12 md:col-span-4 lg:col-span-3 border-r border-gray-700/50 p-6 bg-[#0b1220]">
                    <div className="rounded-xl border border-gray-700/50 bg-white/5 p-4 mb-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-orange-500">
                          <AvatarFallback className="text-white rounded-xl">
                            {(profileRow?.full_name?.[0] ?? "Ö") +
                              (profileRow?.full_name?.split(" ")?.[1]?.[0] ?? "G")}
                          </AvatarFallback>
                        </Avatar>

                        <div className="min-w-0">
                          <div className="text-sm text-white font-medium truncate">
                            {profileRow?.full_name || editName || "—"}
                          </div>
                          <div className="text-xs text-gray-400 truncate">
                            {profileRow?.email || editEmail || "—"}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3">
                        <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                          {isPro ? "Pro Üye" : "Free Plan"}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => selectTab("profile")}
                        className={`w-full text-left rounded-xl border px-4 py-3 transition-all ${
                          profileTab === "profile"
                            ? "border-blue-500/40 bg-blue-500/10 text-white"
                            : "border-gray-700/50 bg-white/5 text-gray-200 hover:bg-white/10"
                        }`}
                      >
                        <div className="text-sm font-medium">Profil</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => selectTab("security")}
                        className={`w-full text-left rounded-xl border px-4 py-3 transition-all ${
                          profileTab === "security"
                            ? "border-blue-500/40 bg-blue-500/10 text-white"
                            : "border-gray-700/50 bg-white/5 text-gray-200 hover:bg-white/10"
                        }`}
                      >
                        <div className="text-sm font-medium">Hesap & Güvenlik</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => selectTab("startup")}
                        className={`w-full text-left rounded-xl border px-4 py-3 transition-all ${
                          profileTab === "startup"
                            ? "border-blue-500/40 bg-blue-500/10 text-white"
                            : "border-gray-700/50 bg-white/5 text-gray-200 hover:bg-white/10"
                        }`}
                      >
                        <div className="text-sm font-medium">Startup</div>
                      </button>
                    </div>

                    <div className="mt-4 rounded-xl border border-gray-700/50 bg-white/5 p-4">
                      <div className="text-xs text-gray-300 font-medium">Bilgilendirme</div>
                      <div className="text-xs text-gray-400 mt-1 leading-relaxed">
                        Startup profilindeki bilgiler yatırımcı eşleşmesi ve görünürlük için kullanılır.
                        Buradan yaptığın güncellemeler kaydedildiğinde profilin otomatik olarak güncellenir.
                      </div>
                    </div>
                  </div>

                  {/* RIGHT CONTENT */}
                  <div
                    ref={rightPaneRef}
                    className="col-span-12 md:col-span-8 lg:col-span-9 p-6 overflow-auto min-h-0 h-[calc(90vh-64px-72px)]"
                  >
                    {/* PROFILE */}
                    {profileTab === "profile" && (
                      <div className="space-y-5">
                        <div className="text-sm text-white font-semibold">Profil</div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm text-gray-400">İsim</label>
                            <Input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className={fieldClass}
                            />
                          </div>

                          <div>
                            <label className="text-sm text-gray-400">E-posta</label>
                            <Input
                              value={editEmail}
                              onChange={(e) => setEditEmail(e.target.value)}
                              className={fieldClass}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-sm text-gray-400">Pozisyon</label>
                          <Input
                            value={editRole}
                            onChange={(e) => setEditRole(e.target.value)}
                            className={fieldClass}
                          />
                        </div>
                      </div>
                    )}

                    {/* SECURITY */}
                    {profileTab === "security" && (
                      <div className="space-y-5">
                        <div className="text-sm text-white font-semibold">Hesap & Güvenlik</div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm text-gray-400">Yeni Şifre</label>
                            <Input
                              type="password"
                              value={newPass}
                              onChange={(e) => setNewPass(e.target.value)}
                              className={fieldClass}
                            />
                          </div>

                          <div>
                            <label className="text-sm text-gray-400">Yeni Şifre Tekrar</label>
                            <Input
                              type="password"
                              value={newPass2}
                              onChange={(e) => setNewPass2(e.target.value)}
                              className={fieldClass}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* STARTUP */}
                    {profileTab === "startup" && (
                      <div className="space-y-6">
                        {/* Header row + Save */}
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="text-sm text-white font-semibold">Startup</div>
                            <div className="text-xs text-gray-400 mt-1">
                              Bu bilgiler eşleşme, görünürlük ve “readiness” hesapları için kullanılır.
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {startupDirty ? (
                              <Badge className="bg-orange-500/15 text-orange-300 border-orange-500/30">
                                Değişiklik var
                              </Badge>
                            ) : (
                              <Badge className="bg-gray-700/40 text-gray-300 border-gray-700/50">Güncel</Badge>
                            )}

                            <Button
                              type="button"
                              onClick={handleSaveStartup}
                              disabled={savingStartup || !startupDirty}
                              className="bg-orange-600 hover:bg-orange-700 text-white disabled:opacity-60"
                              title={!startupDirty ? "Değişiklik yok" : ""}
                            >
                              {savingStartup ? (
                                <>
                                  <Clock className="h-4 w-4 mr-2" />
                                  Kaydediliyor…
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="h-4 w-4 mr-2" />
                                  Kaydet
                                </>
                              )}
                            </Button>
                          </div>
                        </div>

                        {/* BASIC */}
                        <div className="rounded-2xl border border-gray-700/50 bg-white/5 p-5">
                          <div className="flex items-center gap-2 mb-4">
                            <Rocket className="h-4 w-4 text-blue-400" />
                            <div className="text-sm text-white font-medium">Temel Bilgiler</div>
                          </div>

                          <div className="space-y-4">
                            <div>
                              <label className="text-sm text-gray-400">Startup Adı</label>
                              <Input value={stName} onChange={(e) => setStName(e.target.value)} className={fieldClass} />
                            </div>

                            <div>
                              <label className="text-sm text-gray-400">One-liner</label>
                              <Textarea
                                value={stOneLiner}
                                onChange={(e) => setStOneLiner(e.target.value)}
                                className={fieldClass + " min-h-[110px]"}
                                placeholder="1 cümlede: Ne yapıyorsun, kime, hangi farkla?"
                              />
                              <div className="text-[11px] text-gray-500 mt-1">
                                Örn: “SME’ler için AI destekli tahsilat otomasyonu — 10x daha hızlı nakit akışı.”
                              </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-4">
                              <div>
                                <label className="text-sm text-gray-400">Sektör</label>
                                <div className="flex gap-2">
                                  <select
                                    value={stSectorMode === "other" ? "__other__" : stSector || ""}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      if (v === "__other__") {
                                        setStSectorMode("other");
                                        setStSector("");
                                      } else {
                                        setStSectorMode("preset");
                                        setStSector(v);
                                        setStSectorOther("");
                                      }
                                    }}
                                    className={fieldClass + " w-full rounded-md h-10 px-3 text-sm !bg-[#0b1220]"}
                                  >
                                    <option value="">Seçiniz</option>
                                    {TOP_SECTORS.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                    <option value="__other__">Diğer…</option>
                                  </select>
                                </div>

                                {stSectorMode === "other" && (
                                  <div className="mt-2">
                                    <Input
                                      value={stSectorOther}
                                      onChange={(e) => setStSectorOther(e.target.value)}
                                      className={fieldClass}
                                      placeholder="Sektörü yaz (ör: TextileTech, Logistics, Biotech...)"
                                    />
                                  </div>
                                )}
                              </div>

                              <div>
                                <label className="text-sm text-gray-400">Aşama</label>
                                <select
                                  value={stStage || ""}
                                  onChange={(e) => setStStage(e.target.value)}
                                  className={fieldClass + " w-full rounded-md h-10 px-3 text-sm !bg-[#0b1220]"}
                                >
                                  <option value="">Seçiniz</option>
                                  {STAGES.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-4">
                              <div>
                                <label className="text-sm text-gray-400">Konum</label>
                                <div className="relative">
                                  <Input
                                    value={locQuery}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      setLocQuery(v);
                                      setLocOpen(true);
                                      setLocPicked(false);
                                      setStLocation("");
                                    }}
                                    onFocus={() => setLocOpen(true)}
                                    onBlur={() => setTimeout(() => setLocOpen(false), 160)}
                                    className={fieldClass}
                                    placeholder="Şehir/ilçe ara... (örn: Kayseri)"
                                  />

                                  <div className="mt-1 flex items-center justify-between text-[11px]">
                                    <div className="text-gray-500">{locLoading ? "Aranıyor…" : "Türkiye içinde ara (min 3 harf)."}</div>
                                    {!locPicked ? (
                                      <span className="text-orange-300">Liste’den seç</span>
                                    ) : (
                                      <span className="text-green-300">Seçildi ✅</span>
                                    )}
                                  </div>

                                  {locOpen && (
                                    <div className="absolute z-[9999] mt-2 w-full rounded-2xl border border-gray-700/60 bg-[#0b1220] shadow-2xl overflow-hidden">
                                      {locError && (
                                        <div className="px-4 py-3 text-xs text-red-300 border-b border-gray-700/50">{locError}</div>
                                      )}

                                      {!locLoading && locQuery.trim().length >= 3 && locOptions.length === 0 && !locError && (
                                        <div className="px-4 py-4 text-xs text-gray-400">
                                          Sonuç bulunamadı. Daha net yaz (örn: “Kayseri”, “Kadıköy”, “Çankaya”).
                                        </div>
                                      )}

                                      {locOptions.map((opt, idx) => {
                                        const q = locQuery.trim();
                                        const re = q ? new RegExp(`(${escapeRegExp(q)})`, "i") : null;
                                        const parts = re ? String(opt.label).split(re) : [opt.label];

                                        return (
                                          <button
                                            key={(opt.value || opt.label) + idx}
                                            type="button"
                                            className="w-full text-left px-4 py-3 hover:bg-white/5 transition"
                                            onMouseDown={(e) => e.preventDefault()}
                                            onClick={() => {
                                              setLocQuery(opt.label);
                                              setStLocation(opt.value);
                                              setLocPicked(true);
                                              setLocOpen(false);
                                            }}
                                          >
                                            <div className="flex items-start gap-3">
                                              <div className="mt-0.5 h-8 w-8 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                                                <span className="text-blue-300 text-xs">TR</span>
                                              </div>

                                              <div className="min-w-0">
                                                <div className="text-sm text-white truncate">
                                                  {parts.map((p, i) => (
                                                    <span key={i} className={re && i % 2 === 1 ? "text-orange-300" : ""}>
                                                      {p}
                                                    </span>
                                                  ))}
                                                </div>
                                                {opt.secondary ? (
                                                  <div className="text-xs text-gray-400 truncate mt-0.5">{opt.secondary}</div>
                                                ) : (
                                                  <div className="text-xs text-gray-500 truncate mt-0.5">{opt.value}</div>
                                                )}
                                              </div>
                                            </div>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div>
                                <label className="text-sm text-gray-400">Website</label>
                                <Input value={stWebsite} onChange={(e) => setStWebsite(e.target.value)} className={fieldClass} placeholder="https://" />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/*
                        {/ Team  
                        <div className="rounded-2xl border border-gray-700/50 bg-white/5 p-5">
                          <div className="flex items-center gap-2 mb-4">
                            <Users className="h-4 w-4 text-orange-400" />
                            <div className="text-sm text-white font-medium">Takım</div>
                            <Badge className="ml-auto bg-blue-500/15 text-blue-300 border-blue-500/30">MVP sinyali</Badge>
                          </div>

                          <div className="grid md:grid-cols-2 gap-4 mb-5">
                            <div>
                              <label className="text-sm text-gray-400">Takım Büyüklüğü</label>
                              <Input
                                value={stTeamSize}
                                onChange={(e) => setStTeamSize(e.target.value)}
                                className={fieldClass}
                                placeholder="Örn: 3"
                                inputMode="numeric"
                              />
                              <div className="text-[11px] text-gray-500 mt-1">Founder + core team toplam kişi sayısı.</div>
                            </div>

                            <div className="rounded-xl border border-gray-700/50 bg-[#0b1220] p-4">
                              <div className="text-xs text-gray-300 font-medium mb-1">Beklenen kalite</div>
                              <div className="text-xs text-gray-500 leading-relaxed">
                                Her kişi için: <span className="text-gray-300">Rol</span> +{" "}
                                <span className="text-gray-300">Sorumluluk</span> + (varsa) LinkedIn. Bu, yatırımcıya “kim neyi yürütüyor?”
                                netliği verir.
                              </div>
                            </div>
                          </div>

                          {/* Founders *
                          <div className="rounded-xl border border-gray-700/50 bg-[#0b1220] p-4">
                            <div className="flex items-center justify-between gap-3 mb-3">
                              <div>
                                <div className="text-sm text-white font-medium">Founder(lar)</div>
                                <div className="text-xs text-gray-500 mt-0.5">İsim, rol, LinkedIn, “neye sahip?” (kısa sorumluluk).</div>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                className="text-gray-200 hover:bg-white/5"
                                onClick={() => setStFounders((prev) => [...prev, { name: "", role: "", linkedin: "", background: "" }])}
                              >
                                + Ekle
                              </Button>
                            </div>

                            <div className="space-y-3">
                              {stFounders.map((f, idx) => (
                                <div key={idx} className="rounded-xl border border-gray-700/50 bg-white/5 p-4">
                                  <div className="flex items-center justify-between gap-3 mb-3">
                                    <div className="text-xs text-gray-300 font-medium">Founder #{idx + 1}</div>
                                    {stFounders.length > 1 && (
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        className="text-red-300 hover:bg-red-500/10"
                                        onClick={() => setStFounders((prev) => prev.filter((_, i) => i !== idx))}
                                      >
                                        Sil
                                      </Button>
                                    )}
                                  </div>

                                  <div className="grid md:grid-cols-2 gap-3">
                                    <div>
                                      <label className="text-xs text-gray-400">İsim</label>
                                      <Input
                                        value={f.name}
                                        onChange={(e) => {
                                          const v = e.target.value;
                                          setStFounders((prev) => prev.map((x, i) => (i === idx ? { ...x, name: v } : x)));
                                        }}
                                        className={fieldClass}
                                        placeholder="Örn: Ömer Gültekin"
                                      />
                                    </div>

                                    <div>
                                      <label className="text-xs text-gray-400">Rol</label>
                                      <Input
                                        value={f.role}
                                        onChange={(e) => {
                                          const v = e.target.value;
                                          setStFounders((prev) => prev.map((x, i) => (i === idx ? { ...x, role: v } : x)));
                                        }}
                                        className={fieldClass}
                                        placeholder="Örn: CEO (Strategy + Sales) / CTO (Architecture + AI)"
                                      />
                                    </div>

                                    <div className="md:col-span-2">
                                      <label className="text-xs text-gray-400">LinkedIn (opsiyonel)</label>
                                      <Input
                                        value={f.linkedin}
                                        onChange={(e) => {
                                          const v = e.target.value;
                                          setStFounders((prev) => prev.map((x, i) => (i === idx ? { ...x, linkedin: v } : x)));
                                        }}
                                        className={fieldClass}
                                        placeholder="https://linkedin.com/in/..."
                                      />
                                    </div>

                                    <div className="md:col-span-2">
                                      <label className="text-xs text-gray-400">Sorumluluk / Geçmiş Deneyim (kısa)</label>
                                      <Textarea
                                        value={f.background}
                                        onChange={(e) => {
                                          const v = e.target.value;
                                          setStFounders((prev) => prev.map((x, i) => (i === idx ? { ...x, background: v } : x)));
                                        }}
                                        className={fieldClass + " min-h-[90px]"}
                                        placeholder="Örn: Product + GTM owner. Ex-... 5y. 1 exit. Bu işi 0→1 taşıyan kişi."
                                      />
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Key hires 
                          <div className="mt-4 rounded-xl border border-gray-700/50 bg-[#0b1220] p-4">
                            <div className="flex items-center justify-between gap-3 mb-3">
                              <div>
                                <div className="text-sm text-white font-medium">Kritik Pozisyonlar</div>
                                <div className="text-xs text-gray-500 mt-0.5">Hiring planı: ihtiyaç duyulan roller + zaman planı.</div>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                className="text-gray-200 hover:bg-white/5"
                                onClick={() => setStKeyHires((prev) => [...prev, { role: "", status: "planned", note: "" }])}
                              >
                                + Ekle
                              </Button>
                            </div>

                            <div className="space-y-3">
                              {stKeyHires.map((h, idx) => (
                                <div key={idx} className="rounded-xl border border-gray-700/50 bg-white/5 p-4">
                                  <div className="grid md:grid-cols-3 gap-3">
                                    <div className="md:col-span-1">
                                      <label className="text-xs text-gray-400">Rol</label>
                                      <Input
                                        value={h.role}
                                        onChange={(e) => {
                                          const v = e.target.value;
                                          setStKeyHires((prev) => prev.map((x, i) => (i === idx ? { ...x, role: v } : x)));
                                        }}
                                        className={fieldClass}
                                        placeholder="Örn: Growth Lead"
                                      />
                                    </div>

                                    <div>
                                      <label className="text-xs text-gray-400">Durum</label>
                                      <select
                                        value={h.status}
                                        onChange={(e) => {
                                          const v = e.target.value as any;
                                          setStKeyHires((prev) => prev.map((x, i) => (i === idx ? { ...x, status: v } : x)));
                                        }}
                                        className={fieldClass + " w-full rounded-md h-10 px-3 text-sm !bg-[#0b1220]"}
                                      >
                                        <option value="planned">Plan</option>
                                        <option value="hiring">Hiring</option>
                                        <option value="hired">Hired</option>
                                      </select>
                                    </div>

                                    <div className="md:col-span-1">
                                      <label className="text-xs text-gray-400">Not</label>
                                      <Input
                                        value={h.note}
                                        onChange={(e) => {
                                          const v = e.target.value;
                                          setStKeyHires((prev) => prev.map((x, i) => (i === idx ? { ...x, note: v } : x)));
                                        }}
                                        className={fieldClass}
                                        placeholder="Örn: 0-3 ay / budget hazır"
                                      />
                                    </div>
                                  </div>

                                  {stKeyHires.length > 1 && (
                                    <div className="mt-3 flex justify-end">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        className="text-red-300 hover:bg-red-500/10"
                                        onClick={() => setStKeyHires((prev) => prev.filter((_, i) => i !== idx))}
                                      >
                                        Sil
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* TRACTION 
                        <div className="rounded-2xl border border-gray-700/50 bg-white/5 p-5">
                          <div className="flex items-center gap-2 mb-4">
                            <TrendingUp className="h-4 w-4 text-green-400" />
                            <div className="text-sm text-white font-medium">Traction</div>
                            <Badge className="ml-auto bg-blue-500/15 text-blue-300 border-blue-500/30">MVP sinyali</Badge>
                          </div>

                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <label className="text-sm text-gray-400">Toplam Kullanıcı</label>
                              <Input value={stUsers} onChange={(e) => setStUsers(e.target.value)} className={fieldClass} placeholder="Örn: 1200" inputMode="numeric" />
                            </div>

                            <div>
                              <label className="text-sm text-gray-400">Aktif Kullanıcı (MAU/WAU/DAU)</label>
                              <Input value={stActiveUsers} onChange={(e) => setStActiveUsers(e.target.value)} className={fieldClass} placeholder="Örn: MAU 430" />
                            </div>

                            <div>
                              <label className="text-sm text-gray-400">MRR</label>
                              <Input value={stMRR} onChange={(e) => setStMRR(e.target.value)} className={fieldClass} placeholder="Örn: 2500" inputMode="decimal" />
                              <div className="text-[11px] text-gray-500 mt-1">Para birimini Finans bölümünde seç (USD/TRY/EUR/GBP).</div>
                            </div>

                            <div>
                              <label className="text-sm text-gray-400">Aylık Büyüme (MoM %)</label>
                              <Input value={stMoMGrowth} onChange={(e) => setStMoMGrowth(e.target.value)} className={fieldClass} placeholder="Örn: 12" inputMode="decimal" />
                            </div>

                            <div>
                              <label className="text-sm text-gray-400">Retention (30g %)</label>
                              <Input value={stRetention} onChange={(e) => setStRetention(e.target.value)} className={fieldClass} placeholder="Örn: 28" inputMode="decimal" />
                            </div>

                            <div>
                              <label className="text-sm text-gray-400">Pilot / PoC</label>
                              <Input value={stPilots} onChange={(e) => setStPilots(e.target.value)} className={fieldClass} placeholder="Örn: 3" inputMode="numeric" />
                            </div>

                            <div>
                              <label className="text-sm text-gray-400">Ücretli Müşteri</label>
                              <Input value={stPaidCustomers} onChange={(e) => setStPaidCustomers(e.target.value)} className={fieldClass} placeholder="Örn: 2" inputMode="numeric" />
                            </div>

                            <div className="rounded-xl border border-gray-700/50 bg-[#0b1220] p-4">
                              <div className="text-xs text-gray-300 font-medium mb-1">Neden önemli?</div>
                              <div className="text-xs text-gray-500 leading-relaxed">
                                Traction sayıları yatırımcı ilgisini doğrudan etkiler. MatchScore’ta “Traction / Market Pull” kilitlerini açar.
                              </div>
                            </div>

                            <div className="md:col-span-2">
                              <label className="text-sm text-gray-400">Traction Notu</label>
                              <Textarea
                                value={stTractionNote}
                                onChange={(e) => setStTractionNote(e.target.value)}
                                className={fieldClass + " min-h-[110px]"}
                                placeholder="Örn: 3 pilot (2 ücretli), aylık %12 büyüme, 1.200 user, MAU 430, retention %28…"
                              />
                            </div>
                          </div>
                        </div>

                        

                        {/* LEGAL & RISK 
                        <div className="rounded-2xl border border-gray-700/50 bg-white/5 p-5">
                          <div className="flex items-center gap-2 mb-4">
                            <Shield className="h-4 w-4 text-orange-400" />
                            <div className="text-sm text-white font-medium">Legal & Risk</div>
                            <Badge className="ml-auto bg-blue-500/15 text-blue-300 border-blue-500/30">MVP sinyali</Badge>
                          </div>

                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <label className="text-sm text-gray-400">Şirket Kurulumu</label>
                              <select
                                value={stIncorporationStatus}
                                onChange={(e) => setStIncorporationStatus(e.target.value as any)}
                                className={fieldClass + " w-full rounded-md h-10 px-3 text-sm !bg-[#0b1220]"}
                              >
                                <option value="">Seçiniz</option>
                                <option value="not_incorporated">Kurulmadı</option>
                                <option value="incorporated_tr">Türkiye’de kuruldu</option>
                                <option value="incorporated_global">Yurtdışı/Global (Delaware/Estonia vb.)</option>
                              </select>
                            </div>

                            <div>
                              <label className="text-sm text-gray-400">Cap Table Hazır mı?</label>
                              <select
                                value={stCapTableReady}
                                onChange={(e) => setStCapTableReady(e.target.value as any)}
                                className={fieldClass + " w-full rounded-md h-10 px-3 text-sm !bg-[#0b1220]"}
                              >
                                <option value="unknown">Bilinmiyor</option>
                                <option value="yes">Evet</option>
                                <option value="no">Hayır</option>
                              </select>
                              <div className="text-[11px] text-gray-500 mt-1">Hissedar yapısı / option pool bilgisi.</div>
                            </div>

                            <div>
                              <label className="text-sm text-gray-400">IP Durumu</label>
                              <select
                                value={stIpStatus}
                                onChange={(e) => setStIpStatus(e.target.value as any)}
                                className={fieldClass + " w-full rounded-md h-10 px-3 text-sm !bg-[#0b1220]"}
                              >
                                <option value="unknown">Bilinmiyor</option>
                                <option value="owned">IP şirket üzerinde</option>
                                <option value="mixed">Karma</option>
                                <option value="personal">Kişisel/ekip üstünde</option>
                              </select>
                              <div className="text-[11px] text-gray-500 mt-1">Kod, marka, patent, domain vb. kime ait?</div>
                            </div>

                            <div>
                              <label className="text-sm text-gray-400">Sözleşmeler</label>
                              <select
                                value={stContractsStatus}
                                onChange={(e) => setStContractsStatus(e.target.value as any)}
                                className={fieldClass + " w-full rounded-md h-10 px-3 text-sm !bg-[#0b1220]"}
                              >
                                <option value="unknown">Bilinmiyor</option>
                                <option value="basic">Temel (NDA / hizmet / pilot)</option>
                                <option value="advanced">İleri (MSA / DPA / SLA)</option>
                                <option value="none">Yok</option>
                              </select>
                            </div>

                            <div>
                              <label className="text-sm text-gray-400">KVKK / GDPR Hazırlığı</label>
                              <select
                                value={stPrivacyCompliance}
                                onChange={(e) => setStPrivacyCompliance(e.target.value as any)}
                                className={fieldClass + " w-full rounded-md h-10 px-3 text-sm !bg-[#0b1220]"}
                              >
                                <option value="unknown">Bilinmiyor</option>
                                <option value="not_needed">Gerekmiyor</option>
                                <option value="in_progress">Hazırlanıyor</option>
                                <option value="ready">Hazır</option>
                              </select>
                            </div>

                            <div>
                              <label className="text-sm text-gray-400">Açık Risk / Dava / Uyuşmazlık</label>
                              <select
                                value={stLitigation}
                                onChange={(e) => setStLitigation(e.target.value as any)}
                                className={fieldClass + " w-full rounded-md h-10 px-3 text-sm !bg-[#0b1220]"}
                              >
                                <option value="unknown">Bilinmiyor</option>
                                <option value="none">Yok</option>
                                <option value="potential">Potansiyel</option>
                                <option value="active">Aktif</option>
                              </select>
                            </div>

                            <div className="md:col-span-2">
                              <label className="text-sm text-gray-400">Legal Notlar</label>
                              <Textarea
                                value={stLegalNotes}
                                onChange={(e) => setStLegalNotes(e.target.value)}
                                className={fieldClass + " min-h-[110px]"}
                                placeholder="Örn: Marka başvurusu yapıldı, founder IP assignment hazırlanıyor, KVKK metinleri draft..."
                              />
                            </div>

                            <div className="md:col-span-2 rounded-xl border border-gray-700/50 bg-[#0b1220] p-4">
                              <div className="text-xs text-gray-300 font-medium mb-1">Neden önemli?</div>
                              <div className="text-xs text-gray-500 leading-relaxed">
                                Legal hazırlık yatırımcı due diligence süresini kısaltır. Risk engine’de “Compliance / IP / Cap table” sinyallerini açar.
                              </div>
                            </div>
                          </div>
                        </div>*/}
                      </div>
                    )}
                  </div>
                </div>

                {/* FOOTER */}
                <div className="px-7 py-5 border-t border-gray-700/50 flex items-center justify-end gap-2 bg-[#0b1220]">
                  <Button
                    variant="ghost"
                    className="text-gray-200 hover:bg-white/5"
                    onClick={() => setShowProfileEditDialog(false)}
                    type="button"
                  >
                    Kapat
                  </Button>

                  {profileTab === "profile" && (
                    <Button onClick={handleSaveProfile} className="bg-blue-600 hover:bg-blue-700 text-white" type="button">
                      Kaydet
                    </Button>
                  )}

                  {profileTab === "startup" && (
                    <Button
                      onClick={handleSaveStartup}
                      className="bg-orange-600 hover:bg-orange-700 text-white disabled:opacity-60"
                      type="button"
                      disabled={savingStartup || !startupDirty}
                      title={!startupDirty ? "Değişiklik yok" : ""}
                    >
                      {savingStartup ? (
                        <>
                          <Clock className="h-4 w-4 mr-2" />
                          Kaydediliyor…
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Kaydet
                        </>
                      )}
                    </Button>
                  )}

                  {profileTab === "security" && (
                    <Button onClick={handleChangePassword} className="bg-green-600 hover:bg-green-700 text-white" type="button">
                      Şifre Güncelle
                    </Button>
                  )}
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Document View Dialog */}
      <Dialog open={showDocumentDialog} onOpenChange={setShowDocumentDialog}>
        <DialogContent className="sm:max-w-3xl bg-[#1e293b] border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">
              {selectedDocument?.name ?? selectedDocument?.file_name ?? "Doküman"}
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              {(selectedDocument?.type ?? selectedDocument?.doc_type ?? "other") +
                " • " +
                (selectedDocument?.size ??
                  (typeof selectedDocument?.size_bytes === "number"
                    ? `${Math.max(1, Math.round(selectedDocument.size_bytes / 1024))} KB`
                    : "—"))}
            </DialogDescription>
          </DialogHeader>

          <div className="aspect-video bg-[#0f172a] rounded-lg flex items-center justify-center border border-gray-700">
            <FileText className="h-20 w-20 text-blue-400" />
          </div>

          <div className="flex gap-2">
            <Button
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              type="button"
              disabled={!selectedDocument}
              onClick={() => {
                if (!selectedDocument) return;
                handleDownloadDocument(selectedDocument);
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              İndir
            </Button>

            <Button
              className="flex-1 bg-[#0f172a] hover:bg-[#1e293b] text-white border border-gray-700"
              type="button"
              disabled={!selectedDocument}
              onClick={() => {
                if (!selectedDocument) return;

                // openSelectedDocument bazı kodlarda state’den okuyor olabilir.
                // Bu yüzden güvenli: önce set et, sonra çağır.
                setSelectedDocument(selectedDocument);
                openSelectedDocument();
              }}
            >
              <Eye className="h-4 w-4 mr-2" />
              Aç
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Message Dialog */}
      <Dialog
        open={showMessageDialog}
        onOpenChange={(open) => {
          setShowMessageDialog(open);
          if (!open) {
            // cleanup
            setSelectedMessage(null);
            setComposeBody("");
            setComposeInvestorUserId(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg bg-[#1e293b] border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Mesaj: {selectedMessage?.investorId}</DialogTitle>
            <DialogDescription className="text-gray-400">
              {selectedMessage?.investorType}
              {selectedMessage?.companyName ? ` • ${selectedMessage.companyName}` : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="p-4 bg-[#0f172a] rounded-lg border border-gray-700">
              <p className="text-gray-300">{selectedMessage?.message}</p>
              <p className="text-xs text-gray-500 mt-2">{selectedMessage?.time}</p>
            </div>

            <Textarea
              placeholder="Cevabınızı yazın..."
              className="bg-[#0f172a] border-gray-700 text-white"
              value={composeBody}
              onChange={(e) => setComposeBody(e.target.value)}
            />
            <div className="text-xs text-gray-500 flex items-center justify-between">
              <span>{(composeBody?.trim()?.length ?? 0)}/800</span>
              {!!composeBody?.trim() && (composeBody.trim().length < 2 || composeBody.trim().length > 800) && (
                <span className="text-yellow-300">Mesaj 2-800 karakter olmalı</span>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              onClick={async () => {
                try {
                  if (!startupRow?.id) return toast.error("Startup bulunamadı.");
                  if (!userId) return toast.error("User bulunamadı.");

                  const receiverId = String(selectedMessage?.receiver_user_id || selectedMessage?.investor_user_id || "");
                  if (!receiverId) return toast.error("Yatırımcı bulunamadı.");

                  const body = (composeBody ?? "").trim();
                  if (body.length < 2) return toast.error("Mesaj çok kısa.");
                  if (body.length > 800) return toast.error("Mesaj çok uzun (max 800).");

                  setSendingMessage(true);

                  const { error } = await supabase.from("messages").insert({
                    startup_id: startupRow.id,
                    sender_id: userId,
                    receiver_id: receiverId,
                    body,
                  });
                  if (error) throw error;

                  toast.success("Mesaj gönderildi ✅");

                  // UI: dialog kapat + refresh inbox
                  setShowMessageDialog(false);
                  setComposeBody("");
                  setComposeInvestorUserId(null);
                  setSelectedMessage(null);

                  try {
                    await fetchInboxThreads(startupRow.id, userId);
                  } catch {}
                } catch (e: any) {
                  console.error(e);
                  toast.error(e?.message ?? "Mesaj gönderilemedi");
                } finally {
                  setSendingMessage(false);
                }
              }}
              disabled={sendingMessage || !(composeBody ?? "").trim() || (composeBody ?? "").trim().length > 800}
              className="bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
            >
              <Send className="h-4 w-4 mr-2" />
              {sendingMessage ? "Gönderiliyor..." : "Gönder"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Meeting Dialog */}
      <Dialog
        open={showMeetingDialog}
        onOpenChange={(open) => {
          setShowMeetingDialog(open);
          if (!open) setSelectedMeeting(null);
        }}
      >
        <DialogContent className="sm:max-w-lg bg-[#1e293b] border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">{selectedMeeting?.title}</DialogTitle>
            <DialogDescription className="text-gray-400">Yatırımcı: {selectedMeeting?.investorId}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="p-4 bg-[#0f172a] rounded-lg border border-gray-700">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-400">Tarih</p>
                  <p className="text-white">{selectedMeeting?.date}</p>
                </div>
                <div>
                  <p className="text-gray-400">Saat</p>
                  <p className="text-white">{selectedMeeting?.time}</p>
                </div>
                <div>
                  <p className="text-gray-400">Tip</p>
                  <p className="text-white">{selectedMeeting?.type}</p>
                </div>
                <div>
                  <p className="text-gray-400">Durum</p>
                  <Badge
                    className={
                      selectedMeeting?.status === "confirmed"
                        ? "bg-green-500/20 text-green-300"
                        : "bg-yellow-500/20 text-yellow-300"
                    }
                  >
                    {selectedMeeting?.status === "confirmed" ? "Onaylandı" : "Beklemede"}
                  </Badge>
                </div>
              </div>
            </div>

            {selectedMeeting?.meetingLink && (
              <Button
                onClick={() => {
                  try {
                    window.open(String(selectedMeeting.meetingLink), "_blank", "noopener,noreferrer");
                  } catch {
                    toast.error("Toplantı linki açılamadı");
                    return;
                  }
                }}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Video className="h-4 w-4 mr-2" />
                Toplantıya Katıl
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* PAGE */}
      <div className="p-6 relative space-y-6">
        {/* HERO */}
        <Card className="border border-blue-500/30 bg-gradient-to-br from-[#1e293b] to-[#1e293b]/80 backdrop-blur-sm shadow-2xl shadow-blue-500/10">
          <CardContent className="p-6">
            <div className="grid md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-8">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-orange-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
                    <Rocket className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl text-white mb-1">{startupData.name}</h1>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">{startupData.stage}</Badge>
                      <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/30">{startupData.sector}</Badge>
                    </div>
                  </div>
                </div>

                <p className="text-gray-300 mb-4">{startupData.shortDescription}</p>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-blue-400" />
                    <span className="text-sm text-gray-400">
                      Hedef: <span className="text-white">{startupData.fundingGoal}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-green-400" />
                    <span className="text-sm text-gray-400">
                      Toplanan: <span className="text-white">{startupData.raised}</span>
                    </span>
                  </div>
                  <Progress value={24} className="flex-1 max-w-xs h-2" />
                </div>
              </div>

              <div className="md:col-span-4 flex flex-col gap-3">
                <Button
                  onClick={handleDownloadInvestorPack}
                  className="w-full bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 text-white"
                  size="lg"
                  type="button"
                >
                  <FileText className="h-5 w-5 mr-2" />
                  Investor Pack (PDF)
                </Button>

                <Button
                  onClick={handleAdminSubmit}
                  disabled={submitUi.disabled}
                  className="w-full bg-[#0f172a] hover:bg-[#1e293b] text-white border border-gray-700 disabled:opacity-60 disabled:cursor-not-allowed"
                  size="lg"
                  title={submitUi.reason || ""}
                  type="button"
                >
                  <Send className="h-5 w-5 mr-2" />
                  {submitUi.label}
                </Button>

                {submitUi.disabled && submitUi.reason && (
                  <div className="text-xs text-amber-400 mt-2 text-center">
                    {submitUi.reason}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Yatırım Hazırlık Seviyesi */}
        <Card className="border border-gray-700/50 bg-gradient-to-r from-blue-950/30 to-orange-950/30 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-xl bg-gradient-to-br from-blue-500 to-orange-500 flex items-center justify-center shadow-lg shrink-0">
                <Target className="h-8 w-8 text-white" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2 flex-wrap">
                  <h3 className="text-xl text-white">Yatırım Hazırlık Seviyesi</h3>

                  <Badge
                    className={
                      investmentReadinessMeta.tone === "good"
                        ? "bg-green-500/20 text-green-300 border-green-500/30"
                        : investmentReadinessMeta.tone === "warn"
                        ? "bg-yellow-500/20 text-yellow-300 border-yellow-500/30"
                        : "bg-red-500/20 text-red-300 border-red-500/30"
                    }
                  >
                    {investmentReadinessMeta.label}
                  </Badge>

                  {readinessRpc?.sendable ? (
                    <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                      Gönderilebilir
                    </Badge>
                  ) : (
                    <Badge className="bg-white/5 text-gray-300 border-white/10">
                      Hazır Değil
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex-1 max-w-md">
                    <Progress value={investmentReadinessMeta.overall} />
                  </div>

                  <span className="text-lg text-white">
                    {investmentReadinessMeta.overall} / 100
                  </span>

                  <span className="text-xs text-gray-400">
                    Yatırım Hazırlık Skoru
                  </span>
                </div>

                <div className="mt-2 text-sm text-gray-300">
                  {investmentReadinessMeta.message}
                </div>

                {investmentReadinessMeta.readinessUpdatedAgo ? (
                  <div className="mt-2 text-xs text-gray-500">
                    {investmentReadinessMeta.readinessUpdatedAgo}
                  </div>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 3 Column */}
        <div className="grid grid-cols-12 gap-6">
          {/* LEFT */}
          <div className="col-span-12 lg:col-span-3 space-y-6">
            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm hover:shadow-xl hover:shadow-blue-500/10 transition-all">
              <CardContent className="p-6">
                <div className="text-center">
                  <Avatar className="h-20 w-20 mx-auto mb-4 rounded-xl bg-gradient-to-br from-blue-500 to-orange-500 shadow-lg shadow-blue-500/30">
                    <AvatarFallback className="text-white text-xl rounded-xl">
                      {(profileRow?.full_name?.[0] ?? "Ö") + (profileRow?.full_name?.split(" ")?.[1]?.[0] ?? "G")}
                    </AvatarFallback>
                  </Avatar>

                  <h3 className="text-lg text-white mb-1">{profileRow?.full_name || editName}</h3>
                  <p className="text-sm text-gray-400 mb-4">{profileRow?.headline || editRole}</p>

                  <div className="space-y-2 text-left mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-300">
                      <Mail className="h-4 w-4 text-blue-400" />
                      <span>{profileRow?.email || editEmail}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-300">
                      <Briefcase className="h-4 w-4 text-blue-400" />
                      <span>{startupData.name}</span>
                    </div>
                  </div>

                  <Button
                    onClick={() => setShowProfileEditDialog(true)}
                    className="w-full bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 text-white"
                  >
                    Profili Düzenle
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Kontrol Merkezi */}
            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <CardHeader className="border-b border-gray-700/50">
                <CardTitle className="flex items-center gap-2 text-white">
                  <Shield className="h-5 w-5" />
                  Kontrol Merkezi
                </CardTitle>
              </CardHeader>

              <CardContent className="p-4">
                <Tabs defaultValue="actions" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 bg-[#0f172a]">
                    <TabsTrigger
                      value="actions"
                      className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-300"
                    >
                      Action Items
                    </TabsTrigger>
                    <TabsTrigger
                      value="coverage"
                      className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-300"
                    >
                      Coverage
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="actions" className="mt-4 space-y-3">
                    {adminNote && (
                      <div className="rounded-lg border border-orange-500/20 bg-orange-500/10 p-3">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 text-orange-300 mt-0.5" />
                          <div className="min-w-0">
                            <div className="text-xs text-orange-200 font-medium">
                              Admin Notu ({adminNote.status === "rejected" ? "Reddedildi" : "Düzeltme İstendi"})
                            </div>
                            <div className="text-xs text-gray-200 mt-1 break-words">{adminNote.short}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {actionItems.length === 0 ? (
                      <div className="text-xs text-gray-400 border border-gray-700/50 rounded-lg p-3">
                        Şu an kritik aksiyon yok. Coverage iyi görünüyor.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {actionItems.map((it) => (
                          <button
                            key={it.key}
                            type="button"
                            onClick={() => {
                              if (!it.docType) return;

                              if (it.mode === "template") {
                                openTemplateForDocType(it.docType as "pitch_deck");
                                return;
                              }

                              goUpload(it.docType);
                            }}
                            className="w-full text-left rounded-lg border border-gray-700/50 hover:border-blue-500/40 bg-[#0f172a]/40 hover:bg-[#0f172a]/60 transition-all p-3"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <ChevronRight className="h-4 w-4 text-blue-400" />

                                <div className="flex flex-col">
                                  <span className="text-sm text-white truncate">{it.title}</span>

                                  <span className="text-xs text-gray-500">
                                    {it.mode === "template"
                                      ? "Şablon ile oluştur"
                                      : "Dosya yükle"}
                                  </span>
                                </div>
                              </div>

                              <Badge
                                className={
                                  it.level === "high"
                                    ? "bg-red-500/20 text-red-300"
                                    : it.level === "med"
                                    ? "bg-orange-500/20 text-orange-300"
                                    : "bg-blue-500/20 text-blue-300"
                                }
                              >
                                {it.level === "high"
                                  ? "Yüksek"
                                  : it.level === "med"
                                  ? "Orta"
                                  : "Düşük"}
                              </Badge>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    {!preseedGateOk && (
                      <div className="rounded-lg border border-gray-700/50 bg-white/5 p-3">
                        <div className="flex items-center gap-2 text-xs text-orange-300">
                          <Lock className="h-4 w-4" />
                          <span>Henüz gönderime hazır değil. Admin incelemesi için gerekli minimum kriterler tamamlanmalı.</span>
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="coverage" className="mt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400">Data Room Skoru</span>
                      <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">{dataRoomHealth.overall}/100</Badge>
                    </div>

                    {[
                      { k: "pitch_deck", label: "Pitch Deck" },
                      { k: "other", label: "Diğer" },
                    ].map((row) => {
                      const ok = (docCoverage as any)[row.k];
                      return (
                        <div key={row.k} className="flex items-center justify-between rounded-lg border border-gray-700/50 p-3">
                          <div className="flex items-center gap-2">
                            {ok ? (
                              <CheckCircle2 className="h-4 w-4 text-green-400" />
                            ) : (
                              <AlertCircle className="h-4 w-4 text-gray-500" />
                            )}
                            <span className="text-sm text-white">{row.label}</span>
                          </div>
                          <Badge className={ok ? "bg-green-500/20 text-green-300" : "bg-gray-700/40 text-gray-300"}>
                            {ok ? "✅ Var" : "❌ Eksik"}
                          </Badge>
                        </div>
                      );
                    })}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <MessageSquare className="h-5 w-5" />
                  Mesajlar
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    onClick={() => {
                      setSelectedMessage(msg);
                      setShowMessageDialog(true);
                    }}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      msg.unread ? "border-blue-500/50 bg-blue-500/5" : "border-gray-700/50 hover:border-blue-500/30"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-white">{msg.investorId}</span>
                      </div>
                      <span className="text-xs text-gray-500">{msg.time}</span>
                    </div>
                    <p className="text-xs text-gray-400 truncate mb-1">{msg.message}</p>
                    <Badge className="bg-gray-700/50 text-gray-300 text-xs">{msg.investorType}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Score Improvement Guide */}
            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <CardHeader className="border-b border-gray-700/50">
                <CardTitle className="flex items-center justify-between">
                  <span className="text-xl text-white flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-blue-400" />
                    Skorunu Yükselt
                  </span>
                  {!isPro && <Lock className="h-6 w-6 text-gray-500" />}
                </CardTitle>
              </CardHeader>

              <CardContent className="p-6">
                {!isPro ? (
                  <>
                    <div className="space-y-3 mb-5">
                      {scoreImprovementTracks.slice(0, 3).map((item, i) => (
                        <div
                          key={i}
                          className="rounded-xl border border-gray-700/50 bg-[#0f172a]/50 p-4 flex items-center justify-between"
                        >
                          <div className="text-sm text-white font-medium">{item.title}</div>

                          <Badge
                            className={
                              item.priority === "Yüksek"
                                ? "bg-red-500/20 text-red-300"
                                : "bg-orange-500/20 text-orange-300"
                            }
                          >
                            {item.priority}
                          </Badge>
                        </div>
                      ))}
                    </div>

                    <Button
                      onClick={() => setShowProModal(true)}
                      className="w-full bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 text-white"
                      type="button"
                    >
                      <Crown className="h-4 w-4 mr-2" />
                      Detaylı İyileştirme Planı
                    </Button>
                  </>
                ) : (
                  <div className="space-y-4">
                    {scoreImprovementTracks.map((item, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-lg border border-gray-700/50 bg-[#0f172a]/50"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="text-sm text-white mb-1">{item.title}</h4>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs text-gray-400">Mevcut: {item.currentScore}</span>
                              <ChevronRight className="h-3 w-3 text-gray-500" />
                              <span className="text-xs text-blue-400">Hedef: {item.targetScore}</span>
                            </div>
                          </div>

                          <Badge
                            className={
                              item.priority === "Yüksek"
                                ? "bg-red-500/20 text-red-300"
                                : "bg-orange-500/20 text-orange-300"
                            }
                          >
                            {item.impact}
                          </Badge>
                        </div>

                        <Progress
                          value={
                            item.currentScore >= item.targetScore
                              ? 100
                              : Math.max(0, Math.min(100, (item.currentScore / Math.max(1, item.targetScore)) * 100))
                          }
                          className="h-2 mb-3"
                        />

                        <div className="space-y-1">
                          {item.actions.map((action, j) => (
                            <div key={j} className="flex items-start gap-2 text-xs text-gray-400">
                              <CheckCircle2 className="h-3 w-3 text-blue-400 mt-0.5 shrink-0" />
                              <span>{action}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* CENTER */}
          <div className="col-span-12 lg:col-span-6 space-y-6">
            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <CardHeader className="border-b border-gray-700/50">
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <FileCheck className="h-5 w-5" />
                  Pitch Deck & Data Room
                </CardTitle>
              </CardHeader>

              <CardContent className="p-6">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    uploadFileToDataRoom(file, uploadDocType);
                    e.currentTarget.value = "";
                  }}
                />

                <Tabs defaultValue="documents" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 bg-[#0f172a]">
                    <TabsTrigger
                      value="documents"
                      className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-300"
                    >
                      Dökümanlar
                    </TabsTrigger>
                    <TabsTrigger
                      value="upload"
                      className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-300"
                    >
                      Yükle
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="documents" className="space-y-3 mt-4">
                    {documents.length === 0 ? (
                      <div className="text-sm text-gray-400 border border-gray-700/50 rounded-lg p-4">
                        Henüz doküman yok. “Yükle” sekmesinden ekleyebilirsin.
                      </div>
                    ) : (
                      documents.map((doc: any, i: number) => {
                        const fileName = doc.file_name ?? doc.name ?? "Doküman";
                        const docType = doc.doc_type ?? doc.type ?? "other";

                        const sizeLabel =
                          typeof doc.size_bytes === "number"
                            ? `${Math.max(1, Math.round(doc.size_bytes / 1024))} KB`
                            : doc.size ?? "—";

                        const uploadedLabel = doc.created_at
                          ? new Date(doc.created_at).toLocaleDateString("tr-TR")
                          : doc.uploaded ?? "—";

                        const aiStatus = doc.ai_status ?? doc.aiStatus ?? "pending";

                        return (
                          <div
                            key={doc.id ?? i}
                            className="p-4 rounded-lg border border-gray-700/50 hover:border-blue-500/50 transition-all"
                          >
                            {/* HEADER */}
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-3 flex-1">
                                <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                                  <FileText className="h-5 w-5 text-blue-400" />
                                </div>

                                <div className="flex-1 min-w-0">
                                  <p className="text-sm text-white truncate">{fileName}</p>
                                  <div className="flex items-center gap-3 text-xs text-gray-500">
                                    <span>{docType}</span>
                                    <span>•</span>
                                    <span>{sizeLabel}</span>
                                    <span>•</span>
                                    <span>{uploadedLabel}</span>
                                  </div>
                                </div>
                              </div>

                              {/* ACTIONS */}
                              <div className="flex gap-2">
                                {/* VIEW */}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-gray-400 hover:text-blue-400"
                                  type="button"
                                  onClick={() => {
                                    // ✅ normalize → Dialog tarafı her zaman dolu
                                    const normalized = {
                                      ...doc,
                                      name: fileName,
                                      type: docType,
                                      size: sizeLabel,
                                    };
                                    setSelectedDocument(normalized);
                                    setShowDocumentDialog(true);
                                  }}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>

                                {/* DOWNLOAD */}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-gray-400 hover:text-blue-400"
                                  type="button"
                                  onClick={() => handleDownloadDocument(doc)}
                                >
                                  <Download className="h-4 w-4" />
                                </Button>

                                {/* DELETE */}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-gray-400 hover:text-red-400"
                                  type="button"
                                  title="Sil"
                                  disabled={deletingId === doc.id}
                                  onClick={() => {
                                    const ok = window.confirm(`Silinsin mi?\n\n${fileName}`);
                                    if (!ok) return;
                                    handleDeleteDocument(doc);
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>

                            {/* STATUS BAR */}
                            <div className="flex items-center gap-2 text-xs">
                              <div className="flex items-center gap-2 ml-auto">
                                {aiStatus === "done" && (
                                  <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                                    AI: Done
                                  </Badge>
                                )}

                                {aiStatus === "processing" && (
                                  <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                                    AI: Processing
                                  </Badge>
                                )}

                                {aiStatus === "pending" && (
                                  <Badge className="bg-gray-700/40 text-gray-300 border-gray-700/50">
                                    AI: Pending
                                  </Badge>
                                )}

                                {aiStatus === "error" && (
                                  <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
                                    AI: Error
                                  </Badge>
                                )}

                                <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                                  Aktif
                                </Badge>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </TabsContent>

                  {/* ✅ Upload tab anchor (scroll + doğru ref noktası) */}
                  <TabsContent
                    value="upload"
                    className="mt-4"
                    ref={uploadSectionRef as any}
                    data-upload-anchor="true"
                  >
                    <div className="flex flex-wrap justify-center gap-4">
                      <button
                        onClick={() => openTemplateForDocType("pitch_deck")}
                        className="w-full md:w-[280px] p-8 border-2 border-dashed border-gray-700 rounded-lg hover:border-orange-500 hover:bg-orange-500/5 transition-all group disabled:opacity-60"
                        disabled={uploading}
                        type="button"
                      >
                        <FileText className="h-10 w-10 text-gray-500 group-hover:text-orange-500 mx-auto mb-3" />
                        <p className="text-sm text-gray-300 group-hover:text-orange-500">
                          Pitch Deck
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          ScaleVestX Şablonu ile oluştur
                        </p>
                      </button>

                      <button
                        onClick={() => startUpload("other")}
                        className="w-full md:w-[280px] p-8 border-2 border-dashed border-gray-700 rounded-lg hover:border-orange-500 hover:bg-orange-500/5 transition-all group disabled:opacity-60"
                        disabled={uploading}
                        type="button"
                      >
                        <Boxes className="h-10 w-10 text-gray-500 group-hover:text-orange-500 mx-auto mb-3" />
                        <p className="text-sm text-gray-300 group-hover:text-orange-500">
                          Diğer
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Destekleyici belge yükle
                        </p>
                      </button>
                    </div>

                    {uploading && (
                      <div className="mt-4 text-xs text-gray-400 flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>Yükleniyor...</span>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* Data Room Health Score */}
            <Card className={`border ${isPro ? "border-blue-500/50" : "border-gray-700/50"} bg-[#1e293b]/50 backdrop-blur-sm`}>
              <CardHeader className="border-b border-gray-700/50">
                <CardTitle className="flex items-center justify-between">
                  <span className="text-xl text-white flex items-center gap-2">
                    <FileCheck className="h-5 w-5 text-blue-400" />
                    Data Room Sağlık Skoru
                  </span>
                  {!isPro && <Lock className="h-6 w-6 text-gray-500" />}
                </CardTitle>
              </CardHeader>

              <CardContent className="p-6">
                {(() => {
                  const overall = Math.max(0, Math.min(100, dataRoomHealth?.overall ?? 0));
                  const summary =
                    dataRoomHealth?.summary ||
                    "Veri odasını yatırımcı incelemesine daha güçlü hazırlamak için belge kalitesi, kanıt kapsamı ve içgörü katmanını tamamla.";

                  const strengths = Array.isArray(dataRoomHealth?.proAnalysis?.strengths)
                    ? dataRoomHealth.proAnalysis.strengths
                    : [];

                  const improvements = Array.isArray(dataRoomHealth?.proAnalysis?.improvements)
                    ? dataRoomHealth.proAnalysis.improvements
                    : [];

                  const dash = `${(overall / 100) * 201} 201`;

                  return (
                    <>
                      {/* Üst görünür alan */}
                      <div className="flex items-center gap-4 mb-4">
                        <div className="relative shrink-0 flex items-center justify-center mt-5">
                          <svg className="w-20 h-20 -rotate-90" aria-label="Data Room Health">
                            <circle cx="40" cy="40" r="32" stroke="rgba(75,85,99,0.3)" strokeWidth="6" fill="none" />
                            <circle
                              cx="40"
                              cy="40"
                              r="32"
                              stroke="url(#gradDataRoom)"
                              strokeWidth="6"
                              fill="none"
                              strokeLinecap="round"
                              strokeDasharray={dash}
                            />
                            <defs>
                              <linearGradient id="gradDataRoom">
                                <stop offset="0%" stopColor="#3b82f6" />
                                <stop offset="100%" stopColor="#f97316" />
                              </linearGradient>
                            </defs>
                          </svg>

                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-3xl text-white font-bold">{overall}</span>
                          </div>
                        </div>

                        <div className="text-sm text-gray-300 leading-relaxed">
                          {summary}
                        </div>
                      </div>

                      {!isPro ? (
                        <div className="rounded-2xl border border-orange-500/30 bg-[#0f172a]/60 p-5">
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <div className="text-white font-medium">Detaylı Analiz</div>
                              <div className="text-sm text-gray-400 mt-1">
                                Güçlü yönler, iyileştirme önerileri ve belge sağlığı detayları Pro ile açılır.
                              </div>
                            </div>

                            <Button
                              onClick={() => setShowProModal(true)}
                              className="bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 text-white shrink-0"
                              type="button"
                            >
                              <Crown className="h-4 w-4 mr-2" />
                              Detaylı Analiz
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-5">
                          <div>
                            <div className="text-base text-green-400 flex items-center gap-2 mb-3">
                              <CheckCircle2 className="h-4 w-4" />
                              Güçlü Yönler
                            </div>

                            {strengths.length > 0 ? (
                              <div className="space-y-3">
                                {strengths.map((item: any, idx: number) => (
                                  <div
                                    key={idx}
                                    className="rounded-xl border border-green-500/20 bg-green-500/5 p-4 flex items-start justify-between gap-4"
                                  >
                                    <div>
                                      <div className="text-sm text-white font-medium">
                                        {item?.doc || item?.title || "Güçlü Alan"}
                                      </div>
                                      <div className="text-sm text-gray-400 mt-1">
                                        {item?.note || item?.detail || ""}
                                      </div>
                                    </div>

                                    <Badge className="bg-white/5 text-gray-200 border-white/10 shrink-0">
                                      {item?.status || "Hazır"}
                                    </Badge>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-sm text-gray-500">Henüz öne çıkan güçlü sinyal bulunmuyor.</div>
                            )}
                          </div>

                          <div>
                            <div className="text-base text-orange-400 flex items-center gap-2 mb-3">
                              <AlertCircle className="h-4 w-4" />
                              İyileştirme Önerileri
                            </div>

                            {improvements.length > 0 ? (
                              <div className="space-y-3">
                                {improvements.map((item: any, idx: number) => (
                                  <div
                                    key={idx}
                                    className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-4 flex items-start justify-between gap-4"
                                  >
                                    <div>
                                      <div className="text-sm text-white font-medium">
                                        {item?.doc || item?.title || "İyileştirme Alanı"}
                                      </div>
                                      <div className="text-sm text-gray-400 mt-1">
                                        {item?.issue || ""}
                                      </div>
                                      {item?.action ? (
                                        <div className="text-sm text-orange-300 mt-2">
                                          → {item.action}
                                        </div>
                                      ) : null}
                                    </div>

                                    <Badge className="bg-white/5 text-gray-200 border-white/10 shrink-0">
                                      {item?.priority || "Orta"}
                                    </Badge>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-sm text-gray-500">Şu an için kritik iyileştirme uyarısı görünmüyor.</div>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </CardContent>
            </Card>


            {/* Investor Perspective */}
            <Card
              className={`border ${isPro ? "border-blue-500/50" : "border-gray-700/50"} bg-[#1e293b]/50 backdrop-blur-sm`}
            >
              <CardHeader className="border-b border-gray-700/50">
                <CardTitle className="flex items-center justify-between">
                  <span className="text-xl text-white flex items-center gap-2">
                    <Eye className="h-5 w-5 text-blue-400" />
                    Yatırımcı Perspektifi
                  </span>
                  {!isPro && <Lock className="h-6 w-6 text-gray-500" />}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20 mb-4">
                  <p className="text-sm text-gray-300">
                    {readinessRpc?.sendable
                      ? "Yatırımcıya sunulabilir seviyedesin. Şimdi kalite ve güven sinyallerini güçlendirme zamanı."
                      : "Yatırımcı gözünde güçlü görünmek için traction, finans ve anlatı netliğini artırman gerekiyor."}
                  </p>
                </div>

                {!isPro ? (
                  <Button
                    onClick={() => setShowProModal(true)}
                    className="w-full bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 text-white"
                    type="button"
                  >
                    <Crown className="h-4 w-4 mr-2" />
                    Detaylı Perspektif Analizi
                  </Button>
                ) : (
                  <div className="space-y-3">
                    {investorInsights.map((insight, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-lg border border-gray-700/50 hover:border-blue-500/50 transition-all"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <span className="text-sm text-white">{insight.metric}</span>
                          <Badge className="bg-blue-500/20 text-blue-300">{insight.perception}</Badge>
                        </div>
                        <p className="text-xs text-gray-400">{insight.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Startup Progress 
            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <CardHeader className="border-b border-gray-700/50">
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Startup İlerleme
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-400">MVP Tamamlanma</span>
                    <span className="text-2xl text-white">{progressMetrics.mvpCompletion}%</span>
                  </div>
                  <Progress value={progressMetrics.mvpCompletion} className="h-3" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="h-5 w-5 text-blue-400" />
                      <span className="text-xs text-gray-400">Kullanıcı Sayısı</span>
                    </div>
                    <div className="text-2xl text-white mb-1">{progressMetrics.userGrowth}</div>
                    <div className="flex items-center gap-1 text-xs text-green-400">
                      <ArrowUpRight className="h-3 w-3" />
                      <span>+{progressMetrics.monthlyGrowth}% bu ay</span>
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                    <div className="flex items-center gap-2 mb-2">
                      <DollarSign className="h-5 w-5 text-green-400" />
                      <span className="text-xs text-gray-400">MRR</span>
                    </div>
                    <div className="text-2xl text-white mb-1">₺{progressMetrics.mrr.toLocaleString()}</div>
                    <div className="flex items-center gap-1 text-xs text-green-400">
                      <ArrowUpRight className="h-3 w-3" />
                      <span>+{progressMetrics.mrrGrowth}% bu ay</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm text-gray-400 mb-3">Geliştirme Aşamaları</h4>
                  <div className="space-y-2">
                    {developmentChecklist.map((item: any, i: number) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-gray-700/50">
                        {item.completed ? (
                          <CheckCircle className="h-5 w-5 text-green-400" />
                        ) : (
                          <Clock className="h-5 w-5 text-gray-500" />
                        )}
                        <span className={`text-sm ${item.completed ? "text-gray-300" : "text-gray-500"}`}>
                          {item.task}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>*/}
          </div>

          {/* RIGHT */}
          <div className="col-span-12 lg:col-span-3 space-y-6">
            {/* Upcoming Meetings */}
            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Calendar className="h-5 w-5" />
                  Toplantılar
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {upcomingMeetings.map((meeting: any, i: number) => (
                  <div
                    key={i}
                    onClick={() => handleViewMeeting(meeting)}
                    className="p-4 rounded-lg border border-gray-700/50 hover:border-blue-500/50 transition-all cursor-pointer"
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-blue-500 to-orange-500 flex items-center justify-center">
                        <Shield className="h-5 w-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white mb-1">{meeting.title}</p>
                        <p className="text-xs text-gray-400">{meeting.investorId}</p>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center gap-2 text-gray-400">
                        <Calendar className="h-3 w-3" />
                        <span>
                          {meeting.date} • {meeting.time}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <Badge
                          className={
                            meeting.type === "Video"
                              ? "bg-blue-500/20 text-blue-300"
                              : "bg-orange-500/20 text-orange-300"
                          }
                        >
                          {meeting.type}
                        </Badge>
                        <Badge
                          className={
                            meeting.status === "confirmed"
                              ? "bg-green-500/20 text-green-300"
                              : "bg-yellow-500/20 text-yellow-300"
                          }
                        >
                          {meeting.status === "confirmed" ? "Onaylandı" : "Beklemede"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}

                <Button
                  onClick={() => toast.info("Toplantı planlama sayfası açılıyor")}
                  className="w-full bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 text-white"
                  type="button"
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  Yeni Toplantı
                </Button>
              </CardContent>
            </Card>

            {/* Weekly Analytics */}
            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Activity className="h-5 w-5" />
                  Haftalık Analiz
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={weeklyData}>
                    <defs>
                      <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(75,85,99,0.2)" />
                    <XAxis dataKey="day" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1e293b",
                        border: "1px solid rgba(75,85,99,0.3)",
                        borderRadius: "8px",
                      }}
                    />
                    <Area type="monotone" dataKey="views" stroke="#3b82f6" fillOpacity={1} fill="url(#colorViews)" />
                  </AreaChart>
                </ResponsiveContainer>

                <div className="grid grid-cols-3 gap-2 mt-4">
                  <div className="text-center p-2 bg-blue-500/10 rounded-lg">
                    <p className="text-xs text-gray-400">Görüntülenme</p>
                    <p className="text-lg text-white">392</p>
                  </div>
                  <div className="text-center p-2 bg-orange-500/10 rounded-lg">
                    <p className="text-xs text-gray-400">İlgi</p>
                    <p className="text-lg text-white">53</p>
                  </div>
                  <div className="text-center p-2 bg-green-500/10 rounded-lg">
                    <p className="text-xs text-gray-400">Toplantı</p>
                    <p className="text-lg text-white">10</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Investor Interaction Timeline 
            <Card
              className={`border ${isPro ? "border-blue-500/50" : "border-gray-700/50"} bg-[#1e293b]/50 backdrop-blur-sm`}
            >
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-white">
                    <Clock className="h-5 w-5" />
                    Yatırımcı Etkileşimi
                  </span>
                  {!isPro && <Lock className="h-5 w-5 text-gray-500" />}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {!isPro ? (
                  <>
                    {investorInteractions.freeView.map((item: any, i: number) => (
                      <div key={i} className="p-3 rounded-lg border border-gray-700/50">
                        <div className="flex items-start justify-between mb-1">
                          <span className="text-xs text-white">{item.action}</span>
                          <span className="text-xs text-gray-500">{item.time}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Shield className="h-3 w-3 text-gray-500" />
                          <span className="text-xs text-gray-400">{item.investorId}</span>
                        </div>
                      </div>
                    ))}
                    <Button
                      onClick={() => setShowProModal(true)}
                      className="w-full bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 text-white mt-3"
                      type="button"
                    >
                      <Crown className="h-4 w-4 mr-2" />
                      Tüm Geçmişi Gör
                    </Button>
                  </>
                ) : (
                  <>
                    {investorInteractions.proView.map((item: any, i: number) => (
                      <div
                        key={i}
                        className="p-3 rounded-lg border border-gray-700/50 hover:border-blue-500/50 transition-all"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <span className="text-xs text-white">{item.action}</span>
                          <span className="text-xs text-gray-500">{item.time}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Shield className="h-3 w-3 text-blue-400" />
                            <span className="text-xs text-gray-300">{item.investorId}</span>
                          </div>
                          <Badge className="bg-blue-500/20 text-blue-300 text-xs">{item.investorType}</Badge>
                        </div>
                        {item.duration && (
                          <div className="mt-2 text-xs text-gray-500 flex items-center gap-2">
                            <Clock className="h-3 w-3" />
                            <span>{item.duration}</span>
                            {item.pages && <span>• {item.pages}</span>}
                          </div>
                        )}
                      </div>
                    ))}
                  </>
                )}
              </CardContent>
            </Card>*/}

            {/* Investor Match Stats */}
            <Card
              className={`border ${isPro ? "border-blue-500/50" : "border-gray-700/50"} bg-[#1e293b]/50 backdrop-blur-sm`}
            >
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-white">
                    <Users className="h-5 w-5" />
                    Yatırımcı Uyumu
                  </span>
                  {!isPro && <Lock className="h-5 w-5 text-gray-500" />}
                </CardTitle>
              </CardHeader>

              <CardContent>
                {compatLoading ? (
                  <div className="text-xs text-gray-400 border border-gray-700/50 rounded-lg p-3">Uyum hesaplanıyor…</div>
                ) : !isPro ? (
                  <>
                    <div className="text-center mb-4">
                      <div className="text-5xl text-white mb-2">{compatSummary.best}</div>
                      <p className="text-sm text-gray-400">{labelByBest(compatSummary.best)}</p>
                    </div>

                    <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20 mb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Star className="h-4 w-4 text-blue-400" />
                        <span className="text-sm text-white">
                          {compatSummary.total_good} eşleşme (≥ {compatSummary.threshold})
                        </span>
                      </div>
                      <p className="text-xs text-gray-400">
                        En iyi 3 yatırımcı ve gerekçeleri Pro’da açılır. Threshold dinamik hesaplanır.
                      </p>
                    </div>

                    <Button
                      onClick={() => setShowProModal(true)}
                      className="w-full bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 text-white"
                      type="button"
                    >
                      <Crown className="h-4 w-4 mr-2" />
                      Yatırımcıları Gör
                    </Button>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/20 text-center">
                      <div className="text-3xl text-white mb-1">{compatSummary.total_good}</div>
                      <p className="text-xs text-gray-400">
                        Toplam Uyumlu Yatırımcı (≥ {compatSummary.threshold}) · Best: {compatSummary.best}
                      </p>
                    </div>

                    {(compatSummary.top ?? []).length === 0 ? (
                      <div className="text-xs text-gray-400 border border-gray-700/50 rounded-lg p-3">
                        Henüz eşleşme yok. “Refresh / Recompute matches” çalıştırıp tekrar deneyin.
                      </div>
                    ) : (
                      (compatSummary.top ?? []).map((m, i) => {
                        const detail = m?.detail ?? {};
                        const reasons = pickTopReasons(detail, 3);
                        const invCode = shortInvestorCode(m?.investor_id);
                        const invType = typeFromProfile(detail);

                        return (
                          <div
                            key={(m?.investor_id ?? "inv") + i}
                            className="p-3 rounded-lg border border-gray-700/50 hover:border-blue-500/50 transition-all"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <Shield className="h-4 w-4 text-blue-400" />
                                <span className="text-sm text-white">{invCode}</span>
                              </div>
                              <div className="text-right">
                                <div className="text-lg text-blue-400">{Number(m?.match_score ?? 0)}%</div>
                                <div className="text-[10px] text-gray-500">{badgeByBest(Number(m?.match_score ?? 0))}</div>
                              </div>
                            </div>

                            <Badge className="bg-gray-700/50 text-gray-300 text-xs mb-2">{invType}</Badge>

                            <div className="space-y-1">
                              {reasons.map((reason, j) => (
                                <div key={j} className="flex items-start gap-2 text-xs text-gray-400">
                                  <CheckCircle2 className="h-3 w-3 text-blue-400 mt-0.5" />
                                  <span>{reason}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* MatchScore */}
            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm relative overflow-hidden">
              <CardHeader className="border-b border-gray-700/50">
                <CardTitle className="flex items-center justify-between">
                  <span className="text-xl text-white flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-blue-400" />
                    Startup Score
                  </span>
                  {!isPro && <Lock className="h-6 w-6 text-gray-500" />}
                </CardTitle>
              </CardHeader>

              <CardContent className="p-6 space-y-6">
                {/* Genel Skor */}
                <div className="text-center">
                  <div className="relative inline-block mb-4">
                    <svg className="w-32 h-32 -rotate-90">
                      <circle cx="64" cy="64" r="56" stroke="rgba(75,85,99,0.3)" strokeWidth="10" fill="none" />
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="url(#gradPro)"
                        strokeWidth="10"
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={`${(overallScore / 100) * 351.68} 351.68`}
                      />
                      <defs>
                        <linearGradient id="gradPro">
                          <stop offset="0%" stopColor="#3b82f6" />
                          <stop offset="100%" stopColor="#fb923c" />
                        </linearGradient>
                      </defs>
                    </svg>

                    <div className="absolute inset-0 flex items-center justify-center">
                      <div>
                        <div className="text-4xl text-white">
                          {loadingMatchScore ? "…" : overallScore}
                        </div>
                        <div className="text-xs text-gray-400">Genel Skor</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Genel açıklama */}
                <div className="text-center">
                  {loadingMatchScore ? (
                    <div className="text-xs text-gray-400">
                      Startup Score hesaplanıyor…
                    </div>
                  ) : overallScore <= 0 ? (
                    <div className="text-xs text-gray-400">
                      Henüz yeterli sinyal yok. Dokümanları yükleyip analiz katmanını tamamlayın.
                    </div>
                  ) : overallScore >= 80 ? (
                    <div className="text-sm text-gray-300">
                      Girişiminiz güçlü bir yatırımcı sunum seviyesine yaklaşıyor.
                    </div>
                  ) : overallScore >= 65 ? (
                    <div className="text-sm text-gray-300">
                      Temel yapı iyi, ancak birkaç kritik alan güçlendirilirse Startup Score daha yukarı taşınabilir.
                    </div>
                  ) : (
                    <div className="text-sm text-gray-300">
                      Startup Score’u yükseltmek için traction, belge kalitesi ve anlatı netliğini güçlendirmek gerekiyor.
                    </div>
                  )}
                </div>

                {!isPro ? (
                  <>
                    {/* Pro değilse sadece kısa özet kriterler */}
                    <div className="space-y-3">
                      {(matchScoreAnalysis?.categories ?? []).slice(0, 3).map((c: any, i: number) => (
                        <div
                          key={(c?.name ?? "") + i}
                          className="rounded-xl border border-gray-700/50 bg-[#0f172a]/50 p-4 flex items-center justify-between"
                        >
                          <div>
                            <div className="text-sm text-white font-medium">{String(c?.name ?? "")}</div>
                            <div className="text-xs text-gray-400 mt-1">Özet sinyal</div>
                          </div>

                          <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/20">
                            {Number(c?.score ?? 0)}
                          </Badge>
                        </div>
                      ))}
                    </div>

                    {/* Kilitli premium kutu */}
                    <div className="rounded-2xl border border-orange-500/30 bg-[#0f172a]/60 p-6 text-center">
                      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-500/20 bg-orange-500/10">
                        <Lock className="h-7 w-7 text-orange-400" />
                      </div>

                      <div className="text-2xl text-white font-semibold">Detaylı Startup Score Analizi</div>
                      <div className="text-sm text-gray-400 mt-3 leading-relaxed">
                        Traction, doküman kalitesi, risk/güven profili ve daha fazla detayı Pro ile aç.
                      </div>

                      <Button
                        onClick={() => setShowProModal(true)}
                        className="mt-5 bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 text-white"
                        type="button"
                      >
                        <Crown className="h-4 w-4 mr-2" />
                        Pro’ya Geç & Kilidi Aç
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Pro ise tam breakdown */}
                    <div>
                      <h4 className="text-sm text-gray-400 mb-3">Detaylı Analiz</h4>

                      {loadingMatchScore ? (
                        <div className="text-xs text-gray-400 border border-gray-700/50 rounded-lg p-3">
                          Startup Score hesaplanıyor…
                        </div>
                      ) : (matchScoreAnalysis?.categories ?? []).length === 0 ? (
                        <div className="text-xs text-gray-400 border border-gray-700/50 rounded-lg p-3">
                          Henüz gösterilebilir breakdown yok.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {(matchScoreAnalysis?.categories ?? []).map((c: any, i: number) => (
                            <div
                              key={(c?.name ?? "") + i}
                              className="p-3 rounded-lg border border-orange-500/25 bg-[#0f172a]/50"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm text-white">{String(c?.name ?? "")}</span>
                                <span className="text-lg text-white">{Number(c?.score ?? 0)}</span>
                              </div>

                              <Progress
                                value={Math.max(0, Math.min(100, Number(c?.score ?? 0) || 0))}
                                className="h-2"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/*<Link to="/match-score">
                      <Button className="w-full bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 text-white" type="button">
                        Detaylı Raporu Görüntüle
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    </Link>*/}
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
        <InvestorPackPdfHost
          ref={investorPackRef}
          data={buildInvestorPackDataFromTemplateAnswers({
            pitchAnswers: pitchTemplateAnswers,
            financialAnswers: [],
            unitAnswers: [],
            legalAnswers: [],
            fallback: {
              startupName: startupData?.name,
              oneLiner: startupData?.shortDescription,
              website: startupData?.website,
              location: startupData?.location,
              sector: startupData?.sector,
              stage: startupData?.stage,
            },
          })}
        />
      </div>
    </div>
  );
}
