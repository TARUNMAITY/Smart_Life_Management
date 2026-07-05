import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Buildings } from "@phosphor-icons/react";
import { toast } from "sonner";

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const upd = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await register(f.email, f.password, f.name);
    setBusy(false);
    if (r.ok) { toast.success("Account created"); nav("/dashboard"); }
    else setErr(r.error);
  };

  return (
    <div className="min-h-screen bg-ink-950 text-white flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-6" data-testid="register-form">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 bg-brand-500 flex items-center justify-center"><Buildings size={18} weight="bold" /></div>
          <div className="font-display text-lg font-semibold">LifeOS<span className="text-brand-400">.AI</span></div>
        </div>
        <div>
          <div className="label-xs">Sign Up</div>
          <h2 className="font-display text-3xl tracking-tight">Launch your Personal OS</h2>
        </div>
        <div className="space-y-3">
          <input data-testid="reg-name" value={f.name} onChange={upd("name")} placeholder="Full name" className="w-full bg-ink-900 border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-brand-500" required />
          <input data-testid="reg-email" value={f.email} onChange={upd("email")} type="email" placeholder="Email" className="w-full bg-ink-900 border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-brand-500" required />
          <input data-testid="reg-password" value={f.password} onChange={upd("password")} type="password" placeholder="Password (min 6)" className="w-full bg-ink-900 border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-brand-500" required minLength={6} />
        </div>
        {err && <div data-testid="reg-error" className="pill bg-red-500/10 text-red-400 border border-red-500/30">{err}</div>}
        <button data-testid="reg-submit" disabled={busy} className="w-full bg-brand-500 hover:bg-brand-400 py-3 text-xs uppercase tracking-widest font-semibold transition-colors disabled:opacity-50">
          {busy ? "Creating…" : "Create Account"}
        </button>
        <div className="text-xs text-slate-500 text-center">
          Already have an account? <Link to="/login" className="text-brand-400" data-testid="link-login">Sign in</Link>
        </div>
      </form>
    </div>
  );
}
