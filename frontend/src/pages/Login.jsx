import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Buildings, ShieldCheck, ChartLineUp, Sparkle } from "@phosphor-icons/react";
import { toast } from "sonner";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("admin@lifeos.ai");
  const [password, setPassword] = useState("Admin@123");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    const r = await login(email, password);
    setBusy(false);
    if (r.ok) { toast.success("Welcome back"); nav("/dashboard"); }
    else { setError(r.error); }
  };

  return (
    <div className="min-h-screen bg-ink-950 text-white grid lg:grid-cols-2">
      {/* left panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 border-r border-white/10 relative overflow-hidden">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 bg-brand-500 flex items-center justify-center">
            <Buildings size={18} weight="bold" />
          </div>
          <div className="font-display text-lg font-semibold">LifeOS<span className="text-brand-400">.AI</span></div>
        </div>
        <div className="space-y-8 max-w-md">
          <div className="label-xs text-brand-400">Digital CEO Cockpit — v1</div>
          <h1 className="font-display text-5xl leading-none tracking-tighter">
            Run your life like a <span className="text-brand-400">Fortune 500</span>.
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
            One AI-powered command center for planning, finance, learning, projects and personal
            execution. Continuously analyzed. Continuously improving.
          </p>
          <div className="grid grid-cols-3 gap-3 max-w-md">
            {[
              { i: <Sparkle size={16} weight="fill" />, t: "AI Chief-of-Staff" },
              { i: <ChartLineUp size={16} />, t: "Wealth Ops" },
              { i: <ShieldCheck size={16} />, t: "Enterprise Security" },
            ].map((k, i) => (
              <div key={i} className="surface p-4">
                <div className="text-brand-400 mb-2">{k.i}</div>
                <div className="text-[11px] uppercase tracking-widest text-slate-400">{k.t}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="text-[10px] text-slate-600 tracking-[0.3em] uppercase font-mono">
          © LifeOS AI — Personal Operating System
        </div>
      </div>

      {/* right form */}
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-6" data-testid="login-form">
          <div className="space-y-1">
            <div className="label-xs">Sign In</div>
            <h2 className="font-display text-3xl tracking-tight">Access your cockpit</h2>
            <p className="text-slate-400 text-sm">Enter your credentials to continue.</p>
          </div>
          <div className="space-y-3">
            <input
              data-testid="login-email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="Email"
              className="w-full bg-ink-900 border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-brand-500 transition-colors"
              required
            />
            <input
              data-testid="login-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="Password"
              className="w-full bg-ink-900 border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-brand-500 transition-colors"
              required
            />
          </div>
          {error && (
            <div data-testid="login-error" className="pill bg-red-500/10 text-red-400 border border-red-500/30 !text-[11px]">
              {error}
            </div>
          )}
          <button
            data-testid="login-submit"
            type="submit"
            disabled={busy}
            className="w-full bg-brand-500 hover:bg-brand-400 disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-widest py-3 transition-colors"
          >
            {busy ? "Verifying…" : "Sign In"}
          </button>
          <div className="text-xs text-slate-500 flex items-center justify-between">
            <Link to="/register" data-testid="link-register" className="hover:text-white">Create account</Link>
            <span className="text-slate-600">Demo: admin@lifeos.ai / Admin@123</span>
          </div>
        </form>
      </div>
    </div>
  );
}
