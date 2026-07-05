import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Plus, Trash, Briefcase } from "@phosphor-icons/react";
import { toast } from "sonner";

export default function Work() {
  const [items, setItems] = useState([]);
  const [f, setF] = useState({ name: "", objective: "", priority: "medium", status: "active", client: "" });
  const load = async () => setItems((await api.get("/projects")).data);
  useEffect(() => { load(); }, []);
  const add = async () => {
    if (!f.name.trim()) return;
    await api.post("/projects", f);
    setF({ name: "", objective: "", priority: "medium", status: "active", client: "" });
    load(); toast.success("Project created");
  };
  const setStatus = async (p, status) => { await api.patch(`/projects/${p.id}`, { ...p, status }); load(); };
  const del = async (id) => { await api.delete(`/projects/${id}`); load(); };
  const groups = { active: [], on_hold: [], done: [] };
  items.forEach((p) => (groups[p.status] || groups.active).push(p));

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <div className="label-xs text-brand-400">Professional Work</div>
        <h1 className="font-display text-4xl tracking-tighter">Enterprise Project Board</h1>
        <p className="text-slate-400 text-sm mt-1">Plan → Execute → Delay analysis → Improvement.</p>
      </div>

      <div className="surface p-4 grid md:grid-cols-6 gap-2">
        <input data-testid="proj-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Project name" className="md:col-span-2 bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
        <input value={f.client} onChange={(e) => setF({ ...f, client: e.target.value })} placeholder="Client" className="bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
        <input value={f.objective} onChange={(e) => setF({ ...f, objective: e.target.value })} placeholder="Objective" className="md:col-span-2 bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
        <select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })} className="bg-ink-950 border border-white/10 px-3 py-2 text-sm">
          <option>low</option><option>medium</option><option>high</option><option>critical</option>
        </select>
        <button data-testid="proj-add" onClick={add} className="md:col-span-6 bg-brand-500 hover:bg-brand-400 py-2 text-xs uppercase tracking-widest font-semibold flex items-center justify-center gap-1"><Plus size={14} weight="bold" /> Add Project</button>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {["active", "on_hold", "done"].map((col) => (
          <div key={col} className="surface p-4 min-h-[300px]">
            <div className="flex items-center justify-between mb-4">
              <div className="label-xs">{col.replace("_", " ")}</div>
              <span className="font-mono text-xs text-slate-500">{(groups[col] || []).length}</span>
            </div>
            <div className="space-y-2">
              {(groups[col] || []).map((p) => (
                <div key={p.id} className="border border-white/10 p-3 hover:border-white/20 transition-colors">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm font-medium">{p.name}</div>
                      {p.client && <div className="text-[11px] text-slate-500">{p.client}</div>}
                    </div>
                    <button onClick={() => del(p.id)} className="text-slate-500 hover:text-neg"><Trash size={12} /></button>
                  </div>
                  {p.objective && <div className="text-xs text-slate-400 mt-2">{p.objective}</div>}
                  <div className="flex items-center gap-2 mt-3 flex-wrap">
                    <span className={`pill ${p.priority === "critical" ? "bg-red-500/10 text-red-400" : p.priority === "high" ? "bg-orange-500/10 text-orange-400" : "bg-white/5 text-slate-400"}`}>{p.priority}</span>
                    <select value={p.status} onChange={(e) => setStatus(p, e.target.value)} className="bg-ink-950 border border-white/10 px-2 py-1 text-[10px] uppercase tracking-widest">
                      <option value="active">Active</option>
                      <option value="on_hold">On Hold</option>
                      <option value="done">Done</option>
                    </select>
                  </div>
                </div>
              ))}
              {!groups[col]?.length && <div className="text-xs text-slate-600 text-center py-4">Empty</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
