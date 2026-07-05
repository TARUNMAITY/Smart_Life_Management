import { useEffect, useRef, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Sparkle, PaperPlaneRight } from "@phosphor-icons/react";
import api from "@/lib/api";

export default function AIAssistant({ open, onOpenChange }) {
  const [prompt, setPrompt] = useState("");
  const [msgs, setMsgs] = useState([
    { role: "ai", content: "Hi — I'm LifeOS AI. Ask me for a daily briefing, a decision, or a plan." },
  ]);
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);

  useEffect(() => { listRef.current?.scrollTo({ top: 1e9, behavior: "smooth" }); }, [msgs, loading]);

  const send = async () => {
    if (!prompt.trim() || loading) return;
    const p = prompt.trim();
    setMsgs((m) => [...m, { role: "user", content: p }]);
    setPrompt("");
    setLoading(true);
    try {
      const { data } = await api.post("/ai/ask", { prompt: p });
      setMsgs((m) => [...m, { role: "ai", content: data.response }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "ai", content: "AI is unavailable right now." }]);
    } finally { setLoading(false); }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md bg-ink-900 border-l border-white/10 text-white p-0">
        <SheetHeader className="px-5 py-4 border-b border-white/10 glass">
          <SheetTitle className="font-display flex items-center gap-2 text-white">
            <Sparkle size={18} weight="fill" className="text-brand-400" /> LifeOS AI
          </SheetTitle>
        </SheetHeader>
        <div className="flex flex-col h-[calc(100vh-64px)]">
          <div ref={listRef} className="flex-1 overflow-auto p-5 space-y-4 scrollbar-thin">
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  data-testid={`ai-msg-${m.role}`}
                  className={`max-w-[85%] whitespace-pre-wrap text-sm leading-relaxed px-3 py-2 ${
                    m.role === "user"
                      ? "bg-brand-500 text-white"
                      : "bg-ink-800 border border-white/10 text-slate-200"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs text-slate-500 tracking-widest uppercase animate-pulse">
                LifeOS is thinking…
              </div>
            )}
          </div>
          <div className="border-t border-white/10 p-3 flex gap-2">
            <input
              data-testid="ai-input"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ask anything — 'Plan my week', 'Analyze finances'"
              className="flex-1 bg-ink-950 border border-white/10 px-3 py-2 text-sm focus:outline-none focus:border-brand-500"
            />
            <button
              data-testid="ai-send-btn"
              onClick={send}
              disabled={loading}
              className="bg-brand-500 hover:bg-brand-400 text-white px-3 disabled:opacity-50 transition-colors"
            >
              <PaperPlaneRight size={16} weight="fill" />
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
