// App.tsx
import React, { useEffect, useMemo, useState } from "react";
import { Route, Routes, Navigate, useLocation } from "react-router-dom";

import AppLayout from "./components/AppLayout";

import HomePage from "./pages/HomePage";
import { AboutPage } from "./pages/AboutPage";
import { PricingPage } from "./pages/PricingPage";
import MatchScorePage from "./pages/MatchScorePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import InvestorBillingCheckoutPage from "./pages/InvestorBillingCheckoutPage";
import AdvisorBillingPage from "./pages/AdvisorBillingPage";

import { EntrepreneurDashboard } from "./pages/dashboard/EntrepreneurDashboard";
import { AdvisorDashboard } from "./pages/dashboard/AdvisorDashboard";
import DashboardShell from "./components/DashboardShell";

import RoleSelectPage from "./pages/RoleSelectPage";
import EmailVerificationPage from "./pages/EmailVerificationPage";
import PhoneVerificationPage from "./pages/PhoneVerificationPage";
import BillingCheckoutPage from "./pages/BillingCheckoutPage";
import { InvestorLoginPage } from "./pages/InvestorLoginPage";
import { AdvisorProfilePage } from "./pages/AdvisorProfilePage";

import InvestorKycPage from "./pages/InvestorKycPage";
import InvestorAuthRegisterPage from "./pages/InvestorAuthRegisterPage";
import AuthCallbackPage from "./pages/AuthCallbackPage";
import KycPendingPage from "./pages/KycPendingPage";


import ForbiddenPage from "./pages/ForbiddenPage";

import InvestorOverview from "./pages/dashboard/investor/InvestorOverview";
import type { DemoInvestorType } from "./utils/demoInvestor";

import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";

import { CareerPage } from "./pages/CareerPage";

/* ✅ PUBLIC PAGES (404 OLMAYACAK) — dosya adların farklıysa sadece importları düzelt */
import { BlogPage } from "./pages/BlogPage";
import { BlogPostPage } from "./pages/BlogPostPage";
import { PressKitPage } from "./pages/PressKitPage";
import { JobApplicationPage } from "./pages/JobApplicationPage";
import { InternshipPage } from "./pages/InternshipPage";
import { CampusAmbassadorPage } from "./pages/CampusAmbassadorPage";
import { InternshipApplicationPage } from "./pages/InternshipApplicationPage";
//import TS4HealthPage from "./pages/TS4HealthPage";

/* ADMIN */
import AdminGuard from "./components/admin/AdminGuard";
import AdminLayout from "./components/admin/AdminLayout";
import AdminHomePage from "./components/admin/AdminHomePage";
import AdminKycReviewPage from "./components/admin/AdminKycReviewPage";
import AdminUsersPage from "./components/admin/AdminUsersPage";
import AdminSettingsPage from "./components/admin/AdminSettingsPage";
import AdminAuditLogsPage from "./components/admin/AdminAuditLogsPage";
import AdminStartupReviewPage from "./components/admin/AdminStartupReviewPage";
import AdminProRequestsPage from "./components/admin/AdminProRequestsPage";
import AdminLoginPage from "./pages/admin/AdminLoginPage";
import AdminCareerApplicationsPage from "./components/admin/AdminCareerApplicationsPage";

/* ✅ Supabase */
import { supabase } from "./lib/supabase";

type Role = "investor" | "entrepreneur" | "advisor" | "admin";

/* 404 PAGE */
function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#0a0f1e] text-white flex items-center justify-center">
      <div className="rounded-2xl border border-white/10 bg-white/5 px-10 py-8 text-center">
        <h1 className="text-4xl font-bold">404</h1>
        <p className="mt-2 text-white/70">Sayfa yok veya erişim izniniz bulunmuyor.</p>
      </div>
    </div>
  );
}

/**
 * KURAL:
 * - Login DEĞİLSE: dashboard URL’si yazılırsa → ilgili login sayfasına yönlendir (404 değil)
 * - Loginse ama ROL UYUŞMUYORSA: → 404 (kesin)
 */
function DashboardGate({
  allow,
  redirectTo,
  children,
}: {
  allow: Role[];
  redirectTo: string; // login değilse buraya yönlendir
  children: React.ReactNode;
}) {
  const [state, setState] = useState<"loading" | "allow" | "noauth" | "deny">("loading");
  const allowKey = useMemo(() => allow.slice().sort().join("|"), [allow]);
  const loc = useLocation();

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const { data: sess, error: sessErr } = await supabase.auth.getSession();
        if (sessErr) {
          if (alive) setState("noauth");
          return;
        }

        const user = sess.session?.user;
        if (!user) {
          if (alive) setState("noauth");
          return;
        }

        const { data: prof, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

        const role = (prof?.role ?? null) as Role | null;

        if (error || !role) {
          if (alive) setState("deny");
          return;
        }

        if (!allow.includes(role)) {
          if (alive) setState("deny");
          return;
        }

        if (alive) setState("allow");
      } catch {
        if (alive) setState("noauth");
      }
    })();

    return () => {
      alive = false;
    };
  }, [allowKey]);

  if (state === "loading") return null;

  // login değilse → login’e (logout sonrası 404 yerine burası çalışacak)
  if (state === "noauth") {
    return <Navigate to={redirectTo} replace state={{ from: loc.pathname }} />;
  }

  // loginse ama rol uymuyorsa → 404 (kesin)
  if (state === "deny") return <NotFoundPage />;

  return <>{children}</>;
}

export default function App() {
  const [demoInvestor, setDemoInvestor] = useState<DemoInvestorType>("vc");

  return (
    <Routes>
      {/* PUBLIC (Header + Footer var) */}
      <Route element={<AppLayout demoInvestor={demoInvestor} setDemoInvestor={setDemoInvestor} />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/matchscore" element={<MatchScorePage />} />
        <Route path="/role" element={<RoleSelectPage />} />
        <Route path="/advisor/:slug" element={<AdvisorProfilePage />} />

        <Route path="/career" element={<CareerPage />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />
        <Route path="/campus-ambassador" element={<CampusAmbassadorPage />} />
        {/*<Route path="/press" element={<PressKitPage />} />*/}
        <Route path="/job-application" element={<JobApplicationPage />} />
        <Route path="/internship" element={<InternshipPage />} />
        <Route path="/internship-application" element={<InternshipApplicationPage />} />
        {/*<Route path="/ts4health" element={<TS4HealthPage />} />*/}
      </Route>

      {/* AUTH (Girişimci + Advisor) */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/billing/checkout" element={<BillingCheckoutPage />} />
      <Route path="/investor/billing/checkout" element={<InvestorBillingCheckoutPage />} />
      <Route path="/advisor/billing" element={<AdvisorBillingPage />} />
      <Route path="/email-verification" element={<EmailVerificationPage />} />
      <Route path="/phone-verification" element={<PhoneVerificationPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />

      {/* ✅ PASSWORD RESET FLOW */}
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/auth/reset-password" element={<ResetPasswordPage />} />

      {/* INVESTOR AUTH (Yatırımcı SADECE buradan) */}
      <Route path="/investor-login" element={<InvestorLoginPage />} />
      {/* Eski/yanlış link gelirse düzelt */}
      <Route path="/investor/login" element={<Navigate to="/investor-login" replace />} />

      <Route path="/investor/register" element={<InvestorAuthRegisterPage />} />
      <Route path="/investor/kyc" element={<InvestorKycPage />} />
      <Route path="/investor/kyc/pending" element={<KycPendingPage />} />

      {/* ================= ADMIN PORTAL ================= */}
      {/* ❌ /admin tamamen kapalı */}
      <Route path="/admin" element={<NotFoundPage />} />
      <Route path="/admin/*" element={<NotFoundPage />} />

      {/* ✅ Yeni admin url */}
      <Route path="/xv.admin-portal/login" element={<AdminLoginPage />} />
      <Route
        path="/xv.admin-portal/dashboard"
        element={
          <AdminGuard>
            <AdminLayout />
          </AdminGuard>
        }
      >
        <Route index element={<AdminHomePage />} />
        <Route path="kyc" element={<AdminKycReviewPage />} />
        <Route path="career-applications" element={<AdminCareerApplicationsPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="logs" element={<AdminAuditLogsPage />} />
        <Route path="startup-review" element={<AdminStartupReviewPage />} />
        <Route path="pro-requests" element={<AdminProRequestsPage />} />
      </Route>

      {/* ================= DASHBOARD LOCKDOWN ================= */}
      {/* INVESTOR */}
      <Route
        path="/dashboard/investor"
        element={
          <DashboardGate allow={["investor"]} redirectTo="/investor-login">
            <DashboardShell title="Investor Dashboard" basePath="/dashboard/investor" />
          </DashboardGate>
        }
      >
        <Route index element={<InvestorOverview />} />
      </Route>

      {/* ENTREPRENEUR */}
      <Route
        path="/dashboard/entrepreneur"
        element={
          <DashboardGate allow={["entrepreneur"]} redirectTo="/login?type=entrepreneur">
            <EntrepreneurDashboard />
          </DashboardGate>
        }
      />

      {/* ADVISOR */}
      <Route
        path="/dashboard/advisor"
        element={
          <DashboardGate allow={["advisor"]} redirectTo="/login?type=advisor">
            <AdvisorDashboard />
          </DashboardGate>
        }
      />

      {/* 🚫 Tüm diğer dashboard path'leri → 404 */}
      <Route path="/dashboard/*" element={<NotFoundPage />} />

      {/* 403 (istersen dursun) */}
      <Route path="/403" element={<ForbiddenPage />} />

      {/* GLOBAL 404 */}
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
