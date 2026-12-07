import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

// UI
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { Button } from "../../../components/ui/button";
import { Badge } from "../../../components/ui/badge";
import { Avatar, AvatarFallback } from "../../../components/ui/avatar";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../../components/ui/dialog";
import { Progress } from "../../../components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../components/ui/select";
import { ScoreDetailDialog } from "../../../components/ScoreDetailDialog";

// Supabase
import { supabase } from "../../../lib/supabase";

// Icons
import {
  Mail,
  MessageSquare,
  Bell,
  Calendar,
  Lock,
  Crown,
  Settings,
  LogOut,
  Users,
  BarChart3,
  Target,
  CheckCircle2,
  Filter,
  Briefcase,
  DollarSign,
  Sparkles,
  Eye,
  FileText,
  Edit,
  Send,
  Video,
  Rocket,
  MapPin,
  User,
  AlertTriangle,
  Lightbulb,
  ChevronRight,
  XCircle,
} from "lucide-react";

type StartupUI = {
  id: string;
  companyName: string;
  founderName: string;
  founderTitle?: string;
  sector: string;
  stage: string;
  location?: string;
  description?: string;
  highlights: string[];
  investmentRange?: string;
  rangeKey?: string;
  metrics: { risk: number; team: number; marketFit: number };
};

type MessageUI = {
  id: string;
  companyName: string;
  founderName?: string;
  sector?: string;
  message: string;
  time: string;
  unread: boolean;
};

type MeetingUI = {
  id: string;
  type: string;
  companyName?: string;
  founderName?: string;
  date: string;
  time: string;
  meetingType: "Video" | "Ofis";
  status: "confirmed" | "pending";
  meetingLink?: string | null;
  location?: string | null;
};

type TopMatchRow = {
  startup_id: string;
  match_score: number;

  name: string;
  one_liner?: string | null;
  sector: string | null;
  stage: string | null;
  location: string | null;

  readiness_score: number | null;
  readiness_label: string | null;

  overall_confidence: number | null;

  has_key_dependency_risk: boolean | null;
  is_incorporated: boolean | null;
  ip_clear: boolean | null;

  match_status?: "new" | "saved" | "contacted" | "meeting_requested" | "in_review" | "passed" | string;
  updated_at?: string | null;
  why_matched?: string[] | null;

  xai?: {
    details?: {
      readiness?: number | null;
      traction?: number | null;
      sector_fit?: number | null;
      founder_team?: number | null;
      ask_fit?: number | null;
      deal_structure?: number | null;
    } | null;
  } | null;
};

type StartupDetailDB = {
  id: string;
  name: string | null;
  one_liner: string | null;
  sector: string | null;
  stage: string | null;
  location: string | null;
  description: string | null;
};

type StartupReadinessDB = {
  startup_id: string;
  readiness_score: number | null;
  readiness_label: string | null;
  updated_at: string | null;
};

type StartupLegalRiskDB = {
  startup_id: string;
  is_incorporated: boolean | null;
  ip_clear: boolean | null;
  has_key_dependency_risk: boolean | null;
};

type StartupDetailUI = StartupUI & {
  one_liner?: string | null;

  readiness?: {
    score: number | null;
    label: string | null;
    updated_at?: string | null;
  };

  confidencePct?: number | null;
  overall_confidence?: number | null;
  confidence?: number | null;

  legal?: {
    is_incorporated: boolean | null;
    ip_clear: boolean | null;
    has_key_dependency_risk: boolean | null;
  };

  matchScore?: number;
  match_status?: "new" | "saved" | "contacted" | "meeting_requested" | "in_review" | "passed" | string;
  status?: string;

  xai?: {
    details?: {
      readiness?: number | null;
      traction?: number | null;
      sector_fit?: number | null;
      founder_team?: number | null;
      ask_fit?: number | null;
      deal_structure?: number | null;
    } | null;
  } | null;

  readiness_score?: number | null;
  traction_score?: number | null;
  sector_fit_score?: number | null;
  founder_team_score?: number | null;
  ask_fit_score?: number | null;
  deal_structure_score?: number | null;
};

type Opt = { label: string; value: string };

function safeNum(v: any, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function formatTimeAgo(iso?: string | null) {
  if (!iso) return "Az önce";
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Az önce";
  if (mins < 60) return `${mins}dk önce`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}s önce`;
  const days = Math.floor(hrs / 24);
  return `${days}g önce`;
}

function normalizeRangeKey(input?: string | null) {
  const s = (input ?? "").toLowerCase();
  if (s.includes("0") && (s.includes("3") || s.includes("3m"))) return "0-3";
  if (s.includes("3") && s.includes("5")) return "3-5";
  if (s.includes("5") && s.includes("10")) return "5-10";
  if (s.includes("10")) return "10+";
  return "all";
}

function normalizeGeoToString(v: any) {
  const arr: string[] = Array.isArray(v)
    ? v.map(String).map((x) => x.trim()).filter(Boolean)
    : typeof v === "string"
    ? v.split(/[|,]/g).map((x) => x.trim()).filter(Boolean)
    : [];
  return arr.join(", ");
}

function parseGeoToArray(v: any) {
  if (Array.isArray(v)) return v.map(String).map((x) => x.trim()).filter(Boolean);
  if (typeof v === "string") return v.split(/[|,]/g).map((x) => x.trim()).filter(Boolean);
  return [];
}

function uniqNorm(arr: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of arr || []) {
    const v = String(raw ?? "").trim();
    if (!v) continue;
    const key = v.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(v);
  }
  return out;
}

/** =========================
 * Canonical option maps
 * ========================= */

const INVESTOR_TYPE_OPTIONS: readonly Opt[] = [
  { label: "Melek Yatırımcı", value: "angel" },
  { label: "VC (Girişim Sermayesi)", value: "vc" },
  { label: "Micro VC", value: "micro_vc" },
  { label: "Corporate VC", value: "corporate_vc" },
  { label: "Family Office", value: "family_office" },
  { label: "Accelerator / Program", value: "accelerator" },
  { label: "Syndicate", value: "syndicate" },
  { label: "Diğer", value: "other" },
] as const;

const SECTOR_OPTIONS: readonly Opt[] = [
  { label: "B2B SaaS", value: "b2b_saas" },
  { label: "AI", value: "ai" },
  { label: "FinTech", value: "fintech" },
  { label: "Cybersecurity", value: "cybersecurity" },
  { label: "HealthTech", value: "healthtech" },
  { label: "BioTech", value: "biotech" },
  { label: "EdTech", value: "edtech" },
  { label: "ClimateTech", value: "climatetech" },
  { label: "Defense", value: "defense" },
  { label: "DevTools", value: "devtools" },
  { label: "Marketplace", value: "marketplace" },
  { label: "Logistics", value: "logistics" },
  { label: "Gaming", value: "gaming" },
  { label: "Consumer", value: "consumer" },
  { label: "Hardware", value: "hardware" },
] as const;

const STAGE_OPTIONS: readonly Opt[] = [
  { label: "Fikir", value: "idea" },
  { label: "MVP", value: "mvp" },
  { label: "Pre-Seed", value: "preseed" },
  { label: "Seed", value: "seed" },
  { label: "Series A", value: "series_a" },
  { label: "Series B+", value: "series_b_plus" },
] as const;

const GEO_OPTIONS: readonly Opt[] = [
  { label: "TR", value: "TR" },
  { label: "EU", value: "EU" },
  { label: "UK", value: "UK" },
  { label: "MENA", value: "MENA" },
  { label: "US", value: "US" },
  { label: "Canada", value: "Canada" },
  { label: "LATAM", value: "LATAM" },
  { label: "APAC", value: "APAC" },
  { label: "Global", value: "Global" },
] as const;

const LICENSE_OPTIONS: readonly Opt[] = [
  { label: "SPK", value: "spk" },
  { label: "SEC", value: "sec" },
  { label: "FCA", value: "fca" },
  { label: "MiFID", value: "mifid" },
  { label: "CMA", value: "cma" },
  { label: "BaFin", value: "bafin" },
  { label: "MAS", value: "mas" },
  { label: "Other", value: "other" },
] as const;

const MANDATE_OPTIONS: readonly Opt[] = [
  { label: "Discretionary", value: "discretionary" },
  { label: "Advisory", value: "advisory" },
  { label: "Syndicate Lead", value: "syndicate_lead" },
  { label: "Angel Group", value: "angel_group" },
  { label: "Corporate", value: "corporate" },
  { label: "Other", value: "other" },
] as const;

const AUM_BANDS: readonly Opt[] = [
  { label: "0-1M", value: "0_1m" },
  { label: "1-10M", value: "1_10m" },
  { label: "10-50M", value: "10_50m" },
  { label: "50-200M", value: "50_200m" },
  { label: "200M+", value: "200m_plus" },
  { label: "Undisclosed", value: "undisclosed" },
] as const;

function makeLabelMap(options: readonly Opt[]) {
  const byValue = new Map<string, string>();
  const byLabel = new Map<string, string>();

  for (const o of options) {
    byValue.set(o.value, o.label);
    byLabel.set(o.label.toLowerCase(), o.value);
  }

  return { byValue, byLabel };
}

const sectorMap = makeLabelMap(SECTOR_OPTIONS);
const stageMap = makeLabelMap(STAGE_OPTIONS);
const geoMap = makeLabelMap(GEO_OPTIONS);
const licenseMap = makeLabelMap(LICENSE_OPTIONS);
const mandateMap = makeLabelMap(MANDATE_OPTIONS);
const aumMap = makeLabelMap(AUM_BANDS);
// const investorTypeMap = makeLabelMap(INVESTOR_TYPE_OPTIONS); //

function canonicalizeOne(raw: any, map: ReturnType<typeof makeLabelMap>) {
  const v = String(raw ?? "").trim();
  if (!v) return "";
  if (map.byValue.has(v)) return v;
  const fromLabel = map.byLabel.get(v.toLowerCase());
  if (fromLabel) return fromLabel;
  return v;
}

function canonicalizeMany(raw: any, map: ReturnType<typeof makeLabelMap>) {
  const arr = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
    ? raw.split(/[|,]/g)
    : [];

  return uniqNorm(
    arr
      .map((x) => canonicalizeOne(x, map))
      .map((x) => String(x).trim())
      .filter(Boolean)
  );
}

function labelsFromCanonical(values: string[], map: ReturnType<typeof makeLabelMap>) {
  return uniqNorm(
    (values || [])
      .map((v) => map.byValue.get(String(v)) ?? String(v))
      .filter(Boolean)
  );
}

function canonicalFromLabels(values: string[], map: ReturnType<typeof makeLabelMap>) {
  return uniqNorm(
    (values || [])
      .map((v) => canonicalizeOne(v, map))
      .filter(Boolean)
  );
}

const SECTOR_OPTION_LABELS = SECTOR_OPTIONS.map((x) => x.label);
const STAGE_OPTION_LABELS = STAGE_OPTIONS.map((x) => x.label);
const GEO_OPTION_LABELS = GEO_OPTIONS.map((x) => x.label);
const LICENSE_OPTION_LABELS = LICENSE_OPTIONS.map((x) => x.label);

function computeInvestorProfileScore(inv: {
  firm_name?: string | null;
  thesis?: string | null;
  ticket_min?: number | null;
  ticket_max?: number | null;
  preferred_sectors?: any;
  preferred_stages?: any;
  geo_focus?: string | any[] | null;
  licenses?: any;
  mandate_type?: string | null;
  aum_band?: string | null;
}) {
  let score = 0;

  if (inv.firm_name && inv.firm_name.trim().length >= 2) score += 10;

  const thesisLen = (inv.thesis ?? "").trim().length;
  if (thesisLen >= 120) score += 20;
  else if (thesisLen >= 60) score += 15;
  else if (thesisLen >= 20) score += 8;

  const geoArray: string[] = Array.isArray(inv.geo_focus)
    ? inv.geo_focus.map(String).map((s) => s.trim()).filter(Boolean)
    : typeof inv.geo_focus === "string"
    ? inv.geo_focus.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  if (geoArray.length >= 1) score += 10;
  if (geoArray.length >= 3) score += 5;

  const min = typeof inv.ticket_min === "number" ? inv.ticket_min : null;
  const max = typeof inv.ticket_max === "number" ? inv.ticket_max : null;
  if (min !== null && max !== null) {
    score += 15;
    if (min > 0 && max > 0 && min <= max) score += 5;
  } else if (min !== null || max !== null) {
    score += 8;
  }

  const sectors = Array.isArray(inv.preferred_sectors) ? inv.preferred_sectors : [];
  const stages = Array.isArray(inv.preferred_stages) ? inv.preferred_stages : [];
  if (sectors.length >= 1) score += 8;
  if (sectors.length >= 3) score += 6;
  if (stages.length >= 1) score += 8;
  if (stages.length >= 2) score += 6;

  const licenses = Array.isArray(inv.licenses) ? inv.licenses : [];
  if (licenses.length >= 1) score += 8;
  if (inv.mandate_type && String(inv.mandate_type).trim()) score += 6;
  if (inv.aum_band && String(inv.aum_band).trim()) score += 6;

  if (score > 100) score = 100;
  if (score < 0) score = 0;

  return score;
}

function buildHighlightsFromTopMatch(m: TopMatchRow) {
  const items: string[] = [];

  if (m.readiness_score !== null) {
    items.push(`Readiness: ${m.readiness_score}${m.readiness_label ? ` (${m.readiness_label})` : ""}`);
  }

  if (m.overall_confidence !== null) {
    const pct = Math.round(m.overall_confidence <= 1 ? m.overall_confidence * 100 : m.overall_confidence);
    items.push(`Confidence: ${pct}%`);
  }

  if (m.is_incorporated !== null) items.push(m.is_incorporated ? "Incorporation ✅" : "Incorporation ❌");
  if (m.ip_clear !== null) items.push(m.ip_clear ? "IP Clear ✅" : "IP Risk ⚠️");
  if (m.has_key_dependency_risk) items.push("Key Dependency ⚠️");

  return items.slice(0, 6);
}

function getInvestmentDecisionSummaryFromData(d: StartupDetailUI) {
  const match = safeNum(d.matchScore, 0);
  const r = safeNum(d.readiness?.score, 0);
  const conf = safeNum(d.confidencePct, 0);

  const hardRisk =
    !!d.legal?.has_key_dependency_risk || d.legal?.ip_clear === false || d.legal?.is_incorporated === false;

  let proDecision = "İncele";
  let proRecommendation = "Kısa due diligence önerilir";

  if (match >= 80 && r >= 70 && conf >= 70 && !hardRisk) {
    proDecision = "Güçlü Aday";
    proRecommendation = "Toplantı + hızlı DD";
  } else if (match >= 65 && !hardRisk) {
    proDecision = "Uygun";
    proRecommendation = "Pitch + veri odası iste";
  } else if (hardRisk) {
    proDecision = "Riskli";
    proRecommendation = "Risk kapatılmadan ilerleme";
  } else {
    proDecision = "Erken";
    proRecommendation = "Takip listesi / milestone bekle";
  }

  const reasons = [
    { type: match >= 70 ? "positive" : "warning", text: `MatchScore: ${match}/100` },
    {
      type: r >= 60 ? "positive" : "warning",
      text: `Readiness: ${d.readiness?.score ?? "—"} ${d.readiness?.label ? `(${d.readiness.label})` : ""}`,
    },
    { type: conf >= 60 ? "positive" : "warning", text: `Confidence: ${d.confidencePct ?? "—"}%` },
    ...(d.legal?.ip_clear === false ? [{ type: "warning", text: "IP clear değil / belirsiz" }] : []),
    ...(d.legal?.is_incorporated === false ? [{ type: "warning", text: "Şirketleşme eksik / belirsiz" }] : []),
    ...(d.legal?.has_key_dependency_risk ? [{ type: "warning", text: "Key dependency riski var" }] : []),
  ];

  const nextSteps = [
    "Intro call (15dk) → problem/çözüm doğrulama",
    "Pitch deck + finansal model talep et",
    "IP/Şirketleşme ve ekip bağımlılığı risklerini netleştir",
  ];

  return {
    freeSignal: match >= 75 ? "Yüksek Uyum" : match >= 60 ? "Uygun" : "İncele",
    proDecision,
    proRecommendation,
    proReasons: reasons,
    nextSteps,
  };
}

function getDetailedRiskAnalysisFromData(d: StartupDetailUI) {
  const match = safeNum(d.matchScore, 0);
  const r = safeNum(d.readiness?.score, 0);

  let risk = 50;
  if (match >= 80) risk -= 10;
  if (r >= 70) risk -= 10;
  if (d.legal?.ip_clear === false) risk += 20;
  if (d.legal?.is_incorporated === false) risk += 15;
  if (d.legal?.has_key_dependency_risk) risk += 15;
  risk = Math.max(0, Math.min(100, risk));

  const categories = [
    {
      name: "Legal / IP",
      score: Math.max(
        0,
        Math.min(100, 50 + (d.legal?.ip_clear === false ? 25 : 0) + (d.legal?.is_incorporated === false ? 20 : 0))
      ),
      level: d.legal?.ip_clear === false || d.legal?.is_incorporated === false ? "Yüksek" : "Orta",
      detail: "Şirketleşme ve IP netliği temel deal-breaker alanıdır.",
      indicators: [
        d.legal?.is_incorporated === true ? "Incorporated" : "Incorporation?",
        d.legal?.ip_clear === true ? "IP clear" : "IP risk",
      ],
    },
    {
      name: "Execution",
      score: Math.max(0, Math.min(100, 45 + (d.legal?.has_key_dependency_risk ? 20 : 0))),
      level: d.legal?.has_key_dependency_risk ? "Orta" : "Düşük",
      detail: "Ekip bağımlılığı / tek kişiye bağlılık riskini kontrol et.",
      indicators: [d.legal?.has_key_dependency_risk ? "Key dependency" : "Team continuity"],
    },
    {
      name: "Readiness",
      score: Math.max(0, Math.min(100, 100 - safeNum(d.readiness?.score, 0))),
      level: safeNum(d.readiness?.score, 0) >= 70 ? "Düşük" : "Orta",
      detail: "Readiness düşükse, veri odası kapsamı ve traction metrikleri zayıf olabilir.",
      indicators: [d.readiness?.label ?? "—"],
    },
  ];

  const dealBreakers = [
    { exists: d.legal?.ip_clear === false, text: "IP belirsiz / riskli" },
    { exists: d.legal?.is_incorporated === false, text: "Şirketleşme eksik" },
    { exists: !!d.legal?.has_key_dependency_risk, text: "Tek kişiye bağımlı ekip riski" },
  ];

  return { overall: risk, categories, dealBreakers };
}

function getDecisionSupportNotesFromData(d: StartupDetailUI) {
  const match = safeNum(d.matchScore, 0);
  const r = safeNum(d.readiness?.score, 0);

  const whyInteresting = [
    match >= 70 ? "Tezinizle yüksek uyum (MatchScore güçlü)" : "Orta uyum; teze göre netleştirme gerekir",
    r >= 60 ? "Readiness yeterli; hızlı DD yapılabilir" : "Readiness düşük; önce veri odası kapsamı güçlenmeli",
  ];

  const investmentConditions = [
    "KPI/traction metriklerinin netleştirilmesi",
    "Cap table + runway + bir sonraki milestone planı",
    d.legal?.ip_clear === false ? "IP netliği sağlanmalı" : "IP doğrulaması yapılmalı",
  ];

  const dealBreakers = [
    d.legal?.ip_clear === false ? "IP riskleri çözülemezse pass" : "IP riskleri doğrulanamazsa pass",
    d.legal?.is_incorporated === false ? "Şirketleşme yapılmadan yatırım ilerlemez" : "Şirketleşme evrakları doğrulanmalı",
  ];

  return { whyInteresting, investmentConditions, dealBreakers };
}

function ChipInput({
  label,
  placeholder,
  value,
  onChange,
  options,
  allowCustom = true,
  helpText,
  addCustomLabel,
}: {
  label: string;
  placeholder?: string;
  value: string[];
  onChange: (next: string[]) => void;
  options: readonly string[];
  allowCustom?: boolean;
  helpText?: string;
  addCustomLabel?: string;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (wrapRef.current && !wrapRef.current.contains(t)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const selected = value || [];
  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    const base = options
      .filter((o) => !selected.some((s) => s.toLowerCase() === o.toLowerCase()))
      .filter((o) => (qq ? o.toLowerCase().includes(qq) : true))
      .slice(0, 10);
    return base;
  }, [q, options, selected]);

  const add = (raw: string) => {
    const v = String(raw ?? "").trim();
    if (!v) return;
    const next = uniqNorm([...selected, v]);
    onChange(next);
    setQ("");
    setOpen(false);
  };

  const remove = (raw: string) => {
    const key = String(raw).toLowerCase().trim();
    const next = (selected || []).filter((s) => s.toLowerCase().trim() !== key);
    onChange(next);
  };

  const canAddCustom =
    allowCustom &&
    q.trim().length >= 2 &&
    !selected.some((s) => s.toLowerCase() === q.trim().toLowerCase());

  return (
    <div ref={wrapRef}>
      <label className="text-xs text-gray-400">{label}</label>

      <div className="mt-1 rounded-xl border border-white/10 bg-[#0f172a] px-3 py-2">
        <div className="flex flex-wrap gap-2">
          {selected.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-1 text-xs text-gray-200"
            >
              {s}
              <button
                type="button"
                onClick={() => remove(s)}
                className="text-gray-400 hover:text-white"
                aria-label="Remove"
              >
                ✕
              </button>
            </span>
          ))}

          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (filtered[0]) add(filtered[0]);
                else if (canAddCustom) add(q.trim());
              }
              if (e.key === "Backspace" && !q && selected.length) {
                remove(selected[selected.length - 1]);
              }
            }}
            className="min-w-[180px] flex-1 bg-transparent text-sm text-white outline-none placeholder:text-gray-500 py-1"
            placeholder={placeholder}
          />
        </div>

        {open && (filtered.length > 0 || canAddCustom) && (
          <div className="mt-2 rounded-xl border border-white/10 bg-[#0b1222] overflow-hidden">
            {filtered.map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => add(o)}
                className="w-full text-left px-3 py-2 text-sm text-gray-200 hover:bg-white/5"
              >
                {o}
              </button>
            ))}

            {canAddCustom && (
              <button
                type="button"
                onClick={() => add(q.trim())}
                className="w-full text-left px-3 py-2 text-sm text-emerald-200 hover:bg-white/5 border-t border-white/10"
              >
                “{q.trim()}” {addCustomLabel ?? "Add"}
              </button>
            )}
          </div>
        )}
      </div>

      {helpText ? <div className="mt-1 text-[11px] text-gray-500">{helpText}</div> : null}
    </div>
  );
}

export default function InvestorOverview() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation("common");

  const [isPro, setIsPro] = useState(false);
  const [showProModal, setShowProModal] = useState(false);

  const [selectedSector, setSelectedSector] = useState("all");
  const [selectedStage, setSelectedStage] = useState("all");
  const [selectedRange, setSelectedRange] = useState("all");

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showProfileSettingsModal, setShowProfileSettingsModal] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [msgOpen, setMsgOpen] = useState(false);

  const notifWrapRef = useRef<HTMLDivElement | null>(null);
  const msgWrapRef = useRef<HTMLDivElement | null>(null);
  const settingsWrapRef = useRef<HTMLDivElement | null>(null);

  const [showMessageDialog, setShowMessageDialog] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<MessageUI | null>(null);

  const [showMeetingDialog, setShowMeetingDialog] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<MeetingUI | null>(null);

  const [showStartupDetailDialog, setShowStartupDetailDialog] = useState(false);
  const [selectedStartup, setSelectedStartup] = useState<StartupDetailUI | null>(null);

  const [startupDetailLoading, setStartupDetailLoading] = useState(false);
  const [startupDetailError, setStartupDetailError] = useState<string | null>(null);
  const [authUserIdState, setAuthUserIdState] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [profileIdState, setProfileIdState] = useState<string>("");

  const [profileSettingsPage, setProfileSettingsPage] = useState<"profile" | "security">("profile");

  const [investorProfile, setInvestorProfile] = useState<{
    initials: string;
    fullName: string;
    title?: string;
    firm?: string;
    email?: string;
    activeInvestments?: number;
  } | null>(null);

  const [investorSettings, setInvestorSettings] = useState<{
    firm_name: string;
    thesis: string;
    ticket_min: number | null;
    ticket_max: number | null;
    preferred_stages: string[];   // UI labels
    preferred_sectors: string[];  // UI labels
    geo_focus: string;            // UI labels comma string
    licenses: string[];           // UI labels
    mandate_type: string;         // UI label
    aum_band: string;             // UI label
  }>({
    firm_name: "",
    thesis: "",
    ticket_min: null,
    ticket_max: null,
    preferred_stages: [],
    preferred_sectors: [],
    geo_focus: "",
    licenses: [],
    mandate_type: "",
    aum_band: "",
  });

  const [messages, setMessages] = useState<MessageUI[]>([]);
  const [upcomingMeetings, setUpcomingMeetings] = useState<MeetingUI[]>([]);
  const [portfolioStats, setPortfolioStats] = useState<{ active: number; reviewing: number; completed: number }>({
    active: 0,
    reviewing: 0,
    completed: 0,
  });

  const [investorProfileScore, setInvestorProfileScore] = useState(0);

  const [topMatches, setTopMatches] = useState<TopMatchRow[]>([]);
  const [loadingTop, setLoadingTop] = useState(false);
  const [recomputeLoading, setRecomputeLoading] = useState(false);

  const topSectors = useMemo(() => {
    return Array.from(new Set(topMatches.map((m) => (m.sector ?? "").trim()).filter(Boolean)));
  }, [topMatches]);

  const topStages = useMemo(() => {
    return Array.from(new Set(topMatches.map((m) => (m.stage ?? "").trim()).filter(Boolean)));
  }, [topMatches]);

  const filteredTopMatches = useMemo(() => {
    return topMatches.filter((m) => {
      const okSector = selectedSector === "all" ? true : (m.sector ?? "") === selectedSector;
      const okStage = selectedStage === "all" ? true : (m.stage ?? "") === selectedStage;
      const okRange = selectedRange === "all" ? true : true;
      return okSector && okStage && okRange;
    });
  }, [topMatches, selectedSector, selectedStage, selectedRange]);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (notifOpen && notifWrapRef.current && !notifWrapRef.current.contains(t)) setNotifOpen(false);
      if (msgOpen && msgWrapRef.current && !msgWrapRef.current.contains(t)) setMsgOpen(false);
      if (settingsOpen && settingsWrapRef.current && !settingsWrapRef.current.contains(t)) setSettingsOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [notifOpen, msgOpen, settingsOpen]);

  const handleOpenMessage = (m: MessageUI) => {
    setSelectedMessage(m);
    setShowMessageDialog(true);
  };

  const loadTopMatches = async (investorUserId: string) => {
    if (!investorUserId) {
      setTopMatches([]);
      return;
    }

    setLoadingTop(true);
    try {
      const { data: rpcData, error } = await supabase.rpc("svx_get_top_matches_for_investor", {
        p_investor_id: investorUserId,
        p_limit: 5,
      });
      if (error) throw error;

      const rows = Array.isArray(rpcData) ? rpcData : [];
      console.log("TOP MATCH RPC RAW:", rows);
      console.log("TOP MATCH RPC FIRST ROW:", rows?.[0]);

      const merged: TopMatchRow[] = rows.map((r: any) => ({
          startup_id: String(r?.startup_id ?? ""),
          match_score: safeNum(r?.match_score, 0),

          name: String(r?.name ?? "Startup"),
          one_liner: r?.one_liner ?? null,
          sector: r?.sector ?? null,
          stage: r?.stage ?? null,
          location: r?.location ?? null,

          readiness_score: r?.readiness_score == null ? null : safeNum(r.readiness_score, 0),
          readiness_label: r?.readiness_label ?? null,

          overall_confidence:
            r?.overall_confidence == null ? null : safeNum(r.overall_confidence, 0),

          has_key_dependency_risk:
            r?.has_key_dependency_risk == null ? null : Boolean(r.has_key_dependency_risk),
          is_incorporated:
            r?.is_incorporated == null ? null : Boolean(r.is_incorporated),
          ip_clear:
            r?.ip_clear == null ? null : Boolean(r.ip_clear),

          match_status: typeof r?.match_status === "string" ? r.match_status : "new",
          updated_at: r?.updated_at ?? null,
          why_matched: Array.isArray(r?.why_matched)
            ? r.why_matched.map((x: any) => String(x)).filter(Boolean)
            : null,

          xai:
            r?.xai && typeof r.xai === "object"
              ? {
                  details:
                    r.xai?.details && typeof r.xai.details === "object"
                      ? {
                          readiness:
                            r.xai.details.readiness == null ? null : safeNum(r.xai.details.readiness, 0),
                          traction:
                            r.xai.details.traction == null ? null : safeNum(r.xai.details.traction, 0),
                          sector_fit:
                            r.xai.details.sector_fit == null ? null : safeNum(r.xai.details.sector_fit, 0),
                          founder_team:
                            r.xai.details.founder_team == null ? null : safeNum(r.xai.details.founder_team, 0),
                          ask_fit:
                            r.xai.details.ask_fit == null ? null : safeNum(r.xai.details.ask_fit, 0),
                          deal_structure:
                            r.xai.details.deal_structure == null ? null : safeNum(r.xai.details.deal_structure, 0),
                        }
                      : null,
                }
              : null,
        }));

      setTopMatches(merged.filter((x) => x.startup_id));
    } catch (e: any) {
      console.error("loadTopMatches error:", e);
      toast.error(e?.message ?? "Top match feed yüklenemedi");
      setTopMatches([]);
    } finally {
      setLoadingTop(false);
    }
  };

  const recomputeNow = async () => {
    if (!authUserIdState) {
      toast.error("Auth user bulunamadı.");
      return;
    }

    setRecomputeLoading(true);
    try {
      const { error } = await supabase.rpc("svx_recompute_matches_for_investor", {
        p_investor_id: authUserIdState,
      });
      if (error) throw error;

      toast.success("AI matches güncellendi ✓");
      await loadTopMatches(authUserIdState);
    } catch (e: any) {
      console.error("recomputeNow error:", e);
      toast.error(e?.message ?? "Recompute başarısız");
    } finally {
      setRecomputeLoading(false);
    }
  };

  const openStartupDetailFromTopMatch = async (m: TopMatchRow) => {
    if (!m?.startup_id) return;

    setStartupDetailError(null);

    if (!isPro) {
      const highlights = buildHighlightsFromTopMatch(m);
      setSelectedStartup({
      id: m.startup_id,
      companyName: m.name ?? "Startup",
      founderName: "Founder",
      founderTitle: "CEO & Founder",
      sector: m.sector ?? "—",
      stage: m.stage ?? "—",
      location: m.location ?? "—",
      description: m.one_liner ?? "",
      one_liner: m.one_liner ?? null,
      highlights,
      investmentRange: "",
      rangeKey: "all",
      metrics: { risk: 0, team: 0, marketFit: 0 },

      matchScore: safeNum(m.match_score, 0),
      match_status: m.match_status ?? "new",
      status: m.match_status ?? "new",

      readiness: {
        score: m.readiness_score ?? null,
        label: m.readiness_label ?? null,
      },

      confidencePct:
        m.overall_confidence == null
          ? null
          : Math.round(m.overall_confidence <= 1 ? m.overall_confidence * 100 : m.overall_confidence),

      overall_confidence: m.overall_confidence ?? null,
      confidence: m.overall_confidence ?? null,

      legal: {
        is_incorporated: m.is_incorporated ?? null,
        ip_clear: m.ip_clear ?? null,
        has_key_dependency_risk: m.has_key_dependency_risk ?? null,
      },

      xai: m.xai ?? null,
      readiness_score:
        m.xai?.details?.readiness == null ? m.readiness_score ?? null : safeNum(m.xai.details.readiness, 0),
      traction_score:
        m.xai?.details?.traction == null ? null : safeNum(m.xai.details.traction, 0),
      sector_fit_score:
        m.xai?.details?.sector_fit == null ? null : safeNum(m.xai.details.sector_fit, 0),
      founder_team_score:
        m.xai?.details?.founder_team == null ? null : safeNum(m.xai.details.founder_team, 0),
      ask_fit_score:
        m.xai?.details?.ask_fit == null ? null : safeNum(m.xai.details.ask_fit, 0),
      deal_structure_score:
        m.xai?.details?.deal_structure == null ? null : safeNum(m.xai.details.deal_structure, 0),
    });
      setShowStartupDetailDialog(true);
      return;
    }

    setStartupDetailLoading(true);

    try {
      const sRes = await supabase
        .from("startups")
        .select("id, name, sector, stage, location, description, one_liner")
        .eq("id", m.startup_id)
        .single();
      if (sRes.error) throw sRes.error;

      const rRes = await supabase
        .from("startup_preseed_readiness")
        .select("startup_id, readiness_score, readiness_label, updated_at")
        .eq("startup_id", m.startup_id)
        .maybeSingle();
      if (rRes.error) throw rRes.error;

      const lRes = await supabase
        .from("startup_legal_risk")
        .select("startup_id, is_incorporated, ip_clear, has_key_dependency_risk")
        .eq("startup_id", m.startup_id)
        .maybeSingle();
      if (lRes.error) throw lRes.error;

      const s = sRes.data as StartupDetailDB;
      const rr = (rRes.data as StartupReadinessDB | null) ?? null;
      const lr = (lRes.data as StartupLegalRiskDB | null) ?? null;

      const confidencePct =
        m.overall_confidence === null
          ? null
          : Math.round(m.overall_confidence <= 1 ? m.overall_confidence * 100 : m.overall_confidence);

      const detail: StartupDetailUI = {
        id: s.id,
        companyName: s.name ?? m.name ?? "Startup",
        founderName: "Founder",
        founderTitle: "CEO & Founder",
        sector: s.sector ?? m.sector ?? "—",
        stage: s.stage ?? m.stage ?? "—",
        location: s.location ?? m.location ?? "—",
        description: s.description ?? s.one_liner ?? m.one_liner ?? "",
        one_liner: s.one_liner ?? m.one_liner ?? null,
        highlights: buildHighlightsFromTopMatch(m),
        investmentRange: "",
        rangeKey: "all",
        metrics: { risk: 0, team: 0, marketFit: 0 },

        readiness: rr
          ? {
              score: rr.readiness_score ?? null,
              label: rr.readiness_label ?? null,
              updated_at: rr.updated_at ?? null,
            }
          : {
              score: m.readiness_score ?? null,
              label: m.readiness_label ?? null,
            },

        confidencePct,
        overall_confidence: m.overall_confidence ?? null,
        confidence: m.overall_confidence ?? null,

        legal: {
          is_incorporated: lr?.is_incorporated ?? m.is_incorporated ?? null,
          ip_clear: lr?.ip_clear ?? m.ip_clear ?? null,
          has_key_dependency_risk: lr?.has_key_dependency_risk ?? m.has_key_dependency_risk ?? null,
        },

        matchScore: safeNum(m.match_score, 0),
        match_status: m.match_status ?? "new",
        status: m.match_status ?? "new",

        xai: m.xai ?? null,

        readiness_score:
          m.xai?.details?.readiness == null
            ? rr?.readiness_score ?? m.readiness_score ?? null
            : safeNum(m.xai.details.readiness, 0),

        traction_score:
          m.xai?.details?.traction == null ? null : safeNum(m.xai.details.traction, 0),

        sector_fit_score:
          m.xai?.details?.sector_fit == null ? null : safeNum(m.xai.details.sector_fit, 0),

        founder_team_score:
          m.xai?.details?.founder_team == null ? null : safeNum(m.xai.details.founder_team, 0),

        ask_fit_score:
          m.xai?.details?.ask_fit == null ? null : safeNum(m.xai.details.ask_fit, 0),

        deal_structure_score:
          m.xai?.details?.deal_structure == null ? null : safeNum(m.xai.details.deal_structure, 0),
      };

      setSelectedStartup(detail);
      setShowStartupDetailDialog(true);
    } catch (e: any) {
      console.error(e);
      setStartupDetailError(e?.message ?? "Startup detayı yüklenemedi");
      setShowStartupDetailDialog(true);
    } finally {
      setStartupDetailLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    async function fetchAll() {
      setLoading(true);
      setDataError(null);

      try {
        const {
          data: { user },
          error: authErr,
        } = await supabase.auth.getUser();

        if (authErr) throw authErr;
        if (!user) throw new Error("No auth user. Please login.");

        const userId = user.id;
        if (mounted) setAuthUserIdState(userId);

        // PROFILE
        let profileRow: any = null;

        for (let i = 0; i < 3; i++) {
          const { data, error } = await supabase
            .from("profiles")
            .select("id, user_id, full_name, email, role, is_pro")
            .eq("user_id", userId)
            .maybeSingle();

          if (error) throw error;
          if (data?.id) {
            profileRow = data;
            break;
          }

          await new Promise((r) => setTimeout(r, 450));
        }

        if (!profileRow?.id) {
          const { data: created, error: createErr } = await supabase
            .from("profiles")
            .insert({
              user_id: userId,
              email: user.email,
              role: user.user_metadata?.role ?? "investor",
              full_name: user.user_metadata?.full_name ?? null,
              is_pro: false,
            })
            .select()
            .single();

          if (createErr) throw createErr;
          profileRow = created;
        }

        if (!mounted) return;
        await loadTopMatches(userId);

        // investor_profiles -> auth uid bazlı
        const investorKey = userId;

        const investorSelect =
          "investor_id, firm_name, thesis, ticket_min, ticket_max, preferred_stages, preferred_sectors, geo_focus, profile_score, licenses, mandate_type, aum_band";

        let investorRow: any = null;

        {
          const { data, error: investorErr } = await supabase
            .from("investor_profiles")
            .select(investorSelect)
            .eq("investor_id", investorKey)
            .maybeSingle();

          if (investorErr) throw investorErr;
          investorRow = data ?? null;
        }

        if (!investorRow?.investor_id) {
          const { data: up, error: upErr } = await supabase
            .from("investor_profiles")
            .upsert(
              {
                investor_id: investorKey,
                firm_name: null,
                thesis: null,
                ticket_min: null,
                ticket_max: null,
                preferred_stages: [],
                preferred_sectors: [],
                geo_focus: [],
                licenses: [],
                mandate_type: null,
                aum_band: null,
                profile_score: 0,
              },
              { onConflict: "investor_id" }
            )
            .select(investorSelect)
            .single();

          if (upErr) throw upErr;
          investorRow = up;
        }

        if (!mounted) return;

        const preferredStagesCanonical = canonicalizeMany(investorRow?.preferred_stages, stageMap);
        const preferredSectorsCanonical = canonicalizeMany(investorRow?.preferred_sectors, sectorMap);
        const geoCanonical = canonicalizeMany(investorRow?.geo_focus, geoMap);
        const licensesCanonical = canonicalizeMany(investorRow?.licenses, licenseMap);

        const preferredStagesUi = labelsFromCanonical(preferredStagesCanonical, stageMap);
        const preferredSectorsUi = labelsFromCanonical(preferredSectorsCanonical, sectorMap);
        const geoUi = labelsFromCanonical(geoCanonical, geoMap);
        const licensesUi = labelsFromCanonical(licensesCanonical, licenseMap);

        setInvestorSettings({
          firm_name: investorRow?.firm_name && investorRow.firm_name !== "EMPTY" ? investorRow.firm_name : "",
          thesis: investorRow?.thesis ?? "",
          ticket_min:
            investorRow?.ticket_min !== null && investorRow?.ticket_min !== undefined
              ? Number(investorRow.ticket_min)
              : null,
          ticket_max:
            investorRow?.ticket_max !== null && investorRow?.ticket_max !== undefined
              ? Number(investorRow.ticket_max)
              : null,
          preferred_stages: preferredStagesUi,
          preferred_sectors: preferredSectorsUi,
          geo_focus: geoUi.join(", "),
          licenses: licensesUi,
          mandate_type: investorRow?.mandate_type
            ? (mandateMap.byValue.get(String(investorRow.mandate_type)) ?? String(investorRow.mandate_type))
            : "",
          aum_band: investorRow?.aum_band
            ? (aumMap.byValue.get(String(investorRow.aum_band)) ?? String(investorRow.aum_band))
            : "",
        });

        const profileScore = computeInvestorProfileScore({
          firm_name: investorRow?.firm_name,
          thesis: investorRow?.thesis,
          ticket_min:
            investorRow?.ticket_min !== null && investorRow?.ticket_min !== undefined
              ? Number(investorRow.ticket_min)
              : null,
          ticket_max:
            investorRow?.ticket_max !== null && investorRow?.ticket_max !== undefined
              ? Number(investorRow.ticket_max)
              : null,
          preferred_sectors: canonicalizeMany(investorRow?.preferred_sectors, sectorMap),
          preferred_stages: canonicalizeMany(investorRow?.preferred_stages, stageMap),
          geo_focus: canonicalizeMany(investorRow?.geo_focus, geoMap),
          licenses: canonicalizeMany(investorRow?.licenses, licenseMap),
          mandate_type: canonicalizeOne(investorRow?.mandate_type, mandateMap) || null,
          aum_band: canonicalizeOne(investorRow?.aum_band, aumMap) || null,
        });

        setInvestorProfileScore(profileScore);

        const fullNameRaw = profileRow?.full_name ?? "Yatırımcı";
        const fullName = typeof fullNameRaw === "string" ? fullNameRaw : String(fullNameRaw);

        const initials =
          fullName
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((w) => (w[0] ? w[0].toUpperCase() : ""))
            .join("") || "SV";

        const email = (profileRow?.email ?? user.email ?? "").toString();

        setInvestorProfile({
          initials,
          fullName,
          title: "Yatırımcı",
          firm: investorRow?.firm_name && investorRow?.firm_name !== "EMPTY" ? investorRow.firm_name : "",
          email,
          activeInvestments: 0,
        });

        setIsPro(!!profileRow?.is_pro);

        // matches -> auth uid
        {
          const matchesRes = await supabase
            .from("matches")
            .select("id, startup_id, investor_id, status, created_at")
            .eq("investor_id", userId)
            .order("created_at", { ascending: false })
            .limit(100);

          if (matchesRes.error) throw matchesRes.error;

          const matchRows = matchesRes.data ?? [];

          const stats = { active: 0, reviewing: 0, completed: 0 };

          for (const r of matchRows) {
            const st = String(r.status ?? "").toLowerCase();

            if (st === "active" || st === "invested") stats.active += 1;
            else if (st === "reviewing" || st === "in_review" || st === "saved" || st === "contacted" || st === "meeting_requested") stats.reviewing += 1;
            else if (st === "completed" || st === "rejected" || st === "passed") stats.completed += 1;
            else stats.reviewing += 1;
          }

          if (mounted) {
            setPortfolioStats(stats);
          }
        }

        // messages -> auth uid
        {
          type MsgRow = {
            id: string;
            startup_id: string | null;
            sender_id: string | null;
            receiver_id: string | null;
            body: string | null;
            read_at: string | null;
            created_at: string | null;
          };

          const msgRes = await supabase
            .from("messages")
            .select("id, startup_id, sender_id, receiver_id, body, read_at, created_at")
            .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
            .order("created_at", { ascending: false })
            .limit(6);

          if (msgRes.error) throw msgRes.error;

          const msgRows = (msgRes.data ?? []) as MsgRow[];
          const msgStartupIds = Array.from(new Set(msgRows.map((m) => m.startup_id).filter(Boolean))) as string[];

          let msgStartupMap: Record<string, any> = {};
          if (msgStartupIds.length > 0) {
            const sRes = await supabase.from("startups").select("id, name, sector").in("id", msgStartupIds);
            if (sRes.error) throw sRes.error;

            msgStartupMap = (sRes.data ?? []).reduce((acc: any, s: any) => {
              acc[s.id] = s;
              return acc;
            }, {});
          }

          const messagesUI = msgRows.map((m) => {
            const s = m.startup_id ? msgStartupMap[m.startup_id] : null;
            return {
              id: m.id,
              companyName: s?.name ?? "Startup",
              founderName: "",
              sector: s?.sector ?? "",
              message: m.body ?? "",
              time: formatTimeAgo(m.created_at),
              unread: !m.read_at,
            } as MessageUI;
          });

          if (mounted) setMessages(messagesUI);
        }

        // meetings -> auth uid
        {
          type MeetRow = {
            id: string;
            startup_id: string | null;
            requester_id: string | null;
            participant_id: string | null;
            status: string | null;
            scheduled_at: string | null;
            duration_min: number | null;
            meeting_link: string | null;
            note: string | null;
          };

          const meetRes = await supabase
            .from("meetings")
            .select("id, startup_id, requester_id, participant_id, status, scheduled_at, duration_min, meeting_link, note")
            .or(`requester_id.eq.${userId},participant_id.eq.${userId}`)
            .order("scheduled_at", { ascending: true })
            .limit(6);

          if (meetRes.error) throw meetRes.error;

          const meetRows = (meetRes.data ?? []) as MeetRow[];
          const meetingsUI: MeetingUI[] = meetRows.map((mt) => {
            const dt = mt.scheduled_at ? new Date(mt.scheduled_at) : new Date();

            const date = dt.toLocaleDateString("tr-TR", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            });

            const time = dt.toLocaleTimeString("tr-TR", {
              hour: "2-digit",
              minute: "2-digit",
            });

            const normalizedStatus =
              String(mt.status ?? "").toLowerCase() === "confirmed" ? "confirmed" : "pending";

            return {
              id: mt.id,
              type: mt.note?.trim() ? mt.note : "Toplantı",
              companyName: "",
              founderName: "",
              date,
              time,
              meetingType: "Video",
              status: normalizedStatus,
              meetingLink: mt.meeting_link ?? null,
              location: null,
            };
          });

          if (mounted) setUpcomingMeetings(meetingsUI);
        }

        if (!mounted) return;

        
        

        await loadTopMatches(userId);
      } catch (e: any) {
        console.error("FETCHALL ERROR:", e);
        console.error("STACK:", e?.stack);
        if (mounted) setDataError(e?.message ?? "Data load failed");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchAll();

    return () => {
      mounted = false;
    };
  }, []);

  const handleUpgradeToPro = async () => {
    setIsPro(true);
    setShowProModal(false);
    toast.success("Pro üyeliğe yükseltildiniz!");
  };

  const handleGoToInvestorProCheckout = () => {
    setShowProModal(false);
    navigate("/billing/checkout?plan=investor_pro_beta&role=investor");
  };

  const testUpdateMatch = async () => {
    try {
      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (authErr) throw authErr;
      if (!authData?.user) throw new Error("No auth user (login ol).");

      const matchId = "3b634db1-5e9a-4fd6-b2b1-a993abefb759";

      const { data, error } = await supabase
        .from("matches")
        .update({ status: "contacted" })
        .eq("id", matchId)
        .select("*")
        .single();
      if (error) throw error;

      toast.success(`Match updated ✅ status=${(data as any).status}`);
    } catch (e: any) {
      console.error("UPDATE FAILED:", e);
      toast.error(e?.message ?? "Update failed");
    }
  };

  const handleViewScoreDetails = () => {
    if (!isPro) {
      setShowProModal(true);
      return;
    }
    toast.info("Detay skor alanı MatchScore™ modal içinde gösteriliyor.");
  };

  const handleEditProfile = () => {
    setShowProfileSettingsModal(true);
    setSettingsOpen(false);
    setNotifOpen(false);
    setMsgOpen(false);
  };

  const handleSaveProfileSettings = async () => {
    try {
      if (!authUserIdState) {
        toast.error("Auth user bulunamadı. Lütfen sayfayı yenileyin.");
        return;
      }

      const preferredStagesCanonical = canonicalFromLabels(
        Array.isArray(investorSettings.preferred_stages) ? investorSettings.preferred_stages : [],
        stageMap
      );

      const preferredSectorsCanonical = canonicalFromLabels(
        Array.isArray(investorSettings.preferred_sectors) ? investorSettings.preferred_sectors : [],
        sectorMap
      );

      const geoCanonical = canonicalFromLabels(parseGeoToArray(investorSettings.geo_focus), geoMap);

      const licensesCanonical = canonicalFromLabels(
        Array.isArray(investorSettings.licenses) ? investorSettings.licenses : [],
        licenseMap
      );

      const mandateCanonical = canonicalizeOne(investorSettings.mandate_type, mandateMap) || null;
      const aumCanonical = canonicalizeOne(investorSettings.aum_band, aumMap) || null;

      const payload = {
        investor_id: authUserIdState,
        firm_name: investorSettings.firm_name?.trim() || null,
        thesis: investorSettings.thesis?.trim() || null,
        ticket_min:
          typeof investorSettings.ticket_min === "number" && Number.isFinite(investorSettings.ticket_min)
            ? investorSettings.ticket_min
            : null,
        ticket_max:
          typeof investorSettings.ticket_max === "number" && Number.isFinite(investorSettings.ticket_max)
            ? investorSettings.ticket_max
            : null,
        preferred_stages: preferredStagesCanonical,
        preferred_sectors: preferredSectorsCanonical,
        geo_focus: geoCanonical,
        licenses: licensesCanonical,
        mandate_type: mandateCanonical,
        aum_band: aumCanonical,
      };

      if (payload.ticket_min !== null && payload.ticket_max !== null && payload.ticket_min > payload.ticket_max) {
        toast.error("Ticket Min, Ticket Max'ten büyük olamaz.");
        return;
      }

      const newScore = computeInvestorProfileScore({
        firm_name: payload.firm_name,
        thesis: payload.thesis,
        ticket_min: payload.ticket_min,
        ticket_max: payload.ticket_max,
        preferred_sectors: payload.preferred_sectors,
        preferred_stages: payload.preferred_stages,
        geo_focus: payload.geo_focus,
        licenses: payload.licenses,
        mandate_type: payload.mandate_type,
        aum_band: payload.aum_band,
      });

      const { data: savedRow, error: upErr } = await supabase
        .from("investor_profiles")
        .upsert(
          { ...payload, profile_score: newScore },
          { onConflict: "investor_id" }
        )
        .select(
          "investor_id, profile_score, firm_name, preferred_stages, preferred_sectors, geo_focus, licenses, mandate_type, aum_band"
        )
        .single();

      if (upErr) throw upErr;

      setInvestorProfileScore((savedRow as any)?.profile_score ?? newScore);

      setInvestorProfile((prev) =>
        prev
          ? {
              ...prev,
              firm: (savedRow as any)?.firm_name
                ? String((savedRow as any).firm_name)
                : payload.firm_name
                ? String(payload.firm_name)
                : prev.firm,
            }
          : prev
      );

      setInvestorSettings((prev) => ({
        ...prev,
        preferred_stages: labelsFromCanonical(
          Array.isArray((savedRow as any)?.preferred_stages)
            ? (savedRow as any).preferred_stages
            : payload.preferred_stages,
          stageMap
        ),
        preferred_sectors: labelsFromCanonical(
          Array.isArray((savedRow as any)?.preferred_sectors)
            ? (savedRow as any).preferred_sectors
            : payload.preferred_sectors,
          sectorMap
        ),
        geo_focus: labelsFromCanonical(
          Array.isArray((savedRow as any)?.geo_focus)
            ? (savedRow as any).geo_focus
            : payload.geo_focus,
          geoMap
        ).join(", "),
        licenses: labelsFromCanonical(
          Array.isArray((savedRow as any)?.licenses)
            ? (savedRow as any).licenses
            : payload.licenses,
          licenseMap
        ),
        mandate_type:
          (savedRow as any)?.mandate_type
            ? (mandateMap.byValue.get(String((savedRow as any).mandate_type)) ??
              String((savedRow as any).mandate_type))
            : "",
        aum_band:
          (savedRow as any)?.aum_band
            ? (aumMap.byValue.get(String((savedRow as any).aum_band)) ??
              String((savedRow as any).aum_band))
            : "",
      }));

      toast.success(`Profil ayarları kaydedildi (Score: ${(savedRow as any)?.profile_score ?? newScore})`);
      setShowProfileSettingsModal(false);

      await loadTopMatches(authUserIdState);
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message ?? "Kaydetme basarisiz");
    }
  };

  const handleLogout = async () => {
    setSettingsOpen(false);
    try {
      await supabase.auth.signOut();
    } catch {}
    navigate("/investor/login");
  };

  const handleReplyMessage = () => {
    toast.success("Mesaj gönderildi");
    setShowMessageDialog(false);
  };

  const handleViewMeeting = (meeting: MeetingUI) => {
    setSelectedMeeting(meeting);
    setShowMeetingDialog(true);
  };

  const handleJoinMeeting = (meeting: MeetingUI) => {
    if (!meeting.meetingLink) return;
    toast.info(`${meeting.meetingLink} adresine yönlendiriliyorsunuz...`);
    window.open(meeting.meetingLink, "_blank");
  };

  const updateMatchStatus = async (startupId: string, nextStatus: MatchStatus) => {
    if (!authUserIdState) {
      toast.error("Auth user bulunamadı.");
      return false;
    }

    try {
      const { data, error } = await supabase
        .from("matches")
        .update({ status: nextStatus })
        .eq("investor_id", authUserIdState)
        .eq("startup_id", startupId)
        .select("id, status")
        .limit(1);

      if (error) throw error;

      if (!Array.isArray(data) || data.length === 0) {
        toast.error("Bu startup için eşleşme kaydı bulunamadı.");
        return false;
      }

      setSelectedStartup((prev) =>
        prev && prev.id === startupId
          ? {
              ...prev,
              match_status: nextStatus,
              status: nextStatus,
            }
          : prev
      );

      setTopMatches((prev) =>
        prev.map((item) =>
          item.startup_id === startupId
            ? {
                ...item,
                match_status: nextStatus,
              }
            : item
        )
      );

      await loadTopMatches(authUserIdState);
      return true;
    } catch (e: any) {
      console.error("updateMatchStatus error:", e);
      toast.error(e?.message ?? "Match durumu güncellenemedi");
      return false;
    }
  };

  const handleSaveMatch = async (startupId: string) => {
    const ok = await updateMatchStatus(startupId, "saved");
    if (ok) toast.success("Eşleşme kaydedildi");
  };

  const handleContactMatch = async (startupId: string) => {
    const ok = await updateMatchStatus(startupId, "contacted");
    if (ok) toast.success("Durum: iletişime geçildi");
  };

  const handleRequestMeetingMatch = async (startupId: string) => {
    const ok = await updateMatchStatus(startupId, "meeting_requested");
    if (ok) toast.success("Toplantı talebi gönderildi");
  };

  const handlePassMatch = async (startupId: string) => {
    const ok = await updateMatchStatus(startupId, "passed");
    if (ok) toast.success("Startup pas geçildi");
  };

  const handleRequestMeeting = async (startup: StartupUI | null) => {
      if (!startup) return;
      await handleRequestMeetingMatch(startup.id);
    };

  const handleSaveToWatchlist = async (startup: StartupUI | null) => {
      if (!startup) return;
      await handleSaveMatch(startup.id);
    };

  const notifications = [
    { title: "Pitch Deck görüntülendi", meta: "INV-A472 • 2 saat önce" },
    { title: "Toplantı isteği geldi", meta: "INV-B8K3 • 5 saat önce" },
    { title: "Financial Model indirildi", meta: "INV-C1M9 • 1 gün önce" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0f1e] via-[#0f1629] to-[#0a0f1e]">
      {/* Top Navigation */}
      <div className="border-b border-gray-800/50 bg-[#0f1629]/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <Link to="/" className="flex items-center gap-2">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-green-500 to-yellow-500 flex items-center justify-center">
                  <DollarSign className="h-6 w-6 text-white" />
                </div>
                <span className="text-xl text-white">ScaleVestX</span>
              </Link>

              <Badge className="bg-green-500/20 text-green-300 border-green-500/30">Yatırımcı</Badge>

              {!isPro ? (
                <Badge className="bg-white/5 text-gray-200 border border-white/10">Free Plan</Badge>
              ) : (
                <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                  <Crown className="h-3 w-3 mr-1" />
                  Pro
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => i18n.changeLanguage("tr")}
                className={`h-10 px-3 rounded-xl border text-sm transition ${
                  i18n.language?.startsWith("tr")
                    ? "bg-white/10 border-white/20 text-white"
                    : "bg-white/5 border-white/10 text-gray-200 hover:bg-white/10 hover:text-white"
                }`}
              >
                TR
              </button>

              <button
                type="button"
                onClick={() => i18n.changeLanguage("en")}
                className={`h-10 px-3 rounded-xl border text-sm transition ${
                  i18n.language?.startsWith("en")
                    ? "bg-white/10 border-white/20 text-white"
                    : "bg-white/5 border-white/10 text-gray-200 hover:bg-white/10 hover:text-white"
                }`}
              >
                EN
              </button>
            </div>

            <div className="flex items-center gap-3">
              {/* Messages */}
              <div ref={msgWrapRef} className="relative">
                <Button
                  type="button"
                  onClick={() => {
                    setMsgOpen((v) => !v);
                    setNotifOpen(false);
                    setSettingsOpen(false);
                  }}
                  className={`h-10 w-10 rounded-xl border border-white/10 bg-white/5 text-gray-200 hover:bg-white/10 hover:text-white p-0 ${
                    msgOpen ? "ring-2 ring-blue-500/30 bg-blue-500/10" : ""
                  }`}
                >
                  <MessageSquare className="h-5 w-5" />
                </Button>

                {msgOpen && (
                  <div className="absolute right-0 mt-3 w-[420px] rounded-2xl border border-white/10 bg-[#0b1222]/95 backdrop-blur-xl shadow-2xl overflow-hidden">
                    <div className="px-5 py-4 flex items-center justify-between border-b border-white/10">
                      <div className="text-white font-semibold">Mesajlar</div>
                      <button type="button" onClick={() => setMsgOpen(false)} className="text-xs text-gray-300 hover:text-white">
                        Kapat
                      </button>
                    </div>

                    <div className="p-4 space-y-3 max-h-[340px] overflow-auto">
                      {messages.length === 0 ? (
                        <div className="text-sm text-gray-400">Henüz mesaj yok.</div>
                      ) : (
                        messages.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setMsgOpen(false);
                              handleOpenMessage(m);
                            }}
                            className={`w-full text-left rounded-xl border p-4 transition ${
                              m.unread ? "border-green-500/40 bg-green-500/10" : "border-white/10 bg-white/5 hover:bg-white/10"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <div className="text-sm text-white font-medium">{m.companyName}</div>
                                <div className="text-xs text-gray-400 mt-1 line-clamp-2">{m.message}</div>
                              </div>
                              <div className="text-xs text-gray-400">{m.time}</div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>

                    <div className="p-4 border-t border-white/10">
                      <Button
                        type="button"
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl"
                        onClick={() => {
                          setMsgOpen(false);
                          toast.info("Mesajlar sayfasına yönlendirme (TODO)");
                        }}
                      >
                        Tümünü Gör
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Notifications */}
              <div ref={notifWrapRef} className="relative">
                <Button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setMsgOpen(false);
                    setSettingsOpen(false);
                  }}
                  className={`h-10 w-10 rounded-xl border border-white/10 bg-white/5 text-gray-200 hover:bg-white/10 hover:text-white p-0 ${
                    notifOpen ? "ring-2 ring-blue-500/30 bg-blue-500/10" : ""
                  }`}
                >
                  <Bell className="h-5 w-5" />
                </Button>

                {notifOpen && (
                  <div className="absolute right-0 mt-3 w-[420px] rounded-2xl border border-white/10 bg-[#0b1222]/95 backdrop-blur-xl shadow-2xl overflow-hidden">
                    <div className="px-5 py-4 flex items-center justify-between border-b border-white/10">
                      <div className="text-white font-semibold">Bildirimler</div>
                      <button type="button" onClick={() => setNotifOpen(false)} className="text-xs text-gray-300 hover:text-white">
                        Kapat
                      </button>
                    </div>

                    <div className="p-4 space-y-3">
                      {notifications.map((n, idx) => (
                        <div key={idx} className="rounded-xl border border-white/10 bg-white/5 p-4">
                          <div className="flex items-start gap-3">
                            <div className="h-9 w-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
                              <FileText className="h-4 w-4 text-gray-200" />
                            </div>
                            <div className="flex-1">
                              <div className="text-sm text-white font-medium">{n.title}</div>
                              <div className="text-xs text-gray-400 mt-1">{n.meta}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="p-4 border-t border-white/10">
                      <Button
                        type="button"
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl"
                        onClick={() => {
                          setNotifOpen(false);
                          toast.info("Bildirimler sayfası (TODO)");
                        }}
                      >
                        Tümünü Gör
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {!isPro && (
                <Button onClick={() => navigate("/investor/billing/checkout")} className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white rounded-xl">
                  <Crown className="h-4 w-4 mr-2" />
                  Pro'ya Geç
                </Button>
              )}

              {/* Settings */}
              <div ref={settingsWrapRef} className="relative">
                <Button
                  type="button"
                  onClick={() => {
                    setSettingsOpen((v) => !v);
                    setNotifOpen(false);
                    setMsgOpen(false);
                  }}
                  className={`h-10 w-10 rounded-xl border border-white/10 bg-white/5 text-gray-200 hover:bg-white/10 hover:text-white p-0 ${
                    settingsOpen ? "ring-2 ring-blue-500/30 bg-blue-500/10" : ""
                  }`}
                >
                  <Settings className="h-5 w-5" />
                </Button>

                {settingsOpen && (
                  <div className="absolute right-0 mt-3 w-64 rounded-2xl border border-white/10 bg-[#0b1222]/95 backdrop-blur-xl shadow-2xl overflow-hidden">
                    <div className="p-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsOpen(false);
                          setShowProfileSettingsModal(true);
                        }}
                        className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-gray-200 hover:bg-white/10"
                      >
                        <User className="h-4 w-4 text-gray-200" />
                        Profil
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSettingsOpen(false);
                          toast.info("Hesap & Güvenlik (TODO)");
                        }}
                        className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-gray-200 hover:bg-white/10"
                      >
                        <Lock className="h-4 w-4 text-gray-200" />
                        Hesap & Güvenlik
                      </button>

                      <div className="my-2 h-px bg-white/10" />

                      <button type="button" onClick={handleLogout} className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-red-200 hover:bg-red-500/10">
                        <LogOut className="h-4 w-4 text-red-200" />
                        Çıkış
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Loading / Error ribbon */}
      <div className="px-6 pt-4">
        {loading && (
          <div className="rounded-xl border border-gray-700/50 bg-[#1e293b]/40 p-3 text-sm text-gray-300">Veriler yükleniyor...</div>
        )}
        {!loading && dataError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{dataError}</div>
        )}
      </div>

      {/*   dal */}
      <Dialog open={showProModal} onOpenChange={setShowProModal}>
        <DialogContent className="sm:max-w-2xl bg-[#1e293b] border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-2xl text-white flex items-center gap-2">
              <Crown className="h-6 w-6 text-yellow-500" />
              Pro Üyeliğe Geç
            </DialogTitle>
            <DialogDescription className="text-gray-400">Investor Pro ile MatchScore™ içgörülerini, detaylı risk analizini ve premium karar araçlarını açın</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-3">
              {[
                "Detaylı MatchScore™ breakdown erişimi",
                "Risk, ekip ve market metriklerini ayrı görme",
                "Yatırım kararı özeti ve karar destek notları",
                "Detaylı risk analizi ve deal-breaker görünümü",
                "Daha derin eşleşme görünürlüğü",
                "Öncelikli investor özellik erişimi",
                "Gelişmiş filtreleme ve shortlist yönetimi",
                "Yeni Pro investor araçlarına erken erişim",
              ].map((feature, i) => (
                <div key={i} className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-400" />
                  <span className="text-gray-300">{feature}</span>
                </div>
              ))}
            </div>

            <Card className="bg-gradient-to-br from-green-950/30 to-yellow-950/30 border border-yellow-500/30">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-3xl text-white mb-1">₺5,000</div>
                    <div className="text-gray-400">/aylık</div>
                  </div>
                  <Badge className="bg-yellow-500 text-white">İlk Ay %50 İndirim</Badge>
                </div>
                <Button
                  onClick={() => {
                    setShowProModal(false);
                    navigate("/investor/billing/checkout");
                  }}
                  className="w-full bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
                  size="lg"
                >
                  <Crown className="h-5 w-5 mr-2" />
                  Şimdi Yükselt
                </Button>
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>

      {/* Profile Settings Modal */}
      <Dialog
        open={showProfileSettingsModal}
        onOpenChange={(v) => {
          setShowProfileSettingsModal(v);
          if (!v) setProfileSettingsPage("profile");
        }}
      >
        <DialogContent
          className="bg-[#0f172a] border border-gray-700/60 p-0 w-[min(1380px,calc(100vw-24px))] sm:max-w-none max-h-[110vh] overflow-hidden [&>button]:hidden"
          onInteractOutside={(e) => {
            const tEl = e.target as HTMLElement | null;
            if (tEl?.closest("[data-radix-popper-content-wrapper]")) e.preventDefault();
          }}
          onPointerDownOutside={(e) => {
            const tEl = e.target as HTMLElement | null;
            if (tEl?.closest("[data-radix-popper-content-wrapper]")) e.preventDefault();
          }}
          onFocusOutside={(e) => {
            const tEl = e.target as HTMLElement | null;
            if (tEl?.closest("[data-radix-popper-content-wrapper]")) e.preventDefault();
          }}
        >
          {/* a11y header */}
          <DialogHeader>
            <div
              style={{
                position: "absolute",
                width: 1,
                height: 1,
                padding: 0,
                margin: -1,
                overflow: "hidden",
                clip: "rect(0,0,0,0)",
                whiteSpace: "nowrap",
                borderWidth: 0,
              }}
            >
              <DialogTitle>{t("investor.profileSettings.title")}</DialogTitle>
              <DialogDescription>{t("investor.profileSettings.desc")}</DialogDescription>
            </div>
          </DialogHeader>

          {/* Top header */}
          <div className="px-7 py-5 border-b border-white/10 bg-gradient-to-r from-white/5 to-transparent">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-white text-2xl font-semibold flex items-center gap-2">
                  <Settings className="h-5 w-5 text-gray-200" />
                  {t("investor.profileSettings.title")}
                </div>
                <div className="text-gray-400 mt-1 text-sm">{t("investor.profileSettings.desc")}</div>
              </div>

              <button
                type="button"
                onClick={() => setShowProfileSettingsModal(false)}
                className="text-gray-400 hover:text-white transition"
                aria-label={t("investor.profileSettings.actions.close")}
              >
                ✕
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[72vh] max-h-[82vh] overflow-y-auto">
            {/* LEFT NAV */}
            <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-white/10 bg-white/[0.03]">
              <div className="p-5 space-y-4">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 rounded-2xl bg-gradient-to-br from-green-500 to-yellow-500">
                      <AvatarFallback className="rounded-2xl text-white">{investorProfile?.initials ?? "SV"}</AvatarFallback>
                    </Avatar>

                    <div className="min-w-0">
                      <div className="text-white font-semibold truncate">{investorProfile?.fullName ?? "—"}</div>
                      <div className="text-xs text-gray-400 truncate">{investorProfile?.email ?? ""}</div>
                      <div className="mt-2">
                        {!isPro ? (
                          <Badge className="bg-white/5 text-gray-200 border border-white/10">Free Plan</Badge>
                        ) : (
                          <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                            <Crown className="h-3 w-3 mr-1" />
                            Pro
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setProfileSettingsPage("profile")}
                    className={`w-full text-left rounded-xl px-4 py-3 border transition ${
                      profileSettingsPage === "profile"
                        ? "bg-white/10 border-white/20 text-white"
                        : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <div className="text-sm font-medium">{t("investor.profileSettings.tabs.profile")}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{t("investor.profileSettings.tabs.profileDesc")}</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProfileSettingsPage("security")}
                    className={`w-full text-left rounded-xl px-4 py-3 border transition ${
                      profileSettingsPage === "security"
                        ? "bg-white/10 border-white/20 text-white"
                        : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <div className="text-sm font-medium">{t("investor.profileSettings.tabs.security")}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{t("investor.profileSettings.tabs.securityDesc")}</div>
                  </button>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="text-xs text-gray-400 mb-1">{t("investor.profileSettings.noteTitle")}</div>
                  <div className="text-sm text-gray-200">{t("investor.profileSettings.noteBody")}</div>
                </div>
              </div>
            </div>

            {/* RIGHT CONTENT */}
            <div className="lg:col-span-9 p-6">
              {profileSettingsPage === "profile" && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                  {/* SUMMARY LEFT */}
                  <div className="xl:col-span-4 space-y-5">
                    <Card className="bg-white/5 border border-white/10">
                      <CardContent className="p-5">
                        <div className="text-sm text-white font-medium mb-2">{t("investor.profileSettings.ticket.title")}</div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-xl border border-white/10 bg-[#0f172a] p-3">
                            <div className="text-xs text-gray-400">{t("investor.profileSettings.ticket.min")}</div>
                            <div className="text-white font-semibold">{investorSettings.ticket_min ?? 0} $</div>
                          </div>
                          <div className="rounded-xl border border-white/10 bg-[#0f172a] p-3">
                            <div className="text-xs text-gray-400">{t("investor.profileSettings.ticket.max")}</div>
                            <div className="text-white font-semibold">{investorSettings.ticket_max ?? 0} $</div>
                          </div>
                        </div>
                        <div className="mt-3 text-xs text-gray-400">{t("investor.profileSettings.ticket.note")}</div>
                      </CardContent>
                    </Card>

                    <Card className="bg-white/5 border border-white/10">
                      <CardContent className="p-5">
                        <div className="text-sm text-white font-medium mb-2">{t("investor.profileSettings.summary")}</div>

                        <div className="text-xs text-gray-400 mb-1">{t("investor.profileSettings.email")}</div>
                        <div className="text-sm text-gray-200 break-words">{investorProfile?.email ?? ""}</div>

                        <div className="mt-4 text-xs text-gray-400 mb-1">{t("investor.profileSettings.fullName")}</div>
                        <div className="text-sm text-gray-200">{investorProfile?.fullName ?? "—"}</div>

                        <div className="mt-4">
                          <div className="text-xs text-gray-400 mb-1">{t("investor.profileSettings.profileScore")}</div>
                          <div className="text-2xl text-white font-semibold">{investorProfileScore}/100</div>
                          <Progress value={investorProfileScore} className="h-2 mt-2" />
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* FORM RIGHT */}
                  <div className="xl:col-span-8 space-y-5">
                    <Card className="bg-white/5 border border-white/10">
                      <CardContent className="p-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs text-gray-400">{t("investor.profileSettings.fields.firmName")}</label>
                            <input
                              value={investorSettings.firm_name}
                              onChange={(e) => setInvestorSettings((p) => ({ ...p, firm_name: e.target.value }))}
                              className="mt-1 w-full rounded-xl bg-[#0f172a] border border-white/10 px-3 py-2 text-white outline-none focus:border-white/20"
                              placeholder="—"
                            />
                          </div>

                          <div>
                            <label className="text-xs text-gray-400">{t("investor.profileSettings.fields.geoFocus")}</label>
                            <div className="mt-1">
                              <ChipInput
                                label=""
                                placeholder="TR, EU, MENA…"
                                value={parseGeoToArray(investorSettings.geo_focus)}
                                onChange={(arr) => setInvestorSettings((p) => ({ ...p, geo_focus: arr.join(", ") }))}
                                options={GEO_OPTION_LABELS}
                                allowCustom={true}
                                helpText={t("investor.profileSettings.chipHelp")}
                                addCustomLabel={t("investor.profileSettings.addCustom")}
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-xs text-gray-400">{t("investor.profileSettings.fields.ticketMin")}</label>
                            <input
                              value={investorSettings.ticket_min ?? ""}
                              onChange={(e) =>
                                setInvestorSettings((p) => ({
                                  ...p,
                                  ticket_min: e.target.value === "" ? null : Number(e.target.value),
                                }))
                              }
                              className="mt-1 w-full rounded-xl bg-[#0f172a] border border-white/10 px-3 py-2 text-white outline-none focus:border-white/20"
                              placeholder="25000"
                              inputMode="numeric"
                            />
                          </div>

                          <div>
                            <label className="text-xs text-gray-400">{t("investor.profileSettings.fields.ticketMax")}</label>
                            <input
                              value={investorSettings.ticket_max ?? ""}
                              onChange={(e) =>
                                setInvestorSettings((p) => ({
                                  ...p,
                                  ticket_max: e.target.value === "" ? null : Number(e.target.value),
                                }))
                              }
                              className="mt-1 w-full rounded-xl bg-[#0f172a] border border-white/10 px-3 py-2 text-white outline-none focus:border-white/20"
                              placeholder="100000"
                              inputMode="numeric"
                            />
                          </div>
                        </div>

                        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs text-gray-400">{t("investor.profileSettings.fields.mandate")}</label>
                            <Select
                              value={canonicalizeOne(investorSettings.mandate_type, mandateMap) || "none"}
                              onValueChange={(v) =>
                                setInvestorSettings((p) => ({
                                  ...p,
                                  mandate_type: v === "none" ? "" : (mandateMap.byValue.get(v) ?? v),
                                }))
                              }
                            >
                              <SelectTrigger className="mt-1 !bg-[#0f172a] !border-white/10 !text-white rounded-xl">
                                <SelectValue placeholder={t("investor.profileSettings.actions.select")} />
                              </SelectTrigger>
                              <SelectContent className="bg-[#0f172a] border-gray-700 text-white shadow-2xl">
                                <SelectItem className="text-gray-200 focus:bg-white/5 focus:text-white" value="none">
                                  {t("investor.profileSettings.actions.notSelected")}
                                </SelectItem>

                                {MANDATE_OPTIONS.map((m) => (
                                  <SelectItem
                                    key={m.value}
                                    className="text-gray-200 focus:bg-white/5 focus:text-white"
                                    value={m.value}
                                  >
                                    {m.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <label className="text-xs text-gray-400">{t("investor.profileSettings.fields.aum")}</label>
                            <Select
                              value={canonicalizeOne(investorSettings.aum_band, aumMap) || "none"}
                              onValueChange={(v) =>
                                setInvestorSettings((p) => ({
                                  ...p,
                                  aum_band: v === "none" ? "" : (aumMap.byValue.get(v) ?? v),
                                }))
                              }
                            >
                              <SelectTrigger className="mt-1 !bg-[#0f172a] !border-white/10 !text-white rounded-xl">
                                <SelectValue placeholder={t("investor.profileSettings.actions.select")} />
                              </SelectTrigger>
                              <SelectContent className="bg-[#0f172a] border-gray-700 text-white shadow-2xl">
                                <SelectItem className="text-gray-200 focus:bg-white/5 focus:text-white" value="none">
                                  {t("investor.profileSettings.actions.notSelected")}
                                </SelectItem>

                                {AUM_BANDS.map((b) => (
                                  <SelectItem
                                    key={b.value}
                                    className="text-gray-200 focus:bg-white/5 focus:text-white"
                                    value={b.value}
                                  >
                                    {b.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="mt-4">
                          <label className="text-xs text-gray-400">{t("investor.profileSettings.fields.thesis")}</label>
                          <textarea
                            value={investorSettings.thesis}
                            onChange={(e) => setInvestorSettings((p) => ({ ...p, thesis: e.target.value }))}
                            className="mt-1 w-full min-h-[140px] rounded-xl bg-[#0f172a] border border-white/10 px-3 py-2 text-white outline-none focus:border-white/20"
                            placeholder="—"
                          />
                        </div>

                        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                          <ChipInput
                            label={t("investor.profileSettings.fields.sectors")}
                            placeholder="—"
                            value={investorSettings.preferred_sectors}
                            onChange={(arr) => setInvestorSettings((p) => ({ ...p, preferred_sectors: arr }))}
                            options={SECTOR_OPTION_LABELS}
                            allowCustom={true}
                            helpText={t("investor.profileSettings.chipHelp")}
                            addCustomLabel={t("investor.profileSettings.addCustom")}
                          />

                          <ChipInput
                            label={t("investor.profileSettings.fields.stages")}
                            placeholder="—"
                            value={investorSettings.preferred_stages}
                            onChange={(arr) => setInvestorSettings((p) => ({ ...p, preferred_stages: arr }))}
                            options={STAGE_OPTION_LABELS}
                            allowCustom={true}
                            helpText={t("investor.profileSettings.chipHelp")}
                            addCustomLabel={t("investor.profileSettings.addCustom")}
                          />
                        </div>

                        <div className="mt-5">
                          <ChipInput
                            label={t("investor.profileSettings.fields.licenses")}
                            placeholder="—"
                            value={investorSettings.licenses}
                            onChange={(arr) => setInvestorSettings((p) => ({ ...p, licenses: arr }))}
                            options={LICENSE_OPTION_LABELS}
                            allowCustom={true}
                            helpText={t("investor.profileSettings.chipHelp")}
                            addCustomLabel={t("investor.profileSettings.addCustom")}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}

              {profileSettingsPage === "security" && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                  <div className="xl:col-span-6 space-y-5">
                    <Card className="bg-white/5 border border-white/10">
                      <CardContent className="p-5">
                        <div className="text-white font-medium mb-2">{t("investor.profileSettings.tabs.security")}</div>

                        <div className="rounded-xl border border-white/10 bg-[#0f172a] p-4">
                          <div className="text-xs text-gray-400">{t("investor.profileSettings.email")}</div>
                          <div className="text-sm text-gray-200 break-words">{investorProfile?.email ?? ""}</div>
                        </div>

                        <div className="mt-4 rounded-xl border border-white/10 bg-[#0f172a] p-4">
                          <div className="text-xs text-gray-400">Password</div>
                          <div className="text-sm text-gray-200">Use “Forgot Password” flow.</div>
                          <div className="mt-3">
                            <Button
                              type="button"
                              variant="outline"
                              className="border-white/10 bg-white/5 text-gray-200 hover:bg-white/10"
                              onClick={() => toast.info("Password reset flow (TODO)")}
                            >
                              Reset Password
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="xl:col-span-6 space-y-5">
                    <Card className="bg-white/5 border border-white/10">
                      <CardContent className="p-5">
                        <div className="text-white font-medium mb-2">Security</div>

                        <div className="rounded-xl border border-white/10 bg-[#0f172a] p-4">
                          <div className="text-sm text-gray-200">2FA (Soon)</div>
                          <div className="text-xs text-gray-400 mt-1">SMS/Authenticator 2FA will be added later.</div>
                        </div>

                        <div className="mt-4 rounded-xl border border-white/10 bg-[#0f172a] p-4">
                          <div className="text-sm text-gray-200">Sessions (UI demo)</div>
                          <div className="text-xs text-gray-400 mt-1">List active sessions here.</div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-7 py-4 border-t border-white/10 bg-[#0b1222] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowProfileSettingsModal(false)}
              className="text-gray-400 hover:text-white transition"
              aria-label={t("investor.profileSettings.actions.close")}
            >
              ✕
            </button>

            <Button
              type="button"
              className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
              onClick={handleSaveProfileSettings}
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              {t("investor.profileSettings.actions.save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Message Dialog */}
      <Dialog open={showMessageDialog} onOpenChange={setShowMessageDialog}>
        <DialogContent className="sm:max-w-lg bg-[#1e293b] border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Mesaj: {selectedMessage?.companyName}</DialogTitle>
            <DialogDescription className="text-gray-400">
              {selectedMessage?.founderName} - {selectedMessage?.sector}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="p-4 bg-[#0f172a] rounded-lg border border-gray-700">
              <p className="text-gray-300">{selectedMessage?.message}</p>
              <p className="text-xs text-gray-500 mt-2">{selectedMessage?.time}</p>
            </div>

            <textarea placeholder="Cevabınızı yazın..." className="w-full min-h-[110px] rounded-lg p-3 bg-[#0f172a] border border-gray-700 text-white outline-none" />
          </div>

          <DialogFooter>
            <Button onClick={handleReplyMessage} className="bg-green-600 hover:bg-green-700 text-white">
              <Send className="h-4 w-4 mr-2" />
              Gönder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Meeting Dialog */}
      <Dialog open={showMeetingDialog} onOpenChange={setShowMeetingDialog}>
        <DialogContent className="sm:max-w-lg bg-[#1e293b] border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">{selectedMeeting?.type}</DialogTitle>
            <DialogDescription className="text-gray-400">
              {selectedMeeting?.companyName} - {selectedMeeting?.founderName}
            </DialogDescription>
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
                  <p className="text-white">{selectedMeeting?.meetingType}</p>
                </div>
                <div>
                  <p className="text-gray-400">Durum</p>
                  <Badge className={selectedMeeting?.status === "confirmed" ? "bg-green-500/20 text-green-300" : "bg-yellow-500/20 text-yellow-300"}>
                    {selectedMeeting?.status === "confirmed" ? "Onaylandı" : "Beklemede"}
                  </Badge>
                </div>
              </div>
            </div>

            {selectedMeeting?.meetingLink && (
              <Button onClick={() => selectedMeeting && handleJoinMeeting(selectedMeeting)} className="w-full bg-green-600 hover:bg-green-700 text-white">
                <Video className="h-4 w-4 mr-2" />
                Toplantıya Katıl
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>


      {/* Startup Detail Dialog */}
      <Dialog open={showStartupDetailDialog} onOpenChange={setShowStartupDetailDialog}>
      <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto bg-[#1e293b] border-gray-700 p-0">
        {(() => {
          const startup = selectedStartup;

          const rawMatchScore =
            typeof startup?.matchScore === "number" ? startup.matchScore : null;

          const rawConfidence =
            typeof startup?.overall_confidence === "number"
              ? startup.overall_confidence
              : typeof startup?.confidence === "number"
              ? startup.confidence
              : null;

          const normalizedConfidence =
            rawConfidence == null
              ? null
              : rawConfidence > 1
              ? Math.round(rawConfidence)
              : Math.round(rawConfidence * 100);

          const showConfidence =
            normalizedConfidence != null &&
            !Number.isNaN(normalizedConfidence) &&
            normalizedConfidence > 0;

          const xaiDetails =
            startup?.xai?.details && typeof startup.xai.details === "object"
              ? startup.xai.details
              : null;

          const breakdownItems = [
            {
              key: "readiness",
              label: "Readiness",
              value:
                typeof xaiDetails?.readiness === "number"
                  ? xaiDetails.readiness
                  : typeof startup?.readiness_score === "number"
                  ? startup.readiness_score
                  : null,
            },
            {
              key: "traction",
              label: "Traction",
              value:
                typeof xaiDetails?.traction === "number"
                  ? xaiDetails.traction
                  : typeof startup?.traction_score === "number"
                  ? startup.traction_score
                  : null,
            },
            {
              key: "sector_fit",
              label: "Sector Fit",
              value:
                typeof xaiDetails?.sector_fit === "number"
                  ? xaiDetails.sector_fit
                  : typeof startup?.sector_fit_score === "number"
                  ? startup.sector_fit_score
                  : null,
            },
            {
              key: "founder_team",
              label: "Founder Team",
              value:
                typeof xaiDetails?.founder_team === "number"
                  ? xaiDetails.founder_team
                  : typeof startup?.founder_team_score === "number"
                  ? startup.founder_team_score
                  : null,
            },
            {
              key: "ask_fit",
              label: "Ask Fit",
              value:
                typeof xaiDetails?.ask_fit === "number"
                  ? xaiDetails.ask_fit
                  : typeof startup?.ask_fit_score === "number"
                  ? startup.ask_fit_score
                  : null,
            },
            {
              key: "deal_structure",
              label: "Deal Structure",
              value:
                typeof xaiDetails?.deal_structure === "number"
                  ? xaiDetails.deal_structure
                  : typeof startup?.deal_structure_score === "number"
                  ? startup.deal_structure_score
                  : null,
            },
          ].map((item) => {
            const v = item.value;
            const normalized =
              typeof v === "number"
                ? v <= 1
                  ? Math.round(v * 100)
                  : Math.round(v)
                : null;

            return {
              ...item,
              normalized,
            };
          });

          const hasBreakdown = breakdownItems.some((item) => item.normalized != null);

          const statusValue =
            typeof startup?.match_status === "string"
              ? startup.match_status
              : typeof startup?.status === "string"
              ? startup.status
              : "new";

          const statusMap: Record<string, { label: string; className: string }> = {
            new: {
              label: "Yeni",
              className: "bg-slate-500/15 text-slate-200 border-slate-400/20",
            },
            saved: {
              label: "Kaydedildi",
              className: "bg-blue-500/15 text-blue-200 border-blue-400/20",
            },
            contacted: {
              label: "İletişime Geçildi",
              className: "bg-cyan-500/15 text-cyan-200 border-cyan-400/20",
            },
            meeting_requested: {
              label: "Toplantı Talep Edildi",
              className: "bg-amber-500/15 text-amber-200 border-amber-400/20",
            },
            in_review: {
              label: "İncelemede",
              className: "bg-violet-500/15 text-violet-200 border-violet-400/20",
            },
            passed: {
              label: "Pas Geçildi",
              className: "bg-red-500/15 text-red-200 border-red-400/20",
            },
          };

          const statusUI = statusMap[statusValue] ?? statusMap.new;

          const readinessMetric =
            typeof startup?.readiness?.score === "number"
              ? Math.round(startup.readiness.score)
              : typeof startup?.readiness_score === "number"
              ? Math.round(startup.readiness_score)
              : null;

          const signalCount = Array.isArray(startup?.highlights)
            ? startup.highlights.length
            : 0;

          const riskGateOpen =
            startup?.legal?.ip_clear === false ||
            startup?.legal?.is_incorporated === false ||
            !!startup?.legal?.has_key_dependency_risk;

          return (
            <>
              <div className="p-6 space-y-6">
                <DialogHeader className="space-y-0">
                  <div className="rounded-[28px] border border-cyan-500/20 bg-gradient-to-r from-[#071426] via-[#0c1830] to-[#140d2a] p-6 md:p-7 shadow-[0_10px_60px_rgba(0,0,0,0.35)]">
                    <div className="flex flex-col gap-6">
                      <div className="flex items-start justify-between gap-6 flex-wrap">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-3">
                            <Badge className={`rounded-full border ${statusUI.className}`}>
                              {statusUI.label}
                            </Badge>

                            {showConfidence ? (
                              <Badge className="rounded-full border border-white/10 bg-white/5 text-gray-200 px-3 py-1">
                                Confidence: %{normalizedConfidence}
                              </Badge>
                            ) : null}
                          </div>

                          <DialogTitle className="text-3xl md:text-4xl font-semibold tracking-tight text-white">
                            {startup?.companyName ?? "Startup"}
                          </DialogTitle>

                          <DialogDescription className="mt-3 text-gray-400 text-sm md:text-base leading-6">
                            {startup?.sector ?? "—"} • {startup?.stage ?? "—"}
                            {startup?.location ? ` • ${startup.location}` : ""}
                          </DialogDescription>

                          <div className="mt-4 flex items-center gap-2 flex-wrap">
                            {startup?.sector ? (
                              <Badge className="rounded-full bg-blue-500/15 text-blue-200 border border-blue-500/20 px-3 py-1">
                                {startup.sector}
                              </Badge>
                            ) : null}

                            {startup?.stage ? (
                              <Badge className="rounded-full bg-violet-500/15 text-violet-200 border border-violet-500/20 px-3 py-1">
                                {startup.stage}
                              </Badge>
                            ) : null}

                            {startup?.founderName ? (
                              <Badge className="rounded-full bg-white/5 text-gray-200 border border-white/10 px-3 py-1">
                                {startup.founderName}
                                {startup?.founderTitle ? ` • ${startup.founderTitle}` : ""}
                              </Badge>
                            ) : null}
                          </div>
                        </div>

                        <div className="shrink-0">
                          <div className="relative h-[124px] w-[124px] rounded-full border border-cyan-400/20 bg-[#0a1020]/70 flex items-center justify-center shadow-[0_0_40px_rgba(34,211,238,0.08)]">
                            <div className="absolute inset-[10px] rounded-full border border-cyan-400/15" />
                            <div className="text-center">
                              <div className="text-4xl font-semibold text-white leading-none">
                                {rawMatchScore != null ? Math.round(rawMatchScore) : "—"}
                              </div>
                              <div className="mt-2 text-xs text-gray-400">MatchScore™</div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3">
                          <div className="text-xs text-gray-400 mb-1">Readiness</div>
                          <div className="text-lg font-semibold text-white">
                            {readinessMetric != null ? readinessMetric : "—"}
                          </div>
                        </div>

                        <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/10 px-4 py-3">
                          <div className="text-xs text-gray-400 mb-1">Confidence</div>
                          <div className="text-lg font-semibold text-white">
                            {showConfidence ? `%${normalizedConfidence}` : "—"}
                          </div>
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                          <div className="text-xs text-gray-400 mb-1">Sinyaller</div>
                          <div className="text-lg font-semibold text-white">
                            {signalCount > 0 ? signalCount : "—"}
                          </div>
                        </div>

                        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3">
                          <div className="text-xs text-gray-400 mb-1">RiskGate</div>
                          <div className="text-lg font-semibold text-white">
                            {riskGateOpen ? "Açık" : "Kapalı"}
                          </div>
                        </div>

                        <div className="rounded-2xl border border-violet-500/20 bg-violet-500/10 px-4 py-3">
                          <div className="text-xs text-gray-400 mb-1">Durum</div>
                          <div className="text-lg font-semibold text-white">{statusUI.label}</div>
                        </div>
                      </div>

                      <div className="text-sm md:text-[15px] text-gray-300 leading-7">
                        {startup?.description ?? "—"}
                      </div>
                    </div>
                  </div>
                </DialogHeader>

                {startupDetailLoading ? (
                  <div className="rounded-2xl border border-gray-700/50 bg-black/10 p-4 text-sm text-gray-300">
                    Startup detayı yükleniyor...
                  </div>
                ) : startupDetailError ? (
                  <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
                    {startupDetailError}
                  </div>
                ) : null}

                {startup?.highlights?.length ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {startup.highlights.slice(0, 6).map((h, i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-emerald-500/15 bg-emerald-500/8 px-4 py-4"
                      >
                        <div className="text-[11px] text-gray-400 mb-1">Highlight</div>
                        <div className="text-sm text-white leading-6">{h}</div>
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="space-y-6">
                  {startup && (
                    <>
                      {/* Match Intelligence / XAI Breakdown */}
                      <Card
                        className={`border ${
                          isPro ? "border-emerald-500/40" : "border-gray-700/50"
                        } bg-[#0f172a]/70`}
                      >
                        <CardHeader>
                          <CardTitle className="flex items-center justify-between">
                            <span className="text-lg text-white flex items-center gap-2">
                              <Sparkles className="h-5 w-5 text-emerald-400" />
                              MatchScore™ Breakdown
                            </span>
                            {!isPro && <Lock className="h-5 w-5 text-gray-500" />}
                          </CardTitle>
                        </CardHeader>

                        <CardContent>
                          {!isPro ? (
                            <div className="text-center py-8">
                              <Lock className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                              <p className="text-gray-400 mb-4">
                                Component breakdown Pro üyelere özeldir
                              </p>
                              <p className="text-sm text-gray-500 mb-4">
                                Readiness, traction, sector fit, founder team ve deal yapısını ayrı ayrı görün
                              </p>
                              <Button
                                onClick={() => navigate("/investor/billing/checkout")}
                                className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
                              >
                                <Crown className="h-4 w-4 mr-2" />
                                Pro ile Breakdown Gör
                              </Button>
                            </div>
                          ) : hasBreakdown ? (
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {breakdownItems.map((item) => (
                                  <div
                                    key={item.key}
                                    className="rounded-xl border border-gray-700/50 bg-[#1e293b]/60 p-4"
                                  >
                                    <div className="flex items-center justify-between gap-3 mb-2">
                                      <span className="text-sm text-gray-300">{item.label}</span>
                                      <span className="text-base font-semibold text-white">
                                        {item.normalized != null ? item.normalized : "—"}
                                      </span>
                                    </div>

                                    <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                                      <div
                                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-yellow-500 transition-all"
                                        style={{
                                          width: `${
                                            item.normalized != null
                                              ? Math.max(6, Math.min(item.normalized, 100))
                                              : 0
                                          }%`,
                                        }}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div className="rounded-xl border border-gray-700/50 bg-[#1e293b]/40 p-4 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  <p className="text-xs text-gray-400 mb-1">Genel Confidence</p>
                                  <p className="text-lg font-semibold text-white">
                                    {showConfidence ? `%${normalizedConfidence}` : "—"}
                                  </p>
                                </div>

                                <div className="text-right">
                                  <p className="text-xs text-gray-400 mb-1">Güncel Eşleşme</p>
                                  <p className="text-lg font-semibold text-emerald-300">
                                    {rawMatchScore != null ? `%${Math.round(rawMatchScore)}` : "—"}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-100">
                              Bu startup için henüz component breakdown verisi oluşmamış.
                              Confidence sahte 0 olarak gösterilmez; veri hazır olduğunda otomatik görünür.
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* Investment Decision Summary */}
                      <Card
                        className={`border ${
                          isPro ? "border-green-500/50" : "border-gray-700/50"
                        } bg-gradient-to-r from-green-950/30 to-yellow-950/30`}
                      >
                        <CardHeader>
                          <CardTitle className="flex items-center justify-between">
                            <span className="text-lg text-white flex items-center gap-2">
                              <Target className="h-5 w-5 text-green-400" />
                              Yatırım Kararı Özeti
                            </span>
                            {!isPro && <Lock className="h-5 w-5 text-gray-500" />}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {!isPro ? (
                            <div className="text-center py-4">
                              <Badge className="bg-green-500/20 text-green-300 border-green-500/30 text-lg px-4 py-2 mb-4">
                                Yüksek Uyum (teaser)
                              </Badge>
                              <p className="text-sm text-gray-400 mb-4">
                                Detaylı karar analizi için Pro'ya geçin
                              </p>
                              <Button
                                onClick={() => navigate("/investor/billing/checkout")}
                                className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
                              >
                                <Crown className="h-4 w-4 mr-2" />
                                Pro ile Detayları Gör
                              </Button>
                            </div>
                          ) : (
                            (() => {
                              const sum = getInvestmentDecisionSummaryFromData(startup);
                              return (
                                <div className="space-y-4">
                                  <div className="flex items-center justify-between gap-3 flex-wrap">
                                    <Badge className="bg-green-500/20 text-green-300 border-green-500/30 text-lg px-4 py-2">
                                      {sum.proDecision}
                                    </Badge>
                                    <span className="text-sm text-gray-300">
                                      {sum.proRecommendation}
                                    </span>
                                  </div>

                                  <div className="space-y-2">
                                    {sum.proReasons.map((reason: any, i: number) => (
                                      <div
                                        key={i}
                                        className="flex items-start gap-2 p-2 rounded-lg bg-[#0f172a]/50"
                                      >
                                        {reason.type === "positive" ? (
                                          <CheckCircle2 className="h-5 w-5 text-green-400 mt-0.5" />
                                        ) : (
                                          <AlertTriangle className="h-5 w-5 text-yellow-400 mt-0.5" />
                                        )}
                                        <span className="text-sm text-gray-300">
                                          {reason.text}
                                        </span>
                                      </div>
                                    ))}
                                  </div>

                                  <div className="border-t border-gray-700 pt-3 mt-3">
                                    <h4 className="text-sm text-gray-400 mb-2">Sonraki Adımlar:</h4>
                                    <div className="space-y-1">
                                      {sum.nextSteps.map((step: string, i: number) => (
                                        <div
                                          key={i}
                                          className="flex items-start gap-2 text-sm text-gray-300"
                                        >
                                          <ChevronRight className="h-4 w-4 text-green-400 mt-0.5" />
                                          <span>{step}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              );
                            })()
                          )}
                        </CardContent>
                      </Card>

                      {/* Risk Analysis */}
                      <Card
                        className={`border ${
                          isPro ? "border-green-500/50" : "border-gray-700/50"
                        } bg-[#1e293b]/50`}
                      >
                        <CardHeader>
                          <CardTitle className="flex items-center justify-between">
                            <span className="text-lg text-white flex items-center gap-2">
                              <AlertTriangle className="h-5 w-5 text-yellow-400" />
                              Detaylı Risk Analizi
                            </span>
                            {!isPro && <Lock className="h-5 w-5 text-gray-500" />}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {!isPro ? (
                            <div className="text-center py-8">
                              <Lock className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                              <p className="text-gray-400 mb-4">Risk analizi Pro üyelere özeldir</p>
                              <p className="text-sm text-gray-500 mb-4">
                                Legal/IP, execution ve readiness risklerini detaylı inceleyin
                              </p>
                              <Button
                                onClick={() => navigate("/investor/billing/checkout")}
                                className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
                              >
                                <Crown className="h-4 w-4 mr-2" />
                                Risk Analizine Eriş
                              </Button>
                            </div>
                          ) : (
                            (() => {
                              const risk = getDetailedRiskAnalysisFromData(startup);
                              return (
                                <div className="space-y-4">
                                  <div className="text-center mb-4">
                                    <div className="inline-flex items-center gap-2 mb-2">
                                      <span className="text-3xl text-white">{risk.overall}</span>
                                      <span className="text-lg text-gray-400">/100</span>
                                    </div>
                                    <p className="text-sm text-gray-400">Genel Risk Skoru</p>
                                  </div>

                                  <div className="space-y-3">
                                    {risk.categories.map((cat: any, i: number) => (
                                      <div
                                        key={i}
                                        className="p-3 rounded-xl border border-gray-700/50 bg-[#0f172a]/50"
                                      >
                                        <div className="flex items-center justify-between mb-2 gap-3">
                                          <span className="text-sm text-white">{cat.name}</span>
                                          <div className="flex items-center gap-2">
                                            <span className="text-lg text-white">{cat.score}</span>
                                            <Badge
                                              className={
                                                cat.level === "Düşük"
                                                  ? "bg-green-500/20 text-green-300"
                                                  : cat.level === "Orta"
                                                  ? "bg-yellow-500/20 text-yellow-300"
                                                  : "bg-red-500/20 text-red-300"
                                              }
                                            >
                                              {cat.level}
                                            </Badge>
                                          </div>
                                        </div>
                                        <p className="text-xs text-gray-400 mb-2">{cat.detail}</p>
                                        <div className="flex flex-wrap gap-1">
                                          {cat.indicators.map((ind: string, j: number) => (
                                            <Badge
                                              key={j}
                                              className="bg-gray-700/50 text-gray-300 text-xs"
                                            >
                                              {ind}
                                            </Badge>
                                          ))}
                                        </div>
                                      </div>
                                    ))}
                                  </div>

                                  <div className="border-t border-gray-700 pt-3 mt-3">
                                    <h4 className="text-sm text-gray-400 mb-2 flex items-center gap-2">
                                      <XCircle className="h-4 w-4 text-red-400" />
                                      Deal-Breaker Kontrolü
                                    </h4>
                                    <div className="space-y-2">
                                      {risk.dealBreakers.map((db: any, i: number) => (
                                        <div
                                          key={i}
                                          className={`flex items-start gap-2 p-2 rounded-xl ${
                                            db.exists
                                              ? "bg-red-500/10 border border-red-500/20"
                                              : "bg-green-500/10 border border-green-500/20"
                                          }`}
                                        >
                                          {db.exists ? (
                                            <XCircle className="h-4 w-4 text-red-400 mt-0.5" />
                                          ) : (
                                            <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5" />
                                          )}
                                          <span className="text-sm text-gray-300">{db.text}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              );
                            })()
                          )}
                        </CardContent>
                      </Card>

                      {/* Decision Support Notes */}
                      <Card
                        className={`border ${
                          isPro ? "border-green-500/50" : "border-gray-700/50"
                        } bg-[#1e293b]/50`}
                      >
                        <CardHeader>
                          <CardTitle className="flex items-center justify-between">
                            <span className="text-lg text-white flex items-center gap-2">
                              <Lightbulb className="h-5 w-5 text-yellow-400" />
                              Karar Destek Notları
                            </span>
                            {!isPro && <Lock className="h-5 w-5 text-gray-500" />}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {!isPro ? (
                            <div className="text-center py-8">
                              <Lightbulb className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                              <p className="text-gray-400 mb-4">Karar notları Pro üyelere özeldir</p>
                              <p className="text-sm text-gray-500 mb-4">
                                Neden ilgi çekici, yatırım koşulları ve deal-breaker senaryolar
                              </p>
                              <Button
                                onClick={() => navigate("/investor/billing/checkout")}
                                className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
                              >
                                <Crown className="h-4 w-4 mr-2" />
                                Karar Notlarına Eriş
                              </Button>
                            </div>
                          ) : (
                            (() => {
                              const notes = getDecisionSupportNotesFromData(startup);
                              return (
                                <div className="space-y-5">
                                  <div>
                                    <h4 className="text-sm text-green-400 mb-2 flex items-center gap-2">
                                      <CheckCircle2 className="h-4 w-4" />
                                      Neden İlgi Çekici
                                    </h4>
                                    <div className="space-y-2">
                                      {notes.whyInteresting.map((item: string, i: number) => (
                                        <div
                                          key={i}
                                          className="flex items-start gap-2 p-2 rounded-xl bg-green-500/5 border border-green-500/10"
                                        >
                                          <ChevronRight className="h-4 w-4 text-green-400 mt-0.5" />
                                          <span className="text-sm text-gray-300">{item}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>

                                  <div>
                                    <h4 className="text-sm text-yellow-400 mb-2 flex items-center gap-2">
                                      <AlertTriangle className="h-4 w-4" />
                                      Yatırım Koşulları
                                    </h4>
                                    <div className="space-y-2">
                                      {notes.investmentConditions.map((item: string, i: number) => (
                                        <div
                                          key={i}
                                          className="flex items-start gap-2 p-2 rounded-xl bg-yellow-500/5 border border-yellow-500/10"
                                        >
                                          <ChevronRight className="h-4 w-4 text-yellow-400 mt-0.5" />
                                          <span className="text-sm text-gray-300">{item}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>

                                  <div>
                                    <h4 className="text-sm text-red-400 mb-2 flex items-center gap-2">
                                      <XCircle className="h-4 w-4" />
                                      Deal-Breaker Senaryolar
                                    </h4>
                                    <div className="space-y-2">
                                      {notes.dealBreakers.map((item: string, i: number) => (
                                        <div
                                          key={i}
                                          className="flex items-start gap-2 p-2 rounded-xl bg-red-500/5 border border-red-500/10"
                                        >
                                          <ChevronRight className="h-4 w-4 text-red-400 mt-0.5" />
                                          <span className="text-sm text-gray-300">{item}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              );
                            })()
                          )}
                        </CardContent>
                      </Card>
                    </>
                  )}

                  <div className="grid grid-cols-3 gap-4 mt-2">
                    <div className="col-span-3 sm:col-span-1">
                      <Button
                        onClick={() => startup && handleViewScoreDetails(startup.id, "risk")}
                        className="w-full bg-yellow-600 hover:bg-yellow-700 text-white"
                      >
                        <BarChart3 className="h-4 w-4 mr-2" />
                        Risk
                      </Button>
                    </div>

                    <div className="col-span-3 sm:col-span-1">
                      <Button
                        onClick={() => startup && handleViewScoreDetails(startup.id, "team")}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <Users className="h-4 w-4 mr-2" />
                        Ekip
                      </Button>
                    </div>

                    <div className="col-span-3 sm:col-span-1">
                      <Button
                        onClick={() => startup && handleViewScoreDetails(startup.id, "marketFit")}
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                      >
                        <Target className="h-4 w-4 mr-2" />
                        Market
                      </Button>
                    </div>
                  </div>

                  <DialogFooter className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => startup && handleSaveToWatchlist(startup)}
                      className="bg-gray-700 hover:bg-gray-600 text-white"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Kaydet
                    </Button>

                    <Button
                      onClick={() => startup && handleContactMatch(startup.id)}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      İletişime Geç
                    </Button>

                    <Button
                      onClick={() => startup && handleRequestMeeting(startup)}
                      className="bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
                    >
                      <Calendar className="h-4 w-4 mr-2" />
                      Toplantı Talep Et
                    </Button>

                    <Button
                      onClick={() => startup && handlePassMatch(startup.id)}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Pas Geç
                    </Button>
                  </DialogFooter>
                </div>
              </div>
            </>
          );
        })()}
      </DialogContent>
    </Dialog>

      {/* MAIN */}
      <div className="p-6 relative space-y-6">
        <div className="grid grid-cols-12 gap-6">
          {/* LEFT */}
          <div className="col-span-12 lg:col-span-3 space-y-6">
            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="text-center">
                  {investorProfile ? (
                    <>
                      <Avatar className="h-20 w-20 mx-auto mb-4 rounded-xl bg-gradient-to-br from-green-500 to-yellow-500">
                        <AvatarFallback className="text-white text-xl rounded-xl">{investorProfile.initials}</AvatarFallback>
                      </Avatar>

                      <h3 className="text-lg text-white mb-1">{investorProfile.fullName}</h3>
                      <p className="text-sm text-gray-400 mb-4">
                        {investorProfile.title}
                        {investorProfile.firm ? ` @ ${investorProfile.firm}` : ""}
                      </p>

                      <div className="space-y-2 text-left mb-4">
                        <div className="flex items-center gap-2 text-sm text-gray-300">
                          <Mail className="h-4 w-4 text-green-400" />
                          <span>{investorProfile.email}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-300">
                          <Briefcase className="h-4 w-4 text-green-400" />
                          <span>{safeNum(investorProfile.activeInvestments, 0)} Aktif Yatırım</span>
                        </div>
                      </div>

                      <Button onClick={handleEditProfile} className="w-full bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white">
                        <Edit className="h-4 w-4 mr-2" />
                        Profili Düzenle
                      </Button>
                    </>
                  ) : (
                    <div className="animate-pulse">
                      <div className="h-20 w-20 mx-auto mb-4 rounded-xl bg-white/10" />
                      <div className="h-5 w-40 mx-auto rounded bg-white/10 mb-2" />
                      <div className="h-4 w-56 mx-auto rounded bg-white/10 mb-6" />
                      <div className="space-y-2 text-left mb-4">
                        <div className="h-4 w-48 rounded bg-white/10" />
                        <div className="h-4 w-40 rounded bg-white/10" />
                      </div>
                      <div className="h-11 w-full rounded-lg bg-white/10" />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Portföy
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                    <span className="text-sm text-gray-300">Aktif</span>
                    <span className="text-xl text-white">{portfolioStats.active}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                    <span className="text-sm text-gray-300">İncelemede</span>
                    <span className="text-xl text-white">{portfolioStats.reviewing}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-gray-700/50">
                    <span className="text-sm text-gray-300">Tamamlanan</span>
                    <span className="text-xl text-white">{portfolioStats.completed}</span>
                  </div>
                </div>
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
                    key={msg.id ?? i}
                    onClick={() => handleOpenMessage(msg)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      msg.unread ? "border-green-500/50 bg-green-500/5" : "border-gray-700/50 hover:border-green-500/30"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-sm text-white">{msg.companyName}</span>
                      <span className="text-xs text-gray-500">{msg.time}</span>
                    </div>
                    <p className="text-xs text-gray-400 truncate mb-1">{msg.message}</p>
                    {msg.sector ? <Badge className="bg-gray-700/50 text-gray-300 text-xs">{msg.sector}</Badge> : null}
                  </div>
                ))}

                {!loading && messages.length === 0 && <div className="text-sm text-gray-400">Henüz mesaj yok.</div>}
              </CardContent>
            </Card>
          </div>

          {/* CENTER */}
          <div className="col-span-12 lg:col-span-6 space-y-6">
            {/* Filters */}
            <div className="rounded-2xl border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <div className="p-4">
                <div className="flex items-center gap-2 mb-3 text-sm text-gray-300">
                  <Filter className="h-4 w-4 text-green-400" />
                  <span>Filtreler</span>
                  <span className="text-gray-500">•</span>
                  <span className="text-gray-400">{topMatches.length} sonuç</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Select value={selectedSector} onValueChange={setSelectedSector}>
                    <SelectTrigger className="!bg-[#0f172a] !border-gray-700 !text-white rounded-xl">
                      <SelectValue placeholder="Sektör" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#0f172a] border-gray-700 text-white shadow-2xl">
                      <SelectItem className="text-gray-200 focus:bg-white/5 focus:text-white" value="all">
                        Tüm Sektörler
                      </SelectItem>

                      {topSectors.map((sec) => (
                        <SelectItem key={sec} className="text-gray-200 focus:bg-white/5 focus:text-white" value={sec}>
                          {sec}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={selectedStage} onValueChange={setSelectedStage}>
                    <SelectTrigger className="!bg-[#0f172a] !border-gray-700 !text-white rounded-xl">
                      <SelectValue placeholder="Aşama" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#0f172a] border-gray-700 text-white shadow-2xl">
                      <SelectItem className="text-gray-200 focus:bg-white/5 focus:text-white" value="all">
                        Tüm Aşamalar
                      </SelectItem>

                      {topStages.map((st) => (
                        <SelectItem key={st} className="text-gray-200 focus:bg-white/5 focus:text-white" value={st}>
                          {st}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={selectedRange} onValueChange={setSelectedRange}>
                    <SelectTrigger className="!bg-[#0f172a] !border-gray-700 !text-white rounded-xl">
                      <SelectValue placeholder="Yatırım Aralığı" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#0f172a] border-gray-700 text-white shadow-2xl">
                      <SelectItem className="text-gray-200 focus:bg-white/5 focus:text-white" value="all">
                        Tüm Aralıklar
                      </SelectItem>
                      <SelectItem className="text-gray-200 focus:bg-white/5 focus:text-white" value="0-3">
                        ₺0 - ₺3M
                      </SelectItem>
                      <SelectItem className="text-gray-200 focus:bg-white/5 focus:text-white" value="3-5">
                        ₺3M - ₺5M
                      </SelectItem>
                      <SelectItem className="text-gray-200 focus:bg-white/5 focus:text-white" value="5-10">
                        ₺5M - ₺10M
                      </SelectItem>
                      <SelectItem className="text-gray-200 focus:bg-white/5 focus:text-white" value="10+">
                        ₺10M+
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="mt-3 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSector("all");
                      setSelectedStage("all");
                      setSelectedRange("all");
                    }}
                    className="text-xs text-gray-400 hover:text-white transition"
                  >
                    Filtreleri temizle
                  </button>
                </div>
              </div>
            </div>

            {/* Top Matches */}
            <div className="rounded-[28px] border border-white/10 bg-gradient-to-br from-[#0f172a]/95 via-[#111b31]/95 to-[#0b1222]/95 backdrop-blur-xl overflow-hidden shadow-[0_10px_60px_rgba(0,0,0,0.35)]">
              <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-white/[0.02]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-xl border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center shrink-0">
                    <Sparkles className="h-4.5 w-4.5 text-emerald-300" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-semibold bg-gradient-to-r from-emerald-300 via-cyan-300 to-violet-300 bg-clip-text text-transparent">
                        Top Matches
                      </span>
                      <span className="text-gray-500">•</span>
                      {loadingTop ? <span className="text-gray-500">• yükleniyor…</span> : null}
                    </div>

                    <div className="text-xs text-gray-500 mt-0.5">
                      MatchScore™ ile en uyumlu girişimler
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  onClick={async () => {
                    if (!authUserIdState) return;
                    await recomputeNow();
                  }}
                  disabled={recomputeLoading || !authUserIdState}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white border border-blue-500/20 shadow-none"
                >
                  {recomputeLoading ? "Güncelleniyor..." : "Refresh"}
                </Button>
              </div>

              <div className="p-4 md:p-5">
                {loadingTop ? (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm text-gray-300">
                    Yükleniyor...
                  </div>
                ) : filteredTopMatches.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm text-gray-300">
                    Henüz match yok.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredTopMatches.slice(0, 3).map((m) => {
                      const matchPct = Math.max(0, Math.min(100, Math.round(safeNum(m.match_score, 0))));

                      const confidencePct =
                        m.overall_confidence == null
                          ? null
                          : Math.round(m.overall_confidence <= 1 ? m.overall_confidence * 100 : m.overall_confidence);

                      const founderLine = "Kurucu • CEO";

                      const riskMetric =
                        typeof m.xai?.details?.readiness === "number"
                          ? Math.round(safeNum(m.xai?.details?.readiness, 0))
                          : m.readiness_score != null
                          ? Math.round(safeNum(m.readiness_score, 0))
                          : null;

                      const teamMetric =
                        typeof m.xai?.details?.founder_team === "number"
                          ? Math.round(safeNum(m.xai?.details?.founder_team, 0))
                          : null;

                      const marketMetric =
                        typeof m.xai?.details?.sector_fit === "number"
                          ? Math.round(safeNum(m.xai?.details?.sector_fit, 0))
                          : null;

                      const teaserPills = (() => {
                        const items: string[] = [];
                        if (m.readiness_score !== null) {
                          items.push(`Readiness ${m.readiness_score}${m.readiness_label ? ` • ${m.readiness_label}` : ""}`);
                        }
                        if (confidencePct !== null && confidencePct > 0) {
                          items.push(`Confidence %${confidencePct}`);
                        }
                        if (m.is_incorporated !== null) {
                          items.push(m.is_incorporated ? "Incorporation ✅" : "Incorporation ❌");
                        }
                        if (m.ip_clear !== null) {
                          items.push(m.ip_clear ? "IP Clear ✅" : "IP Risk ⚠️");
                        }
                        if (m.has_key_dependency_risk) {
                          items.push("Key Dependency ⚠️");
                        }
                        return items.slice(0, 4);
                      })();

                      return (
                        <div
                          key={m.startup_id}
                          role="button"
                          tabIndex={0}
                          onClick={() => openStartupDetailFromTopMatch(m)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") openStartupDetailFromTopMatch(m);
                          }}
                          className="group rounded-[24px] border border-white/8 bg-gradient-to-br from-[#0c1630] via-[#0d1933] to-[#0b1428] hover:border-cyan-400/20 transition-all duration-200 p-5 md:p-6 cursor-pointer outline-none shadow-[0_6px_30px_rgba(0,0,0,0.18)]"
                        >
                          <div className="flex items-start justify-between gap-5">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-3 flex-wrap">
                                <h3 className="text-white text-[24px] leading-none font-semibold tracking-tight">
                                  {m.name ?? "Startup"}
                                </h3>

                                <Badge
                                  className={`rounded-full px-3 py-1 border ${
                                    isPro
                                      ? "bg-emerald-500/15 text-emerald-200 border-emerald-400/20"
                                      : "bg-white/5 text-gray-200 border-white/10"
                                  }`}
                                >
                                  <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                                  %{matchPct} Match
                                </Badge>
                              </div>

                              <div className="text-sm text-gray-400 mt-3">{founderLine}</div>

                              <div className="mt-3 flex items-center gap-2 flex-wrap">
                                {m.sector ? (
                                  <Badge className="rounded-full bg-blue-500/15 text-blue-200 border border-blue-500/20 px-3 py-1">
                                    {m.sector}
                                  </Badge>
                                ) : null}

                                {m.stage ? (
                                  <Badge className="rounded-full bg-violet-500/15 text-violet-200 border border-violet-500/20 px-3 py-1">
                                    {m.stage}
                                  </Badge>
                                ) : null}

                                {m.location ? (
                                  <span className="inline-flex items-center gap-1.5 text-xs text-gray-400">
                                    <MapPin className="h-3.5 w-3.5" />
                                    {m.location}
                                  </span>
                                ) : null}
                              </div>

                              <p className="text-[15px] text-gray-400 mt-4 leading-7 max-w-4xl">
                                {m.one_liner || "—"}
                              </p>
                            </div>

                            <div className="shrink-0 text-right min-w-[110px]">
                              <div className="text-xs text-gray-500 tracking-wide">MatchScore™</div>
                              <div className="mt-1 text-5xl leading-none font-semibold text-white">
                                {matchPct}
                              </div>
                            </div>
                          </div>

                          {isPro ? (
                            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div className="rounded-2xl border border-amber-500/15 bg-amber-500/8 px-4 py-3">
                                <div className="text-xs text-gray-400 mb-1">Risk</div>
                                <div className="text-2xl text-white font-semibold">
                                  {riskMetric != null ? riskMetric : "—"}
                                </div>
                              </div>

                              <div className="rounded-2xl border border-blue-500/15 bg-blue-500/8 px-4 py-3">
                                <div className="text-xs text-gray-400 mb-1">Ekip</div>
                                <div className="text-2xl text-white font-semibold">
                                  {teamMetric != null ? teamMetric : "—"}
                                </div>
                              </div>

                              <div className="rounded-2xl border border-violet-500/15 bg-violet-500/8 px-4 py-3">
                                <div className="text-xs text-gray-400 mb-1">Market</div>
                                <div className="text-2xl text-white font-semibold">
                                  {marketMetric != null ? marketMetric : "—"}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-5 flex items-center justify-between gap-4 flex-wrap">
                              <div className="flex flex-wrap gap-2">
                                {teaserPills.map((pill, idx) => (
                                  <Badge
                                    key={idx}
                                    className="rounded-full bg-white/[0.04] text-gray-300 border border-white/10 px-3 py-1"
                                  >
                                    {pill}
                                  </Badge>
                                ))}
                              </div>

                              <Button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowProModal(true);
                                }}
                                className="rounded-xl bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white shrink-0"
                                size="sm"
                              >
                                <Crown className="h-4 w-4 mr-2" />
                                Pro ile aç
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {!isPro ? (
                <div className="px-5 py-4 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <div className="text-sm text-white font-medium">Daha derin eşleşme görünürlüğü aç</div>
                    <div className="text-xs text-gray-400 mt-1">
                      MatchScore™ breakdown, risk, ekip ve market metriklerini Pro ile görüntüle.
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={() => navigate("/investor/billing/checkout")}
                    className="rounded-xl bg-gradient-to-r from-green-600 to-yellow-600 hover:opacity-90 text-white"
                  >
                    <Crown className="h-4 w-4 mr-2" />
                    Pro’ya Geç
                  </Button>
                </div>
              ) : null}
            </div>
          </div>

          {/* RIGHT */}
          <div className="col-span-12 lg:col-span-3 space-y-6">
            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Calendar className="h-5 w-5" />
                  Toplantılar
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {upcomingMeetings.map((meeting, i) => (
                  <div
                    key={meeting.id ?? i}
                    onClick={() => handleViewMeeting(meeting)}
                    className="p-4 rounded-lg border border-gray-700/50 hover:border-green-500/50 transition-all cursor-pointer"
                  >
                    <p className="text-sm text-white mb-1">{meeting.type}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Calendar className="h-3 w-3" />
                      <span>
                        {meeting.date} • {meeting.time}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge className={meeting.meetingType === "Video" ? "bg-green-500/20 text-green-300" : "bg-yellow-500/20 text-yellow-300"}>{meeting.meetingType}</Badge>
                      <Badge className={meeting.status === "confirmed" ? "bg-green-500/20 text-green-300" : "bg-yellow-500/20 text-yellow-300"}>
                        {meeting.status === "confirmed" ? "Onaylandı" : "Beklemede"}
                      </Badge>
                    </div>
                  </div>
                ))}

                {!loading && upcomingMeetings.length === 0 && <div className="text-sm text-gray-400">Yaklaşan toplantı yok.</div>}
              </CardContent>
            </Card>

            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-green-400" />
                  Yatırımcı Profil Skoru
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center mb-4">
                  <div className="text-5xl text-white mb-2">{investorProfileScore}</div>
                  <Progress value={investorProfileScore} className="h-2 mb-3" />
                  <p className="text-sm text-gray-400">Yatırım tercihleri, portföy stratejisi ve sektör odağı bazlı genel uyumluluk skorunuz</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Rocket className="h-5 w-5" />
                  Hızlı Eylemler
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button type="button" onClick={testUpdateMatch} className="w-full bg-blue-600 hover:bg-blue-700 text-white justify-start">
                  TEST: Match status → contacted
                </Button>
                <Button className="w-full bg-[#0f172a] hover:bg-[#1e293b] text-white border border-gray-700 justify-start">
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Pazar Raporu
                </Button>
                <Button className="w-full bg-[#0f172a] hover:bg-[#1e293b] text-white border border-gray-700 justify-start">
                  <Users className="h-4 w-4 mr-2" />
                  Portföy Analizi
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}