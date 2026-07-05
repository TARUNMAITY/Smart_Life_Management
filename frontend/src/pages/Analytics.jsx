import { useEffect, useState } from "react";
import api from "@/lib/api";

export default function Analytics() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    api.get("/timeline?days=60").then((r) => setItems(r.data.items));
  }, []);
  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <div className="label-xs text-brand-400">Timeline Intelligence</div>
        <h1 className="font-display text-4xl tracking-tighter">Everything You Did.</h1>
        <p className="text-slate-400 text-sm mt-1">Every action, task, transaction — searchable and remembered.</p>
      </div>

      <div className="surface p-6">
        <div className="label-xs mb-4">Last 60 days</div>
        <div className="space-y-1 max-h-[600px] overflow-auto scrollbar-thin">
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-12 gap-4 py-2 border-b border-white/5 hover:bg-white/[0.02]">
              <div className="col-span-3 font-mono text-[11px] text-slate-500">{new Date(it.ts).toLocaleString()}</div>
              <div className="col-span-2"><span className={`pill ${
                it.type === "task" ? "bg-brand-500/10 text-brand-400" :
                it.type === "goal" ? "bg-pos/10 text-pos" : "bg-warn/10 text-warn"
              }`}>{it.type}</span></div>
              <div className="col-span-7 text-sm">{it.title}
                {it.meta?.amount && <span className="ml-2 font-mono text-slate-400">₹{Math.round(it.meta.amount).toLocaleString()}</span>}
              </div>
            </div>
          ))}
          {!items.length && <div className="text-xs text-slate-500 py-8 text-center">Nothing to show yet.</div>}
        </div>
      </div>
    </div>
  );
}
