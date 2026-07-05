import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  ChartLineUp, ListChecks, Target, Flame, Briefcase, GraduationCap, Sparkle,
  ArrowUpRight, WarningCircle,
} from "@phosphor-icons/react";
import {
  RadialBarChart, RadialBar, ResponsiveContainer, PolarGrid, PolarAngleAxis,
  Radar, RadarChart, PolarRadiusAxis,
} from "recharts";

function Widget({ label, children, className = "", testid }) {
  return (
    <div data-testid={testid} className={`surface surface-hover p-6 flex flex-col ${className}`}>
      <div className="label-xs mb-3">{label}</div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function KPI({ label, value, icon: Icon, tone = "brand", testid, sub }) {
  const toneMap = {
    brand: "text-brand-400", pos: "text-pos", warn: "text-warn", neg: "text-neg",
  };
  return (
    <div data-testid={testid} className="surface surface-hover p-5">
      <div className="flex items-center justify-between">
        <div className="label-xs">{label}</div>
        <Icon size={14} className={toneMap[tone]} />
      </div>
      <div className="mt-3 font-mono text-3xl tracking-tight">{value}</div>
      {sub && <div className="text-[11px] text-slate-500 mt-1">{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [sum, setSum] = useState(null);
  const [fin, setFin] = useState(null);
  const [brief, setBrief] = useState("");
  const [briefLoading, setBriefLoading] = useState(false);

  const load = async () => {
    const [s, f] = await Promise.all([
      api.get("/dashboard/summary"),
      api.get("/finance/summary"),
    ]);
    setSum(s.data); setFin(f.data);
  };

  useEffect(() => { load(); }, []);

  const genBrief = async () => {
    setBriefLoading(true);
    try {
      const { data } = await api.post("/ai/briefing");
      setBrief(data.briefing);
    } catch { setBrief("AI briefing unavailable."); }
    finally { setBriefLoading(false); }
  };

  const balanceData = sum ? Object.entries(sum.life_balance).map(([k, v]) => ({
    axis: k.toUpperCase(), value: Math.min(100, v),
  })) : [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <div className="label-xs text-brand-400">Executive Cockpit</div>
          <h1 className="font-display text-4xl sm:text-5xl tracking-tighter">
            Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, {user?.name?.split(" ")[0]}.
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            {new Date().toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        <button
          data-testid="briefing-btn"
          onClick={genBrief}
          disabled={briefLoading}
          className="bg-brand-500 hover:bg-brand-400 disabled:opacity-50 text-white text-xs uppercase tracking-widest px-4 py-2.5 font-semibold flex items-center gap-2 transition-colors"
        >
          <Sparkle size={14} weight="fill" /> {briefLoading ? "Generating…" : "AI Daily Briefing"}
        </button>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPI testid="kpi-tasks" label="Open Tasks" value={sum?.counts.open_tasks ?? "—"} icon={ListChecks}
             sub={`${sum?.counts.overdue ?? 0} overdue`} tone={sum?.counts.overdue ? "warn" : "brand"} />
        <KPI testid="kpi-goals" label="Goal Progress" value={`${sum?.avg_goal_progress ?? 0}%`} icon={Target} tone="pos"
             sub={`${sum?.counts.goals ?? 0} active goals`} />
        <KPI testid="kpi-habits" label="Habit 7d" value={`${sum?.habit_consistency_7d ?? 0}%`} icon={Flame} tone="warn"
             sub={`${sum?.counts.habits ?? 0} habits`} />
        <KPI testid="kpi-productivity" label="Productivity" value={sum?.productivity_score ?? 0} icon={ChartLineUp} tone="brand" sub="/ 100" />
      </div>

      {/* Second row: Briefing + Life Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Widget testid="widget-briefing" label="AI Chief-of-Staff Briefing" className="lg:col-span-8 min-h-[280px]">
          {brief ? (
            <div className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{brief}</div>
          ) : (
            <div className="flex flex-col items-start justify-center h-full text-slate-500 text-sm">
              <p>Generate a personalized briefing based on your tasks, goals and finance.</p>
              <button onClick={genBrief} data-testid="briefing-inline-btn" className="mt-3 text-brand-400 hover:text-brand-500 text-xs uppercase tracking-widest flex items-center gap-1">
                Run analysis <ArrowUpRight size={12} />
              </button>
            </div>
          )}
        </Widget>
        <Widget testid="widget-balance" label="Life Balance Radar" className="lg:col-span-4 min-h-[280px]">
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={balanceData}>
              <PolarGrid stroke="rgba(255,255,255,0.08)" />
              <PolarAngleAxis dataKey="axis" tick={{ fill: "#94A3B8", fontSize: 10 }} />
              <PolarRadiusAxis tick={false} axisLine={false} />
              <Radar dataKey="value" fill="#0055FF" fillOpacity={0.35} stroke="#2A75FF" />
            </RadarChart>
          </ResponsiveContainer>
        </Widget>
      </div>

      {/* Third row: finance snapshot + module counts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Widget testid="widget-finance" label="Finance This Month" className="lg:col-span-6">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="text-[10px] text-slate-500 uppercase tracking-widest">Income</div>
              <div className="font-mono text-2xl text-pos">{fin ? `${user?.currency || "INR"} ${Math.round(fin.income).toLocaleString()}` : "—"}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase tracking-widest">Expense</div>
              <div className="font-mono text-2xl text-neg">{fin ? `${user?.currency || "INR"} ${Math.round(fin.expense).toLocaleString()}` : "—"}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase tracking-widest">Savings</div>
              <div className="font-mono text-2xl">{fin ? `${user?.currency || "INR"} ${Math.round(fin.savings).toLocaleString()}` : "—"}</div>
            </div>
          </div>
          <div className="mt-6">
            <div className="label-xs mb-2">Top Categories</div>
            <div className="space-y-2">
              {(fin?.expense_by_category || []).slice(0, 4).map((c) => {
                const max = fin.expense_by_category[0]?.amount || 1;
                return (
                  <div key={c.category}>
                    <div className="flex justify-between text-xs mb-1"><span className="text-slate-400">{c.category}</span><span className="font-mono">{Math.round(c.amount).toLocaleString()}</span></div>
                    <div className="h-1 bg-white/5"><div className="h-1 bg-brand-500" style={{ width: `${(c.amount / max) * 100}%` }} /></div>
                  </div>
                );
              })}
              {!fin?.expense_by_category?.length && <div className="text-xs text-slate-500">No expenses this month.</div>}
            </div>
          </div>
        </Widget>

        <Widget testid="widget-modules" label="Life Modules" className="lg:col-span-6">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Active Projects", value: sum?.counts.active_projects, icon: Briefcase, tone: "text-brand-400" },
              { label: "Learning Items", value: sum?.counts.learning_items, icon: GraduationCap, tone: "text-pos" },
              { label: "Habits Tracked", value: sum?.counts.habits, icon: Flame, tone: "text-warn" },
              { label: "Goals in Motion", value: sum?.counts.goals, icon: Target, tone: "text-brand-400" },
            ].map((k) => (
              <div key={k.label} className="border border-white/10 p-4 hover:border-white/20 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="label-xs">{k.label}</div>
                  <k.icon size={14} className={k.tone} />
                </div>
                <div className="font-mono text-2xl mt-2">{k.value ?? "—"}</div>
              </div>
            ))}
          </div>
          {sum?.counts.overdue > 0 && (
            <div className="mt-4 border border-red-500/30 bg-red-500/5 p-3 flex items-center gap-2 text-xs">
              <WarningCircle size={16} className="text-neg" />
              <span className="text-red-300"><b>{sum.counts.overdue}</b> overdue task(s) need action.</span>
            </div>
          )}
        </Widget>
      </div>
    </div>
  );
}
