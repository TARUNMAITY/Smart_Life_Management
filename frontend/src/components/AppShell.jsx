import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  Gauge, Calendar, Wallet, Briefcase, GraduationCap, ChatCircleText,
  ChartLine, FileText, ShieldCheck, SignOut, Sparkle, Buildings,
} from "@phosphor-icons/react";
import { useState } from "react";
import AIAssistant from "@/components/AIAssistant";

const NAV = [
  { to: "/dashboard", label: "Cockpit", icon: Gauge, tid: "nav-dashboard" },
  { to: "/planner", label: "Planner", icon: Calendar, tid: "nav-planner" },
  { to: "/finance", label: "Finance", icon: Wallet, tid: "nav-finance" },
  { to: "/work", label: "Work", icon: Briefcase, tid: "nav-work" },
  { to: "/learning", label: "Learning", icon: GraduationCap, tid: "nav-learning" },
  { to: "/communication", label: "Comms AI", icon: ChatCircleText, tid: "nav-comms" },
  { to: "/analytics", label: "Analytics", icon: ChartLine, tid: "nav-analytics" },
  { to: "/reports", label: "Reports", icon: FileText, tid: "nav-reports" },
];

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [aiOpen, setAiOpen] = useState(false);
  const isAdmin = user?.role === "super_admin" || user?.role === "admin";

  return (
    <div className="min-h-screen bg-ink-950 text-white flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 border-r border-white/10 bg-ink-950">
        <div className="h-16 flex items-center gap-2 px-6 border-b border-white/10">
          <div className="h-6 w-6 bg-brand-500 flex items-center justify-center">
            <Buildings size={14} weight="bold" />
          </div>
          <div className="font-display text-sm font-semibold tracking-tight">LifeOS<span className="text-brand-400">.AI</span></div>
        </div>
        <nav className="flex-1 px-3 py-6 space-y-1">
          <div className="label-xs px-3 mb-2">Modules</div>
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              data-testid={n.tid}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 text-sm transition-colors duration-200 border-l-2 ${
                  isActive
                    ? "border-brand-500 bg-white/[0.04] text-white"
                    : "border-transparent text-slate-400 hover:text-white hover:bg-white/[0.03]"
                }`
              }
            >
              <n.icon size={16} weight="regular" />
              {n.label}
            </NavLink>
          ))}
          {isAdmin && (
            <>
              <div className="label-xs px-3 mb-2 mt-6">Admin</div>
              <NavLink
                to="/admin"
                data-testid="nav-admin"
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 text-sm border-l-2 ${
                    isActive
                      ? "border-warn bg-white/[0.04] text-white"
                      : "border-transparent text-slate-400 hover:text-white hover:bg-white/[0.03]"
                  }`
                }
              >
                <ShieldCheck size={16} />
                Console
              </NavLink>
            </>
          )}
        </nav>
        <div className="p-4 border-t border-white/10">
          <button
            data-testid="ai-open-btn"
            onClick={() => setAiOpen(true)}
            className="w-full flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-400 text-white text-xs uppercase tracking-widest py-2.5 font-semibold transition-colors"
          >
            <Sparkle size={14} weight="fill" /> Ask AI
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-white/10 glass sticky top-0 z-30 flex items-center justify-between px-4 lg:px-8">
          <div className="lg:hidden font-display font-semibold">LifeOS<span className="text-brand-400">.AI</span></div>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <div className="hidden md:block text-right">
              <div className="text-xs text-slate-400 tracking-wider uppercase">{user?.role?.replace("_", " ")}</div>
              <div className="text-sm font-medium" data-testid="topbar-user-name">{user?.name}</div>
            </div>
            <button
              data-testid="logout-btn"
              onClick={() => { logout(); nav("/login"); }}
              className="p-2 border border-white/10 text-slate-400 hover:text-white hover:border-white/20 transition-colors"
              title="Logout"
            >
              <SignOut size={16} />
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-4 lg:p-8">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 border-t border-white/10 glass grid grid-cols-5 z-40">
        {NAV.slice(0, 5).map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-2 gap-1 text-[10px] uppercase tracking-widest ${
                isActive ? "text-brand-400" : "text-slate-500"
              }`
            }
          >
            <n.icon size={16} />
            {n.label}
          </NavLink>
        ))}
      </nav>

      <AIAssistant open={aiOpen} onOpenChange={setAiOpen} />
    </div>
  );
}
