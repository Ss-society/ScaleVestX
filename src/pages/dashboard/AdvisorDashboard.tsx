import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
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
  Star,
  TrendingUp,
  Users,
  Target,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  Briefcase,
  BookOpen,
  Zap,
  Lightbulb,
  Edit,
  Send,
  Video,
  DollarSign,
  PlayCircle,
  Plus,
  Download,
  Share2,
} from "lucide-react";

/** -----------------------------
 *  Minimal UI Primitives
 *  ----------------------------- */

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("rounded-2xl", className)}>{children}</div>;
}

function CardHeader({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("p-6 pb-0", className)}>{children}</div>;
}

function CardTitle({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("font-semibold", className)}>{children}</div>;
}

function CardContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("p-6", className)}>{children}</div>;
}

function Badge({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs",
        className
      )}
    >
      {children}
    </span>
  );
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "solid" | "outline" | "ghost";
  size?: "sm" | "md" | "lg" | "icon";
};

function Button({
  className,
  variant = "solid",
  size = "md",
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center rounded-xl font-medium transition focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-50 disabled:pointer-events-none";
  const variants: Record<string, string> = {
    solid:
      "bg-indigo-600 hover:bg-indigo-700 text-white border border-transparent",
    outline:
      "bg-transparent hover:bg-white/5 text-white border border-gray-700",
    ghost:
      "bg-transparent hover:bg-white/5 text-white border border-transparent",
  };
  const sizes: Record<string, string> = {
    sm: "h-9 px-3 text-sm",
    md: "h-10 px-4 text-sm",
    lg: "h-12 px-5 text-base",
    icon: "h-10 w-10",
  };

  return (
    <button
      {...props}
      className={cn(base, variants[variant], sizes[size], className)}
    />
  );
}

function Progress({
  value,
  className,
}: {
  value?: number;
  className?: string;
}) {
  const v = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div
      className={cn("w-full rounded-full bg-white/10 overflow-hidden", className)}
    >
      <div
        className="h-full bg-gradient-to-r from-indigo-500 to-purple-500"
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "w-full min-h-[110px] rounded-xl border border-gray-700 bg-[#0f172a] px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30",
        className
      )}
    />
  );
}

function Avatar({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      {children}
    </div>
  );
}

function AvatarFallback({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex items-center justify-center w-full h-full", className)}>
      {children}
    </div>
  );
}

function Dialog({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200]">
      <button
        type="button"
        aria-label="close dialog overlay"
        className="absolute inset-0 bg-black/70 cursor-default"
        onClick={() => onOpenChange(false)}
      />
      <div className="absolute inset-0 flex items-center justify-center p-4 pointer-events-none">
        <div className="w-full flex items-center justify-center pointer-events-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

function DialogContent({
  className,
  children,
  onClose,
}: {
  className?: string;
  children: React.ReactNode;
  onClose?: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className={cn(
        "relative w-full max-h-[85vh] overflow-auto rounded-2xl border border-gray-700 bg-[#1e293b] shadow-2xl",
        className
      )}
      onClick={(e) => e.stopPropagation()}
    >
      {onClose && (
        <button
          type="button"
          aria-label="Kapat"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 h-10 w-10 rounded-xl border border-gray-700 bg-[#0f172a] text-gray-300 hover:text-white hover:border-indigo-500/50"
        >
          ✕
        </button>
      )}
      {children}
    </div>
  );
}

function DialogHeader({ children }: { children: React.ReactNode }) {
  return <div className="p-6 pb-0">{children}</div>;
}

function DialogTitle({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("text-xl font-semibold", className)}>{children}</div>;
}

function DialogDescription({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("mt-2 text-sm", className)}>{children}</div>;
}

function DialogFooter({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("p-6 pt-4 flex justify-end gap-2", className)}>{children}</div>;
}

function toastSuccess(msg: string) {
  window.alert(msg);
}

function toastInfo(msg: string) {
  window.alert(msg);
}

function toastError(msg: string) {
  window.alert(msg);
}

/** -----------------------------
 *  Types
 *  ----------------------------- */

type AdvisorProfileRow = {
  id: string;
  user_id: string;
  display_name: string;
  title: string | null;
  contact_email: string | null;
  short_bio: string | null;
  years_experience_text: string | null;
  rating_avg: number | null;
  rating_count: number | null;
  is_premium: boolean;
  plan_code: "free" | "pro" | "premium";
};

type AdvisorExpertiseRow = {
  advisor_profile_id: string;
  expertise_name: string;
  sort_order: number;
};

type AdvisorClientRow = {
  id: string;
  advisor_profile_id: string;
  client_name: string;
  founder_name: string | null;
  company_stage: string | null;
  sector_text: string | null;
};

type AdvisorProjectRow = {
  id: string;
  advisor_profile_id: string;
  client_id: string | null;
  project_name: string;
  sector_text: string | null;
  stage_text: string | null;
  progress_pct: number;
  next_milestone_text: string | null;
  next_milestone_impact_text: string | null;
  critical_next_step_text: string | null;
  recent_impact_text: string | null;
  project_start_date: string | null;
  sessions_completed: number;
  total_sessions: number;
  revenue_amount: number | null;
  revenue_currency: string;
  status: string;
};

type AdvisorProjectScoreRow = {
  advisor_project_id: string;
  investment_readiness_score: number | null;
  data_room_health_score: number | null;
  match_score_before: number | null;
  match_score_after: number | null;
};

type AdvisorMeetingRow = {
  id: string;
  advisor_profile_id: string;
  client_id: string | null;
  advisor_project_id: string | null;
  title: string;
  topic_text: string | null;
  meeting_type: string;
  starts_at: string;
  ends_at: string | null;
  meeting_link: string | null;
  location_text: string | null;
  status: string;
};

type AdvisorMessageRow = {
  id: string;
  advisor_profile_id: string;
  client_id: string | null;
  advisor_project_id: string | null;
  sender_type: string;
  sender_name: string | null;
  message_text: string;
  is_read: boolean;
  created_at: string;
};

type AdvisorResourceRow = {
  id: string;
  advisor_profile_id: string;
  resource_title: string;
  resource_type: string | null;
  file_url: string | null;
  download_count: number;
  is_active: boolean;
  sort_order: number;
};

type AdvisorMonthlyEarningRow = {
  id: string;
  advisor_profile_id: string;
  year_num: number;
  month_num: number;
  amount: number;
  currency_code: string;
};

type DashboardMessage = {
  id: string;
  name: string;
  founder: string;
  message: string;
  time: string;
  unread: boolean;
  unreadCount: number;
  sector: string;
  clientId: string | null;
  advisorProjectId: string | null;
  lastCreatedAt: string | null;
};

type DashboardMeeting = {
  id: string;
  title: string;
  client: string;
  founder: string;
  date: string;
  time: string;
  type: string;
  meetingLink?: string;
  location?: string;
  topic: string;
  clientId: string | null;
  advisorProjectId: string | null;
};

type DashboardProject = {
  id: string;
  name: string;
  sector: string;
  stage: string;
  progress: number;
  nextMilestone: string;
  nextMilestoneImpact: string;
  criticalNextStep: string;
  investmentReadinessScore: number;
  dataRoomHealthScore: number;
  matchScoreBefore: number;
  matchScoreAfter: number;
  recentImpact: string;
  startDate: string;
  sessionsCompleted: number;
  totalSessions: number;
  revenue: string;
  clientId: string | null;
};

type DashboardResource = {
  id: string;
  title: string;
  type: string;
  downloads: number;
  fileUrl?: string | null;
};

type DashboardMetric = {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
};

/** -----------------------------
 *  Helpers
 *  ----------------------------- */

function formatDateTR(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTimeTR(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateTimeTR(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatRelativeTR(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";

  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  const hours = Math.floor(diffMs / 3600000);
  const days = Math.floor(diffMs / 86400000);

  if (mins < 60) return `${Math.max(mins, 1)} dk önce`;
  if (hours < 24) return `${hours} sa önce`;
  if (days < 7) return `${days} g önce`;
  return formatDateTR(value);
}

function currencyTRY(amount?: number | null) {
  if (amount == null) return "₺0";
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getInitials(name?: string | null) {
  if (!name) return "AD";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

function safeNumber(value?: number | null) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** -----------------------------
 *  Page
 *  ----------------------------- */

export function AdvisorDashboard() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);

  const [advisorProfile, setAdvisorProfile] = useState<AdvisorProfileRow | null>(null);
  const [advisorExpertise, setAdvisorExpertise] = useState<AdvisorExpertiseRow[]>([]);
  const [advisorClients, setAdvisorClients] = useState<AdvisorClientRow[]>([]);
  const [advisorProjectsRaw, setAdvisorProjectsRaw] = useState<AdvisorProjectRow[]>([]);
  const [advisorProjectScores, setAdvisorProjectScores] = useState<AdvisorProjectScoreRow[]>([]);
  const [advisorMeetingsRaw, setAdvisorMeetingsRaw] = useState<AdvisorMeetingRow[]>([]);
  const [advisorMessagesRaw, setAdvisorMessagesRaw] = useState<AdvisorMessageRow[]>([]);
  const [advisorResourcesRaw, setAdvisorResourcesRaw] = useState<AdvisorResourceRow[]>([]);
  const [advisorMonthlyEarningsRaw, setAdvisorMonthlyEarningsRaw] = useState<
    AdvisorMonthlyEarningRow[]
  >([]);

  const [isPro, setIsPro] = useState(false);
  const [hasPendingRequest, setHasPendingRequest] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [showProfileEditDialog, setShowProfileEditDialog] = useState(false);
  const [showMessageDialog, setShowMessageDialog] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<DashboardMessage | null>(null);
  const [showMeetingDialog, setShowMeetingDialog] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<DashboardMeeting | null>(null);
  const [showProjectDetailDialog, setShowProjectDetailDialog] = useState(false);
  const [selectedProject, setSelectedProject] = useState<DashboardProject | null>(null);
  const [showNewAdvisoryDialog, setShowNewAdvisoryDialog] = useState(false);
  const [showAddClientDialog, setShowAddClientDialog] = useState(false);
  const [showResourceDialog, setShowResourceDialog] = useState(false);

  const [profileForm, setProfileForm] = useState({
    displayName: "",
    title: "",
    contactEmail: "",
    yearsExperience: "",
    shortBio: "",
    expertiseCsv: "",
  });

  const [replyText, setReplyText] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [creatingClient, setCreatingClient] = useState(false);
  const [creatingAdvisory, setCreatingAdvisory] = useState(false);

  const [clientForm, setClientForm] = useState({
    clientName: "",
    founderName: "",
    sector: "",
    stage: "",
  });

  const [newProjectForm, setNewProjectForm] = useState({
    clientId: "",
    projectName: "",
    advisoryType: "",
    nextMilestone: "",
    nextMilestoneImpact: "",
    criticalNextStep: "",
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);

    const { data: authData, error: authError } = await supabase.auth.getUser();
    const user = authData?.user;

    if (authError || !user) {
      setLoading(false);
      return;
    }

    const { data: profileRow, error: profileError } = await supabase
      .from("advisor_profiles")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profileRow) {
      console.log("advisorDashboard:profileRow", { profileRow, profileError });
      setLoading(false);
      return;
    }

    const advisorProfileId = profileRow.id;

    const { data: pendingReq, error: pendingReqError } = await supabase
      .from("advisor_plan_requests")
      .select("id")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .limit(1);

    if (pendingReqError) {
      console.log("advisorDashboard:pendingReqError", pendingReqError);
    }

    setHasPendingRequest(!!pendingReq && pendingReq.length > 0);

    const [
      expertiseRes,
      clientsRes,
      projectsRes,
      meetingsRes,
      messagesRes,
      resourcesRes,
      earningsRes,
    ] = await Promise.all([
      supabase
        .from("advisor_profile_expertise")
        .select("advisor_profile_id, expertise_name, sort_order")
        .eq("advisor_profile_id", advisorProfileId)
        .order("sort_order", { ascending: true }),

      supabase
        .from("advisor_clients")
        .select("*")
        .eq("advisor_profile_id", advisorProfileId)
        .eq("is_active", true)
        .order("created_at", { ascending: false }),

      supabase
        .from("advisor_projects")
        .select("*")
        .eq("advisor_profile_id", advisorProfileId)
        .eq("status", "active")
        .order("created_at", { ascending: false }),

      supabase
        .from("advisor_meetings")
        .select("*")
        .eq("advisor_profile_id", advisorProfileId)
        .eq("status", "scheduled")
        .order("starts_at", { ascending: true }),

      supabase
        .from("advisor_messages")
        .select("*")
        .eq("advisor_profile_id", advisorProfileId)
        .order("created_at", { ascending: false })
        .limit(20),

      supabase
        .from("advisor_resources")
        .select("*")
        .eq("advisor_profile_id", advisorProfileId)
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),

      supabase
        .from("advisor_monthly_earnings")
        .select("*")
        .eq("advisor_profile_id", advisorProfileId)
        .order("year_num", { ascending: true })
        .order("month_num", { ascending: true }),
    ]);

    const projectsData = (projectsRes.data || []) as AdvisorProjectRow[];
    const projectIds = projectsData.map((p) => p.id);

    let scoresData: AdvisorProjectScoreRow[] = [];
    if (projectIds.length > 0) {
      const { data: scoreRows } = await supabase
        .from("advisor_project_scores")
        .select("*")
        .in("advisor_project_id", projectIds);

      scoresData = (scoreRows || []) as AdvisorProjectScoreRow[];
    }

    setAdvisorProfile(profileRow as AdvisorProfileRow);
    setAdvisorExpertise((expertiseRes.data || []) as AdvisorExpertiseRow[]);
    setAdvisorClients((clientsRes.data || []) as AdvisorClientRow[]);
    setAdvisorProjectsRaw(projectsData);
    setAdvisorProjectScores(scoresData);
    setAdvisorMeetingsRaw((meetingsRes.data || []) as AdvisorMeetingRow[]);
    setAdvisorMessagesRaw((messagesRes.data || []) as AdvisorMessageRow[]);
    setAdvisorResourcesRaw((resourcesRes.data || []) as AdvisorResourceRow[]);
    setAdvisorMonthlyEarningsRaw((earningsRes.data || []) as AdvisorMonthlyEarningRow[]);

    const currentPlan = (profileRow.plan_code || "free") as "free" | "pro" | "premium";
    setIsPro(currentPlan === "pro" || currentPlan === "premium");

    setProfileForm({
      displayName: profileRow.display_name || "",
      title: profileRow.title || "",
      contactEmail: profileRow.contact_email || "",
      yearsExperience: profileRow.years_experience_text || "",
      shortBio: profileRow.short_bio || "",
      expertiseCsv: ((expertiseRes.data || []) as AdvisorExpertiseRow[])
        .map((x) => x.expertise_name)
        .join(", "),
    });

    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const clientMap = useMemo(() => {
    return new Map(advisorClients.map((c) => [c.id, c]));
  }, [advisorClients]);

  const projectScoreMap = useMemo(() => {
    return new Map(advisorProjectScores.map((s) => [s.advisor_project_id, s]));
  }, [advisorProjectScores]);

  const messages = useMemo<DashboardMessage[]>(() => {
    const grouped = new Map<string, AdvisorMessageRow[]>();

    for (const msg of advisorMessagesRaw) {
      const key = `${msg.client_id || "no-client"}::${msg.advisor_project_id || "no-project"}`;
      const arr = grouped.get(key) || [];
      arr.push(msg);
      grouped.set(key, arr);
    }

    const result: DashboardMessage[] = [];

    for (const [key, thread] of grouped.entries()) {
      const sorted = [...thread].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      const latest = sorted[0];
      const client = latest.client_id ? clientMap.get(latest.client_id) : null;

      const unreadCount = thread.filter(
        (m) => !m.is_read && m.sender_type !== "advisor"
      ).length;

      result.push({
        id: key,
        name: client?.client_name || "Müşteri",
        founder: client?.founder_name || "—",
        message: latest.message_text,
        time: formatRelativeTR(latest.created_at),
        unread: unreadCount > 0,
        unreadCount,
        sector: client?.sector_text || "—",
        clientId: latest.client_id,
        advisorProjectId: latest.advisor_project_id,
        lastCreatedAt: latest.created_at,
      });
    }

    return result.sort((a, b) => {
      const aa = a.lastCreatedAt ? new Date(a.lastCreatedAt).getTime() : 0;
      const bb = b.lastCreatedAt ? new Date(b.lastCreatedAt).getTime() : 0;
      return bb - aa;
    });
  }, [advisorMessagesRaw, clientMap]);

  const selectedConversationMessages = useMemo(() => {
    if (!selectedMessage) return [];

    return [...advisorMessagesRaw]
      .filter((msg) => {
        const sameClient = (msg.client_id || null) === (selectedMessage.clientId || null);
        const sameProject =
          (msg.advisor_project_id || null) === (selectedMessage.advisorProjectId || null);
        return sameClient && sameProject;
      })
      .sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
  }, [advisorMessagesRaw, selectedMessage]);

  const upcomingMeetings = useMemo<DashboardMeeting[]>(() => {
    return advisorMeetingsRaw.map((meeting) => {
      const client = meeting.client_id ? clientMap.get(meeting.client_id) : null;

      return {
        id: meeting.id,
        title: meeting.title,
        client: client?.client_name || "Müşteri",
        founder: client?.founder_name || "—",
        date: formatDateTR(meeting.starts_at),
        time: formatTimeTR(meeting.starts_at),
        type: meeting.meeting_type === "office" ? "Ofis" : "Video",
        meetingLink: meeting.meeting_link || undefined,
        location: meeting.location_text || undefined,
        topic: meeting.topic_text || "—",
        clientId: meeting.client_id,
        advisorProjectId: meeting.advisor_project_id,
      };
    });
  }, [advisorMeetingsRaw, clientMap]);

  const activeProjects = useMemo<DashboardProject[]>(() => {
    return advisorProjectsRaw.map((project) => {
      const score = projectScoreMap.get(project.id);

      return {
        id: project.id,
        name: project.project_name,
        sector: project.sector_text || "—",
        stage: project.stage_text || "—",
        progress: safeNumber(project.progress_pct),
        nextMilestone: project.next_milestone_text || "—",
        nextMilestoneImpact: project.next_milestone_impact_text || "—",
        criticalNextStep: project.critical_next_step_text || "—",
        investmentReadinessScore: safeNumber(score?.investment_readiness_score),
        dataRoomHealthScore: safeNumber(score?.data_room_health_score),
        matchScoreBefore: safeNumber(score?.match_score_before),
        matchScoreAfter: safeNumber(score?.match_score_after),
        recentImpact: project.recent_impact_text || "—",
        startDate: project.project_start_date
          ? formatDateTR(project.project_start_date)
          : "—",
        sessionsCompleted: safeNumber(project.sessions_completed),
        totalSessions: safeNumber(project.total_sessions),
        revenue: currencyTRY(project.revenue_amount),
        clientId: project.client_id,
      };
    });
  }, [advisorProjectsRaw, projectScoreMap]);

  const impactMetrics = useMemo<DashboardMetric[]>(() => {
    const totalProjects = advisorProjectsRaw.length;
    const totalSessions = advisorProjectsRaw.reduce(
      (sum, p) => sum + safeNumber(p.sessions_completed),
      0
    );

    const avgMatch =
      advisorProjectScores.length > 0
        ? Math.round(
            advisorProjectScores.reduce(
              (sum, s) => sum + safeNumber(s.match_score_after),
              0
            ) / advisorProjectScores.length
          )
        : 0;

    return [
      { label: "Toplam Mentorluk", value: String(totalProjects), icon: Users },
      { label: "Aktif Proje", value: String(totalProjects), icon: Target },
      { label: "Danışmanlık Saati", value: String(totalSessions), icon: Clock },
      { label: "Ortalama Skor", value: String(avgMatch), icon: Star },
    ];
  }, [advisorProjectsRaw, advisorProjectScores]);

  const monthlyEarnings = useMemo(() => {
    const monthNames = [
      "Oca",
      "Şub",
      "Mar",
      "Nis",
      "May",
      "Haz",
      "Tem",
      "Ağu",
      "Eyl",
      "Eki",
      "Kas",
      "Ara",
    ];

    return advisorMonthlyEarningsRaw.map((item) => ({
      month: monthNames[item.month_num - 1] || String(item.month_num),
      amount: item.amount || 0,
    }));
  }, [advisorMonthlyEarningsRaw]);

  const resources = useMemo<DashboardResource[]>(() => {
    return advisorResourcesRaw.map((r) => ({
      id: r.id,
      title: r.resource_title,
      type: r.resource_type || "Resource",
      downloads: r.download_count || 0,
      fileUrl: r.file_url,
    }));
  }, [advisorResourcesRaw]);

  const unreadCount = useMemo(
    () => messages.filter((m) => m.unread).length,
    [messages]
  );

  const expertiseLabel = useMemo(() => {
    if (advisorExpertise.length === 0) return "—";
    return advisorExpertise.map((x) => x.expertise_name).join(" • ");
  }, [advisorExpertise]);

  const currentMonthTotal = useMemo(() => {
    if (advisorMonthlyEarningsRaw.length === 0) return 0;
    const latest = advisorMonthlyEarningsRaw[advisorMonthlyEarningsRaw.length - 1];
    return safeNumber(latest.amount);
  }, [advisorMonthlyEarningsRaw]);

  const profileAvatarText = useMemo(
    () => getInitials(advisorProfile?.display_name),
    [advisorProfile?.display_name]
  );

  const currentPlan = (advisorProfile?.plan_code || "free") as "free" | "pro" | "premium";
  const isPremiumPlan = currentPlan === "premium";
  const isExpertPlan = currentPlan === "pro";

  const handleEditProfile = () => {
    if (advisorProfile) {
      setProfileForm({
        displayName: advisorProfile.display_name || "",
        title: advisorProfile.title || "",
        contactEmail: advisorProfile.contact_email || "",
        yearsExperience: advisorProfile.years_experience_text || "",
        shortBio: advisorProfile.short_bio || "",
        expertiseCsv: advisorExpertise.map((x) => x.expertise_name).join(", "),
      });
    }
    setShowProfileEditDialog(true);
  };

  const handleSaveProfile = async () => {
    if (!advisorProfile) return;

    const displayName = profileForm.displayName.trim();
    if (!displayName) {
      toastError("İsim alanı boş bırakılamaz.");
      return;
    }

    setSavingProfile(true);

    try {
      const { error: updateProfileError } = await supabase
        .from("advisor_profiles")
        .update({
          display_name: displayName,
          title: profileForm.title.trim() || null,
          contact_email: profileForm.contactEmail.trim() || null,
          years_experience_text: profileForm.yearsExperience.trim() || null,
          short_bio: profileForm.shortBio.trim() || null,
        })
        .eq("id", advisorProfile.id);

      if (updateProfileError) throw updateProfileError;

      const parsedExpertise = profileForm.expertiseCsv
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);

      const dedupedExpertise = Array.from(new Set(parsedExpertise));

      const { error: deleteExpError } = await supabase
        .from("advisor_profile_expertise")
        .delete()
        .eq("advisor_profile_id", advisorProfile.id);

      if (deleteExpError) throw deleteExpError;

      if (dedupedExpertise.length > 0) {
        const rows = dedupedExpertise.map((expertise_name, index) => ({
          advisor_profile_id: advisorProfile.id,
          expertise_name,
          sort_order: index + 1,
        }));

        const { error: insertExpError } = await supabase
          .from("advisor_profile_expertise")
          .insert(rows);

        if (insertExpError) throw insertExpError;
      }

      toastSuccess("Profil güncellendi!");
      setShowProfileEditDialog(false);
      await loadDashboard();
    } catch (error: any) {
      toastError(error?.message || "Profil güncellenemedi.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleOpenMessage = async (msg: DashboardMessage) => {
    setSelectedMessage(msg);
    setReplyText("");
    setShowMessageDialog(true);

    const unreadThreadMessages = advisorMessagesRaw.filter(
      (item) =>
        (item.client_id || null) === (msg.clientId || null) &&
        (item.advisor_project_id || null) === (msg.advisorProjectId || null) &&
        !item.is_read &&
        item.sender_type !== "advisor"
    );

    if (unreadThreadMessages.length === 0) return;

    const ids = unreadThreadMessages.map((x) => x.id);

    const { error } = await supabase
      .from("advisor_messages")
      .update({ is_read: true })
      .in("id", ids);

    if (!error) {
      setAdvisorMessagesRaw((prev) =>
        prev.map((item) =>
          ids.includes(item.id) ? { ...item, is_read: true } : item
        )
      );
    }
  };

  const handleReplyMessage = async () => {
    if (!advisorProfile || !selectedMessage) return;

    const text = replyText.trim();
    if (!text) {
      toastError("Mesaj boş gönderilemez.");
      return;
    }

    setSendingReply(true);

    try {
      const payload = {
        advisor_profile_id: advisorProfile.id,
        client_id: selectedMessage.clientId,
        advisor_project_id: selectedMessage.advisorProjectId,
        sender_type: "advisor",
        sender_name: advisorProfile.display_name || "Danışman",
        message_text: text,
        is_read: true,
      };

      const { data, error } = await supabase
        .from("advisor_messages")
        .insert(payload)
        .select("*")
        .single();

      if (error) throw error;

      if (data) {
        setAdvisorMessagesRaw((prev) => [...prev, data as AdvisorMessageRow]);
      }

      setReplyText("");
      toastSuccess("Mesaj gönderildi!");
    } catch (error: any) {
      toastError(error?.message || "Mesaj gönderilemedi.");
    } finally {
      setSendingReply(false);
    }
  };

  const handleViewMeeting = (meeting: DashboardMeeting) => {
    setSelectedMeeting(meeting);
    setShowMeetingDialog(true);
  };

  const handleJoinMeeting = (meeting: DashboardMeeting) => {
    if (meeting.meetingLink) {
      toastInfo("Toplantıya katılıyorsunuz...");
      window.open(meeting.meetingLink, "_blank", "noopener,noreferrer");
    } else {
      toastInfo(`Toplantı yeri: ${meeting.location || "—"}`);
    }
  };

  const handleViewProjectDetail = (project: DashboardProject) => {
    setSelectedProject(project);
    setShowProjectDetailDialog(true);
  };

 const handleSendProjectMessage = (project: DashboardProject) => {
    const client = project.clientId ? clientMap.get(project.clientId) : null;

    const draftMessage: DashboardMessage = {
      id: `draft-${project.id}`,
      name: client?.client_name || project.name,
      founder: client?.founder_name || "—",
      message: "",
      time: "Şimdi",
      unread: false,
      unreadCount: 0,
      sector: client?.sector_text || project.sector || "—",
      clientId: project.clientId,
      advisorProjectId: project.id,
      lastCreatedAt: null,
    };

    setSelectedMessage(draftMessage);
    setReplyText("");
    setShowMessageDialog(true);
  };

  const handleGenerateReport = (project: DashboardProject) => {
    toastInfo(`${project.name} için rapor oluşturuluyor...`);
  };

  const handleNewAdvisory = () => {
    setNewProjectForm({
      clientId: "",
      projectName: "",
      advisoryType: "",
      nextMilestone: "",
      nextMilestoneImpact: "",
      criticalNextStep: "",
    });
    setShowNewAdvisoryDialog(true);
  };

  const handleAddClient = () => {
    setClientForm({
      clientName: "",
      founderName: "",
      sector: "",
      stage: "",
    });
    setShowAddClientDialog(true);
  };

  const handleCreateClient = async () => {
    if (!advisorProfile) return;

    const clientName = clientForm.clientName.trim();
    if (!clientName) {
      toastError("Müşteri adı zorunludur.");
      return;
    }

    setCreatingClient(true);

    try {
      const { data: existingClient, error: existingErr } = await supabase
        .from("advisor_clients")
        .select("id")
        .eq("advisor_profile_id", advisorProfile.id)
        .eq("client_name", clientName)
        .limit(1)
        .maybeSingle();

      if (existingErr) throw existingErr;

      if (existingClient?.id) {
        toastError("Bu müşteri zaten kayıtlı.");
        setCreatingClient(false);
        return;
      }

      const payload = {
        advisor_profile_id: advisorProfile.id,
        client_name: clientName,
        founder_name: clientForm.founderName.trim() || null,
        company_stage: clientForm.stage.trim() || null,
        sector_text: clientForm.sector.trim() || null,
        is_active: true,
      };

      const { error } = await supabase.from("advisor_clients").insert(payload);
      if (error) throw error;

      toastSuccess("Müşteri başarıyla eklendi!");
      setShowAddClientDialog(false);
      await loadDashboard();
    } catch (error: any) {
      toastError(error?.message || "Müşteri eklenemedi.");
    } finally {
      setCreatingClient(false);
    }
  };

  const handleCreateAdvisory = async () => {
    if (!advisorProfile) return;

    const clientId = newProjectForm.clientId.trim();
    const projectName = newProjectForm.projectName.trim();

    if (!clientId || !projectName) {
      toastError("Müşteri ve proje adı zorunludur.");
      return;
    }

    const selectedClient = advisorClients.find((c) => c.id === clientId);
    if (!selectedClient) {
      toastError("Geçerli bir müşteri seçin.");
      return;
    }

    setCreatingAdvisory(true);

    try {
      const payload = {
        advisor_profile_id: advisorProfile.id,
        client_id: clientId,
        project_name: projectName,
        sector_text: selectedClient.sector_text || null,
        stage_text: selectedClient.company_stage || null,
        progress_pct: 0,
        next_milestone_text: newProjectForm.nextMilestone.trim() || null,
        next_milestone_impact_text: newProjectForm.nextMilestoneImpact.trim() || null,
        critical_next_step_text: newProjectForm.criticalNextStep.trim() || null,
        recent_impact_text: newProjectForm.advisoryType.trim()
          ? `${newProjectForm.advisoryType.trim()} danışmanlığı başlatıldı`
          : "Danışmanlık süreci başlatıldı",
        project_start_date: new Date().toISOString(),
        sessions_completed: 0,
        total_sessions: 0,
        revenue_amount: 0,
        revenue_currency: "TRY",
        status: "active",
      };

      const { error } = await supabase.from("advisor_projects").insert(payload);
      if (error) throw error;

      toastSuccess("Yeni danışmanlık projesi oluşturuldu!");
      setShowNewAdvisoryDialog(false);
      await loadDashboard();
    } catch (error: any) {
      toastError(error?.message || "Yeni proje oluşturulamadı.");
    } finally {
      setCreatingAdvisory(false);
    }
  };

  const handleOpenResources = () => setShowResourceDialog(true);

  const handleDownloadResource = (resource: DashboardResource) => {
    if (resource.fileUrl) {
      window.open(resource.fileUrl, "_blank", "noopener,noreferrer");
      return;
    }
    toastInfo(`"${resource.title}" indiriliyor...`);
  };

  const handleOpenSettings = () => navigate("/settings");

  const handleOpenNotifications = () => toastInfo("Bildirimler açıldı");

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      navigate("/login?type=advisor", { replace: true });
    } catch {
      navigate("/login?type=advisor", { replace: true });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center text-white">
        Dashboard yükleniyor...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] relative">
      <div className="fixed inset-0 bg-[linear-gradient(to_right,rgba(99,102,241,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(99,102,241,0.03)_1px,transparent_1px)] bg-[size:4rem_4rem]" />

      <header className="bg-[#1e293b] border-b border-gray-700/50 sticky top-0 z-50 backdrop-blur-sm bg-opacity-95">
        <div className="px-6 py-4 flex items-center justify-between relative">
          <div className="flex items-center gap-4">
            <Link to="/">
              <span className="text-2xl bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                ScaleVestX
              </span>
            </Link>
            <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">
              Danışman
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            {hasPendingRequest ? (
              <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30 px-4 py-2">
                ⏳ İncelemede
              </Badge>
            ) : !isPro ? (
              <Button
                onClick={() => setShowProModal(true)}
                className="shadow-lg shadow-indigo-500/20"
              >
                <Crown className="h-4 w-4 mr-2" />
                Paketi Yükselt
              </Button>
            ) : (
              <Badge className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-4 py-2 border-transparent">
                <Crown className="h-4 w-4" />
                {isPremiumPlan ? "Vitrin Plan" : "Uzman Plan"}
              </Badge>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="text-gray-400 hover:text-indigo-400 relative"
              onClick={handleOpenNotifications}
              aria-label="notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 h-2 w-2 bg-purple-500 rounded-full" />
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="text-gray-400 hover:text-indigo-400"
              onClick={handleOpenSettings}
              aria-label="settings"
            >
              <Settings className="h-5 w-5" />
            </Button>

            <Button variant="ghost" className="text-gray-400 hover:text-indigo-400" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Çıkış
            </Button>
          </div>
        </div>
      </header>

      <Dialog open={showProModal && !hasPendingRequest} onOpenChange={setShowProModal}>
        <DialogContent className="sm:max-w-2xl" onClose={() => setShowProModal(false)}>
          <DialogHeader>
            <DialogTitle className="text-3xl bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              Danışman Paketleri
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              Uzman veya Vitrin planına geçerek Görünürlüğünüzü artırın ve Premium özelliklerle erişiminizi genişletin
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              {[
                "Öncelikli Listelemede Yer Alma",
                "Sınırsız Proje Erişimi",
                "Gelişmiş Analitik Dashboard",
                "Otomatik Eşleştirme",
                "Video Danışmanlık Desteği",
                "Özel Rozet ve Profil",
                "Aylık Gelir Raporu",
                "7/24 Öncelikli Destek",
              ].map((feature, i) => (
                <div key={i} className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-purple-500" />
                  <span className="text-gray-300">{feature}</span>
                </div>
              ))}
            </div>

            <Card className="bg-gradient-to-br from-indigo-950/30 to-purple-950/30 border border-purple-500/30">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-3xl text-white mb-1">Uzman / Vitrin</div>
                    <div className="text-gray-400">Plan seçenekleri Pricing sayfasında</div>
                  </div>
                  <Badge className="bg-purple-500 text-white border-transparent">
                    12 Ay Kullan 10 Ay Öde
                  </Badge>
                </div>

                <Button
                  onClick={() => {
                    setShowProModal(false);
                    navigate("/advisor/billing?plan=pro");
                  }}
                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-90"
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

      <Dialog open={showProfileEditDialog} onOpenChange={setShowProfileEditDialog}>
        <DialogContent className="sm:max-w-2xl" onClose={() => setShowProfileEditDialog(false)}>
          <DialogHeader>
            <DialogTitle className="text-white">Profili Düzenle</DialogTitle>
            <DialogDescription className="text-gray-400">
              Danışman profil bilgilerinizi güncelleyin
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 grid md:grid-cols-2 gap-4">
            <Field
              label="İsim"
              value={profileForm.displayName}
              onChange={(e) =>
                setProfileForm((prev) => ({ ...prev, displayName: e.target.value }))
              }
            />
            <Field
              label="Unvan"
              value={profileForm.title}
              onChange={(e) =>
                setProfileForm((prev) => ({ ...prev, title: e.target.value }))
              }
            />
            <Field
              label="E-posta"
              value={profileForm.contactEmail}
              onChange={(e) =>
                setProfileForm((prev) => ({ ...prev, contactEmail: e.target.value }))
              }
            />
            <Field
              label="Deneyim (Yıl / Metin)"
              value={profileForm.yearsExperience}
              onChange={(e) =>
                setProfileForm((prev) => ({
                  ...prev,
                  yearsExperience: e.target.value,
                }))
              }
            />
            <div className="md:col-span-2">
              <Field
                label="Uzmanlık Alanları"
                value={profileForm.expertiseCsv}
                onChange={(e) =>
                  setProfileForm((prev) => ({
                    ...prev,
                    expertiseCsv: e.target.value,
                  }))
                }
                placeholder="Örn: Fintech, SaaS, Growth"
              />
            </div>
            <div className="md:col-span-2">
              <p className="text-sm text-gray-300 mb-2">Kısa Biyografi</p>
              <Textarea
                value={profileForm.shortBio}
                onChange={(e) =>
                  setProfileForm((prev) => ({
                    ...prev,
                    shortBio: e.target.value,
                  }))
                }
                placeholder="Kendinizi kısa şekilde tanıtın..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowProfileEditDialog(false)}
              disabled={savingProfile}
            >
              Vazgeç
            </Button>
            <Button onClick={handleSaveProfile} disabled={savingProfile}>
              {savingProfile ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showMessageDialog} onOpenChange={setShowMessageDialog}>
        <DialogContent className="sm:max-w-2xl" onClose={() => setShowMessageDialog(false)}>
          <DialogHeader>
            <DialogTitle className="text-white">{selectedMessage?.name}</DialogTitle>
            <DialogDescription className="text-gray-400">
              {selectedMessage?.founder} • {selectedMessage?.sector}
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-4">
            <div className="rounded-2xl border border-gray-700 bg-[#0f172a] p-4 max-h-[360px] overflow-auto space-y-3">
              {selectedConversationMessages.length === 0 ? (
                <div className="text-sm text-gray-400">
                  Henüz konuşma yok. İlk mesajı siz gönderin.
                </div>
              ) : (
                selectedConversationMessages.map((msg) => {
                  const isAdvisor = msg.sender_type === "advisor";

                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex",
                        isAdvisor ? "justify-end" : "justify-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[80%] rounded-2xl px-4 py-3 border",
                          isAdvisor
                            ? "bg-indigo-600/20 border-indigo-500/30 text-white"
                            : "bg-[#1e293b] border-gray-700 text-gray-200"
                        )}
                      >
                        <div className="text-xs opacity-70 mb-1">
                          {msg.sender_name || (isAdvisor ? "Danışman" : "Müşteri")}
                        </div>
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {msg.message_text}
                        </p>
                        <div className="text-[11px] opacity-60 mt-2">
                          {formatDateTimeTR(msg.created_at)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-3">
              <Textarea
                placeholder="Mesajınızı yazın..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />

              <div className="flex justify-between gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowMessageDialog(false)}
                  disabled={sendingReply}
                >
                  Kapat
                </Button>

                <Button onClick={handleReplyMessage} disabled={sendingReply}>
                  <Send className="h-4 w-4 mr-2" />
                  {sendingReply ? "Gönderiliyor..." : "Gönder"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showMeetingDialog} onOpenChange={setShowMeetingDialog}>
        <DialogContent className="sm:max-w-lg" onClose={() => setShowMeetingDialog(false)}>
          <DialogHeader>
            <DialogTitle className="text-white">{selectedMeeting?.title}</DialogTitle>
            <DialogDescription className="text-gray-400">
              {selectedMeeting?.client} • {selectedMeeting?.founder}
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-3">
            <div className="p-4 bg-[#0f172a] rounded-xl border border-gray-700">
              <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                <Info label="Tarih" value={selectedMeeting?.date} />
                <Info label="Saat" value={selectedMeeting?.time} />
              </div>

              <div className="mb-3">
                <p className="text-gray-400 text-sm mb-1">Konu</p>
                <p className="text-white text-sm">{selectedMeeting?.topic}</p>
              </div>

              <Badge
                className={
                  selectedMeeting?.type === "Video"
                    ? "bg-blue-500/20 text-blue-300 border-blue-500/30"
                    : "bg-purple-500/20 text-purple-300 border-purple-500/30"
                }
              >
                {selectedMeeting?.type}
              </Badge>
            </div>

            {selectedMeeting?.meetingLink && (
              <Button onClick={() => selectedMeeting && handleJoinMeeting(selectedMeeting)} className="w-full">
                <Video className="h-4 w-4 mr-2" />
                Toplantıya Katıl
              </Button>
            )}

            {selectedMeeting?.location && (
              <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/30">
                <p className="text-sm text-indigo-300">{selectedMeeting.location}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showProjectDetailDialog} onOpenChange={setShowProjectDetailDialog}>
        <DialogContent className="sm:max-w-2xl" onClose={() => setShowProjectDetailDialog(false)}>
          <DialogHeader>
            <DialogTitle className="text-white">{selectedProject?.name}</DialogTitle>
            <DialogDescription className="text-gray-400">
              {selectedProject?.sector} • {selectedProject?.stage}
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <MiniStat label="Başlangıç" value={selectedProject?.startDate} />
              <MiniStat
                label="Oturumlar"
                value={`${selectedProject?.sessionsCompleted ?? 0}/${selectedProject?.totalSessions ?? 0}`}
              />
              <MiniStat label="Gelir" value={selectedProject?.revenue} />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-gray-400">Proje İlerlemesi</p>
                <p className="text-sm text-white">{selectedProject?.progress ?? 0}%</p>
              </div>
              <Progress value={selectedProject?.progress} className="h-2" />
            </div>

            <div className="p-4 bg-indigo-500/10 rounded-xl border border-indigo-500/30">
              <p className="text-sm text-gray-400 mb-1">Sonraki Kilometre Taşı</p>
              <p className="text-white">{selectedProject?.nextMilestone}</p>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              onClick={() => selectedProject && handleSendProjectMessage(selectedProject)}
              className="flex-1"
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              Mesaj Gönder
            </Button>
            <Button
              onClick={() => selectedProject && handleGenerateReport(selectedProject)}
              className="flex-1"
              variant="outline"
            >
              <FileText className="h-4 w-4 mr-2" />
              Rapor Oluştur
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddClientDialog} onOpenChange={setShowAddClientDialog}>
        <DialogContent className="sm:max-w-xl" onClose={() => setShowAddClientDialog(false)}>
          <DialogHeader>
            <DialogTitle className="text-white">Yeni Müşteri Ekle</DialogTitle>
            <DialogDescription className="text-gray-400">
              Danışmanlık vereceğiniz müşteri kaydını oluşturun
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 grid md:grid-cols-2 gap-4">
            <Field
              label="Müşteri Adı"
              value={clientForm.clientName}
              onChange={(e) =>
                setClientForm((prev) => ({ ...prev, clientName: e.target.value }))
              }
              placeholder="Şirket adı..."
            />
            <Field
              label="Founder Adı"
              value={clientForm.founderName}
              onChange={(e) =>
                setClientForm((prev) => ({ ...prev, founderName: e.target.value }))
              }
              placeholder="Kurucu adı..."
            />
            <Field
              label="Sektör"
              value={clientForm.sector}
              onChange={(e) =>
                setClientForm((prev) => ({ ...prev, sector: e.target.value }))
              }
              placeholder="Örn: FinTech, SaaS..."
            />
            <Field
              label="Stage"
              value={clientForm.stage}
              onChange={(e) =>
                setClientForm((prev) => ({ ...prev, stage: e.target.value }))
              }
              placeholder="Pre-seed, Seed..."
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowAddClientDialog(false)}
              disabled={creatingClient}
            >
              Vazgeç
            </Button>
            <Button onClick={handleCreateClient} disabled={creatingClient}>
              <Users className="h-4 w-4 mr-2" />
              {creatingClient ? "Ekleniyor..." : "Müşteri Ekle"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showNewAdvisoryDialog} onOpenChange={setShowNewAdvisoryDialog}>
        <DialogContent className="sm:max-w-2xl" onClose={() => setShowNewAdvisoryDialog(false)}>
          <DialogHeader>
            <DialogTitle className="text-white">Yeni Danışmanlık Projesi</DialogTitle>
            <DialogDescription className="text-gray-400">
              Mevcut bir müşteri için proje oluşturun
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-4">
            <div>
              <p className="text-sm text-gray-300 mb-2">Müşteri</p>
              <select
                value={newProjectForm.clientId}
                onChange={(e) =>
                  setNewProjectForm((prev) => ({ ...prev, clientId: e.target.value }))
                }
                className="w-full h-11 rounded-xl border border-gray-700 bg-[#0f172a] px-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="">Müşteri seçin</option>
                {advisorClients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.client_name}
                    {client.founder_name ? ` • ${client.founder_name}` : ""}
                  </option>
                ))}
              </select>
            </div>

            <Field
              label="Proje Adı"
              value={newProjectForm.projectName}
              onChange={(e) =>
                setNewProjectForm((prev) => ({ ...prev, projectName: e.target.value }))
              }
              placeholder="Danışmanlık proje adı..."
            />

            <Field
              label="Danışmanlık Türü"
              value={newProjectForm.advisoryType}
              onChange={(e) =>
                setNewProjectForm((prev) => ({ ...prev, advisoryType: e.target.value }))
              }
              placeholder="Strateji, Finansal, Operasyonel..."
            />

            <Field
              label="Sonraki Kilometre Taşı"
              value={newProjectForm.nextMilestone}
              onChange={(e) =>
                setNewProjectForm((prev) => ({
                  ...prev,
                  nextMilestone: e.target.value,
                }))
              }
              placeholder="Örn: yatırımcı sunumu finalize etmek"
            />

            <Field
              label="Kilometre Taşı Etkisi"
              value={newProjectForm.nextMilestoneImpact}
              onChange={(e) =>
                setNewProjectForm((prev) => ({
                  ...prev,
                  nextMilestoneImpact: e.target.value,
                }))
              }
              placeholder="Örn: yatırımcı görüşmelerinde güveni artırır"
            />

            <Field
              label="Kritik Sonraki Adım"
              value={newProjectForm.criticalNextStep}
              onChange={(e) =>
                setNewProjectForm((prev) => ({
                  ...prev,
                  criticalNextStep: e.target.value,
                }))
              }
              placeholder="Örn: financial model ve data room cleanup"
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowNewAdvisoryDialog(false)}
              disabled={creatingAdvisory}
            >
              Vazgeç
            </Button>
            <Button onClick={handleCreateAdvisory} disabled={creatingAdvisory}>
              <Plus className="h-4 w-4 mr-2" />
              {creatingAdvisory ? "Oluşturuluyor..." : "Oluştur"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showResourceDialog} onOpenChange={setShowResourceDialog}>
        <DialogContent className="sm:max-w-2xl" onClose={() => setShowResourceDialog(false)}>
          <DialogHeader>
            <DialogTitle className="text-white">Kaynak Merkezi</DialogTitle>
            <DialogDescription className="text-gray-400">
              Müşterilerinizle paylaşabileceğiniz kaynaklar
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-3">
            {resources.map((resource, i) => (
              <div
                key={resource.id || i}
                className="p-4 rounded-xl border border-gray-700 hover:border-indigo-500/50 transition-all flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                    <FileText className="h-5 w-5 text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-sm text-white">{resource.title}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">
                        {resource.type}
                      </Badge>
                      <span>•</span>
                      <span>{resource.downloads} indirme</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDownloadResource(resource)}
                    className="text-indigo-400 hover:text-indigo-300"
                    aria-label="download"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => toastSuccess("Paylaşım linki kopyalandı")}
                    className="text-purple-400 hover:text-purple-300"
                    aria-label="share"
                  >
                    <Share2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-12 gap-6 p-6 relative">
        <div className="col-span-12 lg:col-span-3 space-y-6">
          <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm hover:shadow-xl hover:shadow-indigo-500/10 transition-all">
            <CardContent className="p-6">
              <div className="text-center">
                <Avatar className="h-20 w-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 shadow-lg shadow-indigo-500/30">
                  <AvatarFallback className="text-white text-xl rounded-2xl">
                    {profileAvatarText}
                  </AvatarFallback>
                </Avatar>

                <h3 className="text-lg text-white mb-1">
                  {advisorProfile?.display_name || "Danışman"}
                </h3>
                <p className="text-sm text-gray-400 mb-1">
                  {advisorProfile?.title || "Danışman & Mentor"}
                </p>

                <div className="flex items-center justify-center gap-1 mb-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        "h-4 w-4",
                        i < Math.round(advisorProfile?.rating_avg || 0)
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-600"
                      )}
                    />
                  ))}
                  <span className="text-sm text-gray-400 ml-1">
                    ({(advisorProfile?.rating_avg || 0).toFixed(1)})
                    {advisorProfile?.rating_count ? ` • ${advisorProfile.rating_count}` : ""}
                  </span>
                </div>

                <div className="space-y-2 text-left mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <Mail className="h-4 w-4 text-indigo-400" />
                    <span>{advisorProfile?.contact_email || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <Briefcase className="h-4 w-4 text-indigo-400" />
                    <span>{expertiseLabel}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <Award className="h-4 w-4 text-purple-400" />
                    <span>{advisorProfile?.years_experience_text || "—"}</span>
                  </div>
                </div>

                {advisorProfile?.short_bio && (
                  <div className="text-left mb-4 p-3 rounded-xl bg-[#0f172a]/50 border border-gray-700/50">
                    <p className="text-xs text-gray-400 mb-1">Kısa Biyografi</p>
                    <p className="text-sm text-gray-300">{advisorProfile.short_bio}</p>
                  </div>
                )}

                <Button
                  onClick={handleEditProfile}
                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-90"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Profili Düzenle
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-white">
                <span className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Mesajlar
                </span>
                <Badge className="bg-purple-500 text-white border-transparent">
                  {unreadCount}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {messages.length === 0 ? (
                <div className="text-sm text-gray-400">Henüz mesaj bulunmuyor.</div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    onClick={() => handleOpenMessage(msg)}
                    className={cn(
                      "p-3 rounded-xl border transition-all cursor-pointer",
                      msg.unread
                        ? "border-purple-500/50 bg-purple-500/10"
                        : "border-gray-700/50 hover:border-indigo-500/50"
                    )}
                  >
                    <div className="flex items-start justify-between mb-1 gap-2">
                      <div className="min-w-0">
                        <p className="text-sm text-white truncate">{msg.name}</p>
                        <p className="text-xs text-gray-400 truncate">{msg.founder}</p>
                      </div>

                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        <span className="text-xs text-gray-500">{msg.time}</span>
                        {msg.unreadCount > 0 && (
                          <span className="inline-flex min-w-[20px] h-5 px-1.5 items-center justify-center rounded-full bg-purple-500 text-white text-[10px]">
                            {msg.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-gray-400 truncate mb-2">{msg.message}</p>

                    <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 text-xs">
                      {msg.sector}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/*<Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <DollarSign className="h-5 w-5 text-purple-400" />
                Aylık Gelir
              </CardTitle>
            </CardHeader>
            <CardContent>
              <MiniBars data={monthlyEarnings} />
              <div className="mt-4 p-3 bg-purple-500/10 rounded-xl border border-purple-500/30">
                <p className="text-xs text-gray-400">Bu Ay Toplam</p>
                <p className="text-2xl text-white">{currencyTRY(currentMonthTotal)}</p>
              </div>
            </CardContent>
          </Card>*/}
        </div>

        <div className="col-span-12 lg:col-span-6 space-y-6">
          <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
            <CardHeader className="border-b border-gray-700/50 pb-6">
              <CardTitle className="text-xl text-white">Aktif Projeler</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {activeProjects.length === 0 ? (
                <div className="text-sm text-gray-400">Aktif proje bulunmuyor.</div>
              ) : (
                activeProjects.map((project) => (
                  <div
                    key={project.id}
                    onClick={() => handleViewProjectDetail(project)}
                    className="p-5 rounded-2xl border border-gray-700/50 hover:border-indigo-500/50 hover:shadow-xl hover:shadow-indigo-500/10 transition-all cursor-pointer group"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg text-white">{project.name}</h3>
                          <Badge className="border-gray-600 text-gray-300 bg-transparent">
                            {project.stage}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-gray-400 mb-3">
                          <Briefcase className="h-4 w-4" />
                          <span>{project.sector}</span>
                        </div>

                        <div className="mb-3">
                          <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                            <span>İlerleme</span>
                            <span>{project.progress}%</span>
                          </div>
                          <Progress value={project.progress} className="h-2" />
                        </div>

                        <div className="p-3 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 mb-3">
                          <div className="flex items-start gap-2">
                            <Target className="h-4 w-4 text-yellow-400 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-xs text-yellow-300 mb-1">Kritik Adım:</p>
                              <p className="text-sm text-white">{project.criticalNextStep}</p>
                              <p className="text-xs text-gray-400 mt-1">
                                {project.nextMilestoneImpact}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/*<div className="grid grid-cols-3 gap-2 mb-3">
                          <ScoreMini
                            label="Yatırım Hazırlığı"
                            value={project.investmentReadinessScore}
                            tone="indigo"
                          />
                          <ScoreMini
                            label="Data Room"
                            value={project.dataRoomHealthScore}
                            tone="purple"
                          />
                          <ScoreMini
                            label="Match Score"
                            value={project.matchScoreAfter}
                            tone="green"
                          />
                        </div>*/}

                        <div className="flex items-center gap-2 text-sm bg-green-500/10 border border-green-500/20 rounded-2xl p-2">
                          <TrendingUp className="h-4 w-4 text-green-400" />
                          <span className="text-green-300 text-xs">
                            {project.recentImpact}
                          </span>
                        </div>
                      </div>

                      <ChevronRight className="h-5 w-5 text-gray-600 group-hover:text-purple-500" />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSendProjectMessage(project);
                        }}
                        className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-90"
                      >
                        <MessageSquare className="h-4 w-4 mr-2" />
                        Mesaj
                      </Button>

                      <Button
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleGenerateReport(project);
                        }}
                        variant="outline"
                        className="flex-1"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Rapor
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card
            className={cn(
              "border bg-[#1e293b]/50 backdrop-blur-sm relative overflow-hidden",
              isPro ? "border-indigo-500/50" : "border-gray-700/50"
            )}
          >
            <CardHeader className="border-b border-gray-700/50 pb-6">
              <CardTitle className="flex items-center justify-between">
                <span className="text-xl text-white flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-indigo-400" />
                  Etki Göstergeleri
                </span>
                {!isPro && <Lock className="h-6 w-6 text-gray-500" />}
              </CardTitle>
            </CardHeader>

            {!isPro ? (
              <CardContent className="p-12 text-center">
                <div className="h-20 w-20 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-indigo-500/50">
                  <Lock className="h-10 w-10 text-white" />
                </div>

                <h3 className="text-2xl text-white mb-4">Etki Analizi Kilitli</h3>

                <p className="text-gray-400 mb-6 max-w-md mx-auto">
                  {hasPendingRequest
                    ? "Talebiniz inceleniyor. Onaylandıktan sonra erişim açılacak."
                    : "Detaylı performans metrikleri için Pro'ya geçin"}
                </p>

                {hasPendingRequest ? (
                  <Button
                    disabled
                    size="lg"
                    className="bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 hover:bg-yellow-500/20"
                  >
                    ⏳ İncelemede
                  </Button>
                ) : (
                  <Button onClick={() => setShowProModal(true)} size="lg">
                    <Crown className="h-5 w-5 mr-2" />
                    Pro'ya Geç
                  </Button>
                )}
              </CardContent>
            ) : (
              <CardContent className="p-6">
                <div className="grid md:grid-cols-2 gap-4 mb-6">
                  {impactMetrics.map((metric, i) => (
                    <div
                      key={i}
                      className="p-5 rounded-2xl border border-gray-700/50 hover:border-purple-500/50 transition-all bg-[#0f172a]/50"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <metric.icon className="h-8 w-8 text-indigo-400" />
                        <span className="text-3xl text-white">{metric.value}</span>
                      </div>
                      <p className="text-sm text-gray-400">{metric.label}</p>
                    </div>
                  ))}
                </div>

                <Card className="bg-[#0f172a]/40 border border-gray-700/50">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-sm text-gray-400">Bu Ay Etki Özeti</p>
                        <p className="text-2xl text-white">
                          {activeProjects.length > 0
                            ? `${Math.round(
                                activeProjects.reduce(
                                  (sum, p) => sum + (p.matchScoreAfter - p.matchScoreBefore),
                                  0
                                )
                              ) >= 0
                                ? "+"
                                : ""}${Math.round(
                                activeProjects.reduce(
                                  (sum, p) => sum + (p.matchScoreAfter - p.matchScoreBefore),
                                  0
                                )
                              )} MatchScore`
                            : "0 MatchScore"}
                        </p>
                      </div>
                      <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                        <TrendingUp className="h-4 w-4" />
                        Yükseliş
                      </Badge>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-4 rounded-2xl border border-gray-700/50 bg-[#0f172a]">
                        <p className="text-xs text-gray-400">IR Score</p>
                        <p className="text-xl text-white mt-1">
                          {advisorProjectScores.length > 0
                            ? Math.round(
                                advisorProjectScores.reduce(
                                  (sum, s) => sum + safeNumber(s.investment_readiness_score),
                                  0
                                ) / advisorProjectScores.length
                              )
                            : 0}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">avg</p>
                      </div>
                      <div className="p-4 rounded-2xl border border-gray-700/50 bg-[#0f172a]">
                        <p className="text-xs text-gray-400">Data Room</p>
                        <p className="text-xl text-white mt-1">
                          {advisorProjectScores.length > 0
                            ? Math.round(
                                advisorProjectScores.reduce(
                                  (sum, s) => sum + safeNumber(s.data_room_health_score),
                                  0
                                ) / advisorProjectScores.length
                              )
                            : 0}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">avg</p>
                      </div>
                      <div className="p-4 rounded-2xl border border-gray-700/50 bg-[#0f172a]">
                        <p className="text-xs text-gray-400">Sessions</p>
                        <p className="text-xl text-white mt-1">
                          {advisorProjectsRaw.reduce(
                            (sum, p) => sum + safeNumber(p.sessions_completed),
                            0
                          )}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">toplam</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </CardContent>
            )}
          </Card>
        </div>

        <div className="col-span-12 lg:col-span-3 space-y-6">
          <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Zap className="h-5 w-5 text-indigo-400" />
                Hızlı Aksiyonlar
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button onClick={handleNewAdvisory} className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Yeni Proje Oluştur
              </Button>

              <Button onClick={handleAddClient} variant="outline" className="w-full">
                <Users className="h-4 w-4 mr-2" />
                Müşteri Ekle
              </Button>

              <Button onClick={handleOpenResources} variant="outline" className="w-full">
                <BookOpen className="h-4 w-4 mr-2" />
                Kaynak Merkezi
              </Button>
            </CardContent>
          </Card>

          <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-purple-400" />
                  Yaklaşan Toplantılar
                </span>
                <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">
                  {upcomingMeetings.length}
                </Badge>
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              {upcomingMeetings.length === 0 ? (
                <div className="text-sm text-gray-400">Yaklaşan toplantı bulunmuyor.</div>
              ) : (
                upcomingMeetings.map((m) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-2xl border border-gray-700/50 hover:border-indigo-500/50 transition-all cursor-pointer"
                    onClick={() => handleViewMeeting(m)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm text-white truncate">{m.title}</p>
                        <p className="text-xs text-gray-400 truncate">
                          {m.client} • {m.founder}
                        </p>

                        <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                          <Clock className="h-4 w-4" />
                          <span>
                            {m.date} • {m.time}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center gap-2">
                          <Badge
                            className={
                              m.type === "Video"
                                ? "bg-blue-500/20 text-blue-300 border-blue-500/30"
                                : "bg-purple-500/20 text-purple-300 border-purple-500/30"
                            }
                          >
                            {m.type === "Video" ? (
                              <Video className="h-3.5 w-3.5" />
                            ) : (
                              <PlayCircle className="h-3.5 w-3.5" />
                            )}
                            {m.type}
                          </Badge>
                          {m.meetingLink ? (
                            <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Link var
                            </Badge>
                          ) : (
                            <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                              <Lightbulb className="h-3.5 w-3.5" />
                              Lokasyon
                            </Badge>
                          )}
                        </div>
                      </div>

                      <ChevronRight className="h-5 w-5 text-gray-600" />
                    </div>
                  </div>
                ))
              )}

              <Button
                variant="ghost"
                className="w-full text-gray-400 hover:text-indigo-400 border border-gray-700"
                onClick={() => toastInfo("Takvim sayfası yakında")}
              >
                Tüm toplantılar
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </CardContent>
          </Card>

          <Card className="border border-gray-700/50 bg-[#1e293b]/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-indigo-400" />
                  Popüler Kaynaklar
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleOpenResources}
                  className="text-gray-300"
                >
                  Aç
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              {resources.slice(0, 3).map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-2xl border border-gray-700/50 bg-[#0f172a]/40 flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">{r.title}</p>
                    <p className="text-xs text-gray-400">
                      {r.type} • {r.downloads} indirme
                    </p>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDownloadResource(r)}
                    className="text-indigo-400"
                    aria-label="download"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

/** -----------------------------
 *  Small UI helpers
 *  ----------------------------- */

function Field({
  label,
  value,
  defaultValue,
  placeholder,
  onChange,
}: {
  label: string;
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}) {
  return (
    <div>
      <p className="text-sm text-gray-300 mb-2">{label}</p>
      <input
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full h-11 rounded-xl border border-gray-700 bg-[#0f172a] px-3 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
      />
    </div>
  );
}

function Info({ label, value }: { label: string; value?: string }) {
  return (
    <div className="p-3 rounded-xl border border-gray-700 bg-[#0f172a]">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-sm text-white mt-1">{value ?? "-"}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value?: string }) {
  return (
    <div className="p-4 rounded-2xl border border-gray-700/50 bg-[#0f172a]/40">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-sm text-white mt-1">{value ?? "-"}</p>
    </div>
  );
}

function ScoreMini({
  label,
  value,
  tone,
}: {
  label: string;
  value?: number;
  tone: "indigo" | "purple" | "green";
}) {
  const toneCls =
    tone === "indigo"
      ? "border-indigo-500/20 bg-indigo-500/10"
      : tone === "purple"
      ? "border-purple-500/20 bg-purple-500/10"
      : "border-green-500/20 bg-green-500/10";

  const barTone =
    tone === "indigo"
      ? "from-indigo-500 to-indigo-300"
      : tone === "purple"
      ? "from-purple-500 to-purple-300"
      : "from-green-500 to-green-300";

  const v = Math.max(0, Math.min(100, value ?? 0));

  return (
    <div className={cn("p-3 rounded-2xl border", toneCls)}>
      <p className="text-[11px] text-gray-400">{label}</p>
      <p className="text-lg text-white mt-1">{v}</p>
      <div className="mt-2 h-2 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className={cn("h-full bg-gradient-to-r", barTone)}
          style={{ width: `${v}%` }}
        />
      </div>
    </div>
  );
}

function MiniBars({ data }: { data: Array<{ month: string; amount: number }> }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-24 flex items-center justify-center text-sm text-gray-500">
        Gelir verisi bulunmuyor
      </div>
    );
  }

  const max = Math.max(...data.map((d) => d.amount), 1);

  return (
    <div className="flex items-end gap-2 h-24">
      {data.map((d, i) => {
        const h = Math.max(6, Math.round((d.amount / max) * 92));
        return (
          <div key={`${d.month}-${i}`} className="flex-1 flex flex-col items-center gap-2">
            <div className="w-full rounded-xl bg-white/10 overflow-hidden">
              <div
                className="w-full bg-gradient-to-t from-indigo-500 to-purple-500"
                style={{ height: `${h}px` }}
              />
            </div>
            <span className="text-[11px] text-gray-500">{d.month}</span>
          </div>
        );
      })}
    </div>
  );
}