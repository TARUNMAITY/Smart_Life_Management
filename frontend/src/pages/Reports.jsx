import { useEffect, useState } from "react";
import api from "@/lib/api";
import { DownloadSimple } from "@phosphor-icons/react";

const PERIODS = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
  { id: "quarterly", label: "Quarterly" },
  { id: "half_yearly", label: "Half-Yearly" },
  { id: "yearly", label: "Yearly" },
];

export default function Reports() {
  const [period, setPeriod] = useState("weekly");
  const [data, setData] = useState(null);
  useEffect(() => {
    setData(null);
    api.get(`/reports/${period}`).then((r) => setData(r.data));
  }, [period]);

  const download = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `lifeos-report-${period}-${Date.now()}.json`;
    a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <div className="label-xs text-brand-400">Reports</div>
        <h1 className="font-display text-4xl tracking-tighter">Executive Reports</h1>
        <p className="text-slate-400 text-sm mt-1">Download stats across work, finance and goals.</p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            data-testid={`rep-${p.id}`}
            onClick={() => setPeriod(p.id)}
            className={`px-3 py-1.5 text-xs uppercase tracking-widest border transition-colors ${
              period === p.id ? "border-brand-500 bg-brand-500/10 text-white" : "border-white/10 text-slate-400 hover:text-white"
            }`}
          >{p.label}</button>
        ))}
      </div>

      {data && (
        <div className="grid md:grid-cols-3 gap-4">
          <div className="surface p-6">
            <div className="label-xs mb-3">Tasks</div>
            <div className="font-mono text-4xl">{data.tasks.done}/{data.tasks.total}</div>
            <div className="text-xs text-slate-500 mt-2">Completion: {data.tasks.completion_rate}%</div>
          </div>
          <div className="surface p-6">
            <div className="label-xs mb-3">Finance</div>
            <div className="font-mono text-2xl text-pos">+₹{Math.round(data.finance.income).toLocaleString()}</div>
            <div className="font-mono text-2xl text-neg">-₹{Math.round(data.finance.expense).toLocaleString()}</div>
            <div className="text-xs text-slate-500 mt-2">Net: ₹{Math.round(data.finance.net).toLocaleString()}</div>
          </div>
          <div className="surface p-6">
            <div className="label-xs mb-3">Goals</div>
            <div className="font-mono text-4xl">{data.goals_avg_progress}%</div>
            <div className="text-xs text-slate-500 mt-2">Average progress across goals.</div>
          </div>
        </div>
      )}

      <button
        data-testid="report-download"
        onClick={download}
        className="bg-brand-500 hover:bg-brand-400 text-xs uppercase tracking-widest px-4 py-2.5 font-semibold flex items-center gap-2 transition-colors"
      >
        <DownloadSimple size={14} weight="bold" /> Download JSON
      </button>
    </div>
  );
}
