import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Plus, Trash } from "@phosphor-icons/react";

export default function Learning() {
  const [items, setItems] = useState([]);
  const [f, setF] = useState({ title: "", provider: "", category: "", status: "in_progress", progress: 0, notes: "" });
  const load = async () => setItems((await api.get("/learning")).data);
  useEffect(() => { load(); }, []);
  const add = async () => {
    if (!f.title.trim()) return;
    await api.post("/learning", f);
    setF({ title: "", provider: "", category: "", status: "in_progress", progress: 0, notes: "" });
    load();
  };
  const setProgress = async (l, p) => { await api.patch(`/learning/${l.id}`, { ...l, progress: p, status: p >= 100 ? "done" : "in_progress" }); load(); };
  const del = async (id) => { await api.delete(`/learning/${id}`); load(); };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <div className="label-xs text-brand-400">Learning OS</div>
        <h1 className="font-display text-4xl tracking-tighter">Skill Mastery Roadmap</h1>
        <p className="text-slate-400 text-sm mt-1">Learn → Simplify → Teach → Repeat (Feynman).</p>
      </div>

      <div className="surface p-4 grid md:grid-cols-5 gap-2">
        <input data-testid="lrn-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Skill or course" className="md:col-span-2 bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
        <input value={f.provider} onChange={(e) => setF({ ...f, provider: e.target.value })} placeholder="Provider" className="bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
        <input value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} placeholder="Category" className="bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
        <button data-testid="lrn-add" onClick={add} className="bg-brand-500 hover:bg-brand-400 text-xs uppercase tracking-widest font-semibold flex items-center justify-center gap-1"><Plus size={14} weight="bold" /> Add</button>
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        {items.map((l) => (
          <div key={l.id} className="surface surface-hover p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-sm font-medium">{l.title}</div>
                <div className="text-[11px] text-slate-500 mt-1">{l.provider} • {l.category}</div>
              </div>
              <button onClick={() => del(l.id)} className="text-slate-500 hover:text-neg"><Trash size={14} /></button>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <input type="range" min="0" max="100" value={l.progress} onChange={(e) => setProgress(l, parseInt(e.target.value))} className="flex-1 accent-brand-500" />
              <span className="font-mono text-sm w-10 text-right">{l.progress}%</span>
            </div>
            <div className="h-1 bg-white/5 mt-2"><div className={`h-1 ${l.status === "done" ? "bg-pos" : "bg-brand-500"}`} style={{ width: `${l.progress}%` }} /></div>
          </div>
        ))}
        {!items.length && <div className="text-center text-slate-500 text-xs py-8 border border-dashed border-white/10 md:col-span-2">Add your first learning goal.</div>}
      </div>
    </div>
  );
}
