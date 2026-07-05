import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Plus, Trash, Target, Flame, ListChecks, BookOpen } from "@phosphor-icons/react";
import { toast } from "sonner";

const Tab = ({ id, cur, set, children, tid }) => (
  <button
    data-testid={tid}
    onClick={() => set(id)}
    className={`px-4 py-2 text-xs uppercase tracking-widest border-b-2 transition-colors ${
      cur === id ? "border-brand-500 text-white" : "border-transparent text-slate-500 hover:text-white"
    }`}
  >{children}</button>
);

function EmptyRow({ children }) {
  return <div className="text-center text-slate-500 text-xs py-8 border border-dashed border-white/10">{children}</div>;
}

function TasksTab() {
  const [items, setItems] = useState([]);
  const [f, setF] = useState({ title: "", priority: "medium", due_date: "" });
  const load = async () => setItems((await api.get("/tasks")).data);
  useEffect(() => { load(); }, []);
  const add = async () => {
    if (!f.title.trim()) return;
    await api.post("/tasks", { ...f, description: "", status: "pending", tags: [] });
    setF({ title: "", priority: "medium", due_date: "" }); load(); toast.success("Task added");
  };
  const toggle = async (t) => {
    await api.patch(`/tasks/${t.id}`, { ...t, status: t.status === "done" ? "pending" : "done" });
    load();
  };
  const del = async (id) => { await api.delete(`/tasks/${id}`); load(); };
  return (
    <div className="space-y-4">
      <div className="surface p-4 flex flex-wrap gap-2">
        <input data-testid="task-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })}
               placeholder="What needs to be done?" className="flex-1 min-w-[200px] bg-ink-950 border border-white/10 px-3 py-2 text-sm focus:outline-none focus:border-brand-500" />
        <select data-testid="task-priority" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}
                className="bg-ink-950 border border-white/10 px-3 py-2 text-sm">
          <option value="low">Low</option><option value="medium">Medium</option>
          <option value="high">High</option><option value="critical">Critical</option>
        </select>
        <input type="date" value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })}
               className="bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
        <button data-testid="task-add" onClick={add} className="bg-brand-500 hover:bg-brand-400 px-4 text-xs uppercase tracking-widest font-semibold transition-colors"><Plus size={14} weight="bold" /></button>
      </div>
      <div className="space-y-2">
        {items.map((t) => (
          <div key={t.id} data-testid={`task-row-${t.id}`} className="surface surface-hover p-4 flex items-center gap-4">
            <input type="checkbox" checked={t.status === "done"} onChange={() => toggle(t)} className="h-4 w-4 accent-brand-500" />
            <div className="flex-1">
              <div className={`text-sm ${t.status === "done" ? "line-through text-slate-500" : ""}`}>{t.title}</div>
              <div className="flex gap-2 mt-1">
                <span className={`pill ${t.priority === "critical" ? "bg-red-500/10 text-red-400 border border-red-500/30" : t.priority === "high" ? "bg-orange-500/10 text-orange-400" : "bg-white/5 text-slate-400"}`}>{t.priority}</span>
                {t.due_date && <span className="pill bg-white/5 text-slate-400 font-mono">{t.due_date}</span>}
              </div>
            </div>
            <button onClick={() => del(t.id)} className="text-slate-500 hover:text-neg transition-colors"><Trash size={14} /></button>
          </div>
        ))}
        {!items.length && <EmptyRow>No tasks yet. Add your first above.</EmptyRow>}
      </div>
    </div>
  );
}

function GoalsTab() {
  const [items, setItems] = useState([]);
  const [f, setF] = useState({ title: "", framework: "SMART", progress: 0, category: "personal" });
  const load = async () => setItems((await api.get("/goals")).data);
  useEffect(() => { load(); }, []);
  const add = async () => {
    if (!f.title.trim()) return;
    await api.post("/goals", { ...f, description: "", key_results: [] });
    setF({ title: "", framework: "SMART", progress: 0, category: "personal" }); load(); toast.success("Goal added");
  };
  const setProgress = async (g, p) => { await api.patch(`/goals/${g.id}`, { ...g, progress: p }); load(); };
  const del = async (id) => { await api.delete(`/goals/${id}`); load(); };
  return (
    <div className="space-y-4">
      <div className="surface p-4 flex flex-wrap gap-2">
        <input data-testid="goal-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ambition: ship X, save Y…" className="flex-1 min-w-[200px] bg-ink-950 border border-white/10 px-3 py-2 text-sm focus:outline-none focus:border-brand-500" />
        <select value={f.framework} onChange={(e) => setF({ ...f, framework: e.target.value })} className="bg-ink-950 border border-white/10 px-3 py-2 text-sm">
          <option>SMART</option><option>OKR</option><option>ATOMIC</option>
        </select>
        <button data-testid="goal-add" onClick={add} className="bg-brand-500 hover:bg-brand-400 px-4 text-xs uppercase tracking-widest font-semibold transition-colors"><Plus size={14} weight="bold" /></button>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        {items.map((g) => (
          <div key={g.id} className="surface surface-hover p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-sm font-medium">{g.title}</div>
                <div className="label-xs mt-1">{g.framework} • {g.category}</div>
              </div>
              <button onClick={() => del(g.id)} className="text-slate-500 hover:text-neg"><Trash size={14} /></button>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <input type="range" min="0" max="100" value={g.progress} onChange={(e) => setProgress(g, parseInt(e.target.value))} className="flex-1 accent-brand-500" />
              <span className="font-mono text-sm w-10 text-right">{g.progress}%</span>
            </div>
            <div className="h-1 bg-white/5 mt-2"><div className="h-1 bg-brand-500" style={{ width: `${g.progress}%` }} /></div>
          </div>
        ))}
        {!items.length && <EmptyRow>Define your first goal — SMART, OKR or Atomic.</EmptyRow>}
      </div>
    </div>
  );
}

function HabitsTab() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const load = async () => setItems((await api.get("/habits")).data);
  useEffect(() => { load(); }, []);
  const add = async () => {
    if (!name.trim()) return;
    await api.post("/habits", { name, cadence: "daily", target_per_period: 1, color: "#10B981" });
    setName(""); load();
  };
  const check = async (h, d) => { await api.post(`/habits/${h.id}/checkin`, { date: d }); load(); };
  const del = async (id) => { await api.delete(`/habits/${id}`); load(); };
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (13 - i));
    return d.toISOString().slice(0, 10);
  });
  return (
    <div className="space-y-4">
      <div className="surface p-4 flex gap-2">
        <input data-testid="habit-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Habit name (e.g. Read 30 min)" className="flex-1 bg-ink-950 border border-white/10 px-3 py-2 text-sm focus:outline-none focus:border-brand-500" />
        <button data-testid="habit-add" onClick={add} className="bg-brand-500 hover:bg-brand-400 px-4 text-xs uppercase tracking-widest font-semibold"><Plus size={14} weight="bold" /></button>
      </div>
      <div className="space-y-2">
        {items.map((h) => (
          <div key={h.id} className="surface surface-hover p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm">{h.name}</div>
              <button onClick={() => del(h.id)} className="text-slate-500 hover:text-neg"><Trash size={14} /></button>
            </div>
            <div className="grid grid-cols-14 gap-1" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
              {days.map((d) => {
                const done = (h.checkins || []).includes(d);
                return (
                  <button
                    key={d}
                    onClick={() => check(h, d)}
                    className={`aspect-square border transition-colors ${
                      done ? "bg-pos border-pos" : "bg-white/[0.02] border-white/10 hover:border-white/20"
                    }`}
                    title={d}
                  />
                );
              })}
            </div>
          </div>
        ))}
        {!items.length && <EmptyRow>Track your first daily habit — 1% every day.</EmptyRow>}
      </div>
    </div>
  );
}

function JournalTab() {
  const [items, setItems] = useState([]);
  const [f, setF] = useState({ title: "", content: "", mood: "neutral" });
  const load = async () => setItems((await api.get("/journal")).data);
  useEffect(() => { load(); }, []);
  const add = async () => {
    if (!f.content.trim()) return;
    await api.post("/journal", { ...f, tags: [] });
    setF({ title: "", content: "", mood: "neutral" }); load();
  };
  const del = async (id) => { await api.delete(`/journal/${id}`); load(); };
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="surface p-4 space-y-2">
        <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Reflection title" className="w-full bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
        <textarea data-testid="journal-content" value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} placeholder="What's on your mind?" rows={8} className="w-full bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
        <select value={f.mood} onChange={(e) => setF({ ...f, mood: e.target.value })} className="bg-ink-950 border border-white/10 px-3 py-2 text-sm">
          <option>great</option><option>good</option><option>neutral</option><option>low</option>
        </select>
        <button data-testid="journal-add" onClick={add} className="bg-brand-500 hover:bg-brand-400 px-4 py-2 text-xs uppercase tracking-widest font-semibold w-full">Save Entry</button>
      </div>
      <div className="space-y-2 max-h-[600px] overflow-auto scrollbar-thin">
        {items.map((j) => (
          <div key={j.id} className="surface p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium">{j.title || "(untitled)"}</div>
              <button onClick={() => del(j.id)} className="text-slate-500 hover:text-neg"><Trash size={14} /></button>
            </div>
            <div className="text-xs text-slate-400 mt-1">{j.mood} • {new Date(j.created_at).toLocaleString()}</div>
            <div className="text-sm text-slate-300 mt-2 whitespace-pre-wrap">{j.content}</div>
          </div>
        ))}
        {!items.length && <EmptyRow>Your reflections will appear here.</EmptyRow>}
      </div>
    </div>
  );
}

export default function Planner() {
  const [tab, setTab] = useState("tasks");
  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <div className="label-xs text-brand-400">Personal Planner</div>
        <h1 className="font-display text-4xl tracking-tighter">Plan. Execute. Reflect.</h1>
        <p className="text-slate-400 text-sm mt-1">SMART goals → systems → habits → daily action.</p>
      </div>
      <div className="border-b border-white/10 flex gap-2">
        <Tab id="tasks" cur={tab} set={setTab} tid="tab-tasks"><ListChecks size={12} className="inline mr-1" /> Tasks</Tab>
        <Tab id="goals" cur={tab} set={setTab} tid="tab-goals"><Target size={12} className="inline mr-1" /> Goals</Tab>
        <Tab id="habits" cur={tab} set={setTab} tid="tab-habits"><Flame size={12} className="inline mr-1" /> Habits</Tab>
        <Tab id="journal" cur={tab} set={setTab} tid="tab-journal"><BookOpen size={12} className="inline mr-1" /> Journal</Tab>
      </div>
      {tab === "tasks" && <TasksTab />}
      {tab === "goals" && <GoalsTab />}
      {tab === "habits" && <HabitsTab />}
      {tab === "journal" && <JournalTab />}
    </div>
  );
}
