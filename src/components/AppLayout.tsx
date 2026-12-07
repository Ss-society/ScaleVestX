import { Outlet, useLocation } from "react-router-dom";
import type { DemoInvestorType } from "../utils/demoInvestor";
import { Header } from "./Header";
import { Footer } from "./Footer";

export default function AppLayout({
  demoInvestor,
  setDemoInvestor,
}: {
  demoInvestor: DemoInvestorType;
  setDemoInvestor: (v: DemoInvestorType) => void;
}) {
  const location = useLocation();

  const isHome = location.pathname === "/";
  const isMatchScore =
    location.pathname === "/matchscore" ||
    location.pathname.startsWith("/matchscore/");

  const isCareer =
    location.pathname === "/career" ||
    location.pathname.startsWith("/career/");

  const isInternship =
    location.pathname === "/internship" ||
    location.pathname.startsWith("/internship/");

  const isCampusAmbassador =
    location.pathname === "/campus-ambassador" ||
    location.pathname.startsWith("/campus-ambassador/") ||
    location.pathname === "/kampus-elciligi" ||
    location.pathname.startsWith("/kampus-elciligi/");

  const isAdvisor =
    location.pathname === "/advisor" ||
    location.pathname.startsWith("/advisor/") ||
    location.pathname === "/advisor-profile" ||
    location.pathname.startsWith("/advisor-profile/") ||
    location.pathname === "/danisman" ||
    location.pathname.startsWith("/danisman/") ||
    location.pathname === "/danismanlar" ||
    location.pathname.startsWith("/danismanlar/");

  const isTS4Health =
    location.pathname === "/ts4health" ||
    location.pathname.startsWith("/ts4health/");

  const isFullBleed =
    isHome || isMatchScore || isCareer || isInternship || isCampusAmbassador || isAdvisor || isTS4Health;

  const hideFooter = isMatchScore;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* ✅ Header burada normal kalsın (sticky Header.tsx içinde) */}
      <Header />

      <main className={isFullBleed ? "w-full overflow-x-hidden" : "w-full px-6 py-6 overflow-x-hidden"}>
        <Outlet />
      </main>

      {!hideFooter && <Footer />}
    </div>
  );
}
