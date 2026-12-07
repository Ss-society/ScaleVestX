import { NavLink, Outlet } from "react-router-dom";

const item = ({ isActive }: { isActive: boolean }) =>
  [
    "block rounded-xl px-3 py-2 text-sm border transition",
    isActive ? "border-violet-500/40 bg-violet-500/10 text-white" : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10",
  ].join(" ");

export default function DashboardShell({
  title,
  basePath,
}: {
  title: string;
  basePath: string; // örn: "/dashboard/investor"
}) {
  return (
    <div className="grid lg:grid-cols-1 gap-1">

      <section className="lg:col-span-3">
        <Outlet />
      </section>
    </div>
  );
}
