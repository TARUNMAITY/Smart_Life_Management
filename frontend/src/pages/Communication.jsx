import { useState } from "react";
import api from "@/lib/api";
import { Sparkle, Copy } from "@phosphor-icons/react";
import { toast } from "sonner";

const TEMPLATES = [
  { id: "email", label: "Professional Email", system: "You draft crisp professional emails. Output: subject line, then body." },
  { id: "meeting", label: "Meeting Minutes", system: "Convert notes into concise meeting minutes with decisions, actions, owners." },
  { id: "proposal", label: "Project Proposal", system: "Draft a project proposal with objective, scope, timeline, deliverables, risks." },
  { id: "exec", label: "Executive Summary", system: "Write a 5-bullet executive summary. Sharp, quantitative." },
  { id: "interview", label: "Interview Prep", system: "Coach the user for a job interview with tailored answers using STAR." },
  { id: "negotiation", label: "Negotiation Plan", system: "Draft a negotiation plan (BATNA, ZOPA, tactics)." },
];

export default function Communication() {
  const [tpl, setTpl] = useState(TEMPLATES[0]);
  const [input, setInput] = useState("");
  const [out, setOut] = useState("");
  const [loading, setLoading] = useState(false);

  const run = async () => {
    if (!input.trim()) return;
    setLoading(true); setOut("");
    try {
      const { data } = await api.post("/ai/ask", { prompt: input, system: tpl.system });
      setOut(data.response);
    } catch { setOut("Generation failed."); }
    finally { setLoading(false); }
  };

  const copy = () => { navigator.clipboard.writeText(out); toast.success("Copied"); };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <div className="label-xs text-brand-400">Business Communication AI</div>
        <h1 className="font-display text-4xl tracking-tighter">Write. Persuade. Close.</h1>
        <p className="text-slate-400 text-sm mt-1">AI-generated emails, minutes, proposals and more.</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="surface p-4 space-y-2">
          <div className="label-xs mb-2">Templates</div>
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              data-testid={`tpl-${t.id}`}
              onClick={() => setTpl(t)}
              className={`w-full text-left px-3 py-2 text-sm border-l-2 transition-colors ${
                tpl.id === t.id ? "border-brand-500 bg-white/[0.04]" : "border-transparent text-slate-400 hover:text-white"
              }`}
            >{t.label}</button>
          ))}
        </div>

        <div className="surface p-4 lg:col-span-2 flex flex-col">
          <div className="label-xs mb-2">Brief the AI — {tpl.label}</div>
          <textarea
            data-testid="comm-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={6}
            placeholder="E.g. 'Write to a client about a 2-week delay due to vendor issue, offer 5% discount and revised timeline.'"
            className="w-full bg-ink-950 border border-white/10 px-3 py-2 text-sm focus:outline-none focus:border-brand-500"
          />
          <button
            data-testid="comm-generate"
            onClick={run}
            disabled={loading}
            className="mt-3 bg-brand-500 hover:bg-brand-400 disabled:opacity-50 text-white text-xs uppercase tracking-widest px-4 py-2.5 font-semibold flex items-center gap-2 self-start transition-colors"
          >
            <Sparkle size={14} weight="fill" /> {loading ? "Drafting…" : "Generate"}
          </button>

          {out && (
            <div className="mt-4 border border-white/10 p-4 flex-1 relative">
              <button onClick={copy} className="absolute top-2 right-2 text-slate-500 hover:text-white" title="Copy"><Copy size={14} /></button>
              <div className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">{out}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
