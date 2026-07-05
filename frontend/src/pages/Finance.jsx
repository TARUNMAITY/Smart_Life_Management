import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Plus, Trash, TrendUp, TrendDown, Bank } from "@phosphor-icons/react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { toast } from "sonner";

const COLORS = ["#0055FF", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899"];

export default function Finance() {
  const [txns, setTxns] = useState([]);
  const [summary, setSummary] = useState(null);
  const [f, setF] = useState({ kind: "expense", amount: "", category: "Food", account: "cash", note: "", date: new Date().toISOString().slice(0, 10) });

  const load = async () => {
    const [t, s] = await Promise.all([api.get("/finance/txns"), api.get("/finance/summary")]);
    setTxns(t.data); setSummary(s.data);
  };
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!f.amount) return;
    await api.post("/finance/txns", { ...f, amount: parseFloat(f.amount) });
    setF({ ...f, amount: "", note: "" });
    load(); toast.success("Transaction logged");
  };
  const del = async (id) => { await api.delete(`/finance/txns/${id}`); load(); };

  const pieData = summary?.expense_by_category?.map((c) => ({ name: c.category, value: c.amount })) || [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <div className="label-xs text-brand-400">Finance OS</div>
        <h1 className="font-display text-4xl tracking-tighter">Wealth Command Center</h1>
        <p className="text-slate-400 text-sm mt-1">Move from money management to wealth creation.</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { l: "Income (mo)", v: summary?.income, i: TrendUp, c: "text-pos" },
          { l: "Expense (mo)", v: summary?.expense, i: TrendDown, c: "text-neg" },
          { l: "Savings", v: summary?.savings, i: Bank, c: "text-brand-400" },
          { l: "Net Worth", v: summary?.net_worth, i: Bank, c: "text-white" },
        ].map((k) => (
          <div key={k.l} data-testid={`fin-kpi-${k.l}`} className="surface surface-hover p-5">
            <div className="flex items-center justify-between">
              <div className="label-xs">{k.l}</div>
              <k.i size={14} className={k.c} />
            </div>
            <div className={`mt-3 font-mono text-2xl ${k.c}`}>
              ₹{Math.round(k.v ?? 0).toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        <div className="surface p-6 lg:col-span-5">
          <div className="label-xs mb-4">Log Transaction</div>
          <div className="space-y-3">
            <div className="flex gap-2">
              {["income", "expense", "investment"].map((k) => (
                <button
                  key={k}
                  data-testid={`txn-kind-${k}`}
                  onClick={() => setF({ ...f, kind: k })}
                  className={`flex-1 py-2 text-xs uppercase tracking-widest border transition-colors ${
                    f.kind === k ? "border-brand-500 bg-brand-500/10 text-white" : "border-white/10 text-slate-500 hover:text-white"
                  }`}
                >{k}</button>
              ))}
            </div>
            <input data-testid="txn-amount" type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="Amount" className="w-full bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
            <input value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} placeholder="Category" className="w-full bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
            <input value={f.account} onChange={(e) => setF({ ...f, account: e.target.value })} placeholder="Account" className="w-full bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
            <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className="w-full bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
            <input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Note (optional)" className="w-full bg-ink-950 border border-white/10 px-3 py-2 text-sm" />
            <button data-testid="txn-add" onClick={add} className="bg-brand-500 hover:bg-brand-400 py-2.5 w-full text-xs uppercase tracking-widest font-semibold flex items-center justify-center gap-2"><Plus size={14} weight="bold" /> Log</button>
          </div>
        </div>

        <div className="surface p-6 lg:col-span-7">
          <div className="label-xs mb-4">Expense Breakdown (This Month)</div>
          {pieData.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} strokeWidth={0}>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "#0A0D14", border: "1px solid rgba(255,255,255,0.1)", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-xs text-slate-500 py-8 text-center">No expenses this month.</div>
          )}
        </div>
      </div>

      <div className="surface p-6">
        <div className="flex justify-between items-center mb-4">
          <div className="label-xs">Recent Transactions</div>
          <span className="text-xs text-slate-500">{txns.length} total</span>
        </div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[10px] uppercase tracking-widest text-slate-500 border-b border-white/10">
                <th className="text-left py-2">Date</th>
                <th className="text-left py-2">Kind</th>
                <th className="text-left py-2">Category</th>
                <th className="text-left py-2">Account</th>
                <th className="text-right py-2">Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {txns.slice(0, 50).map((t) => (
                <tr key={t.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                  <td className="py-2 font-mono text-xs text-slate-400">{t.date}</td>
                  <td className="py-2"><span className={`pill ${t.kind === "income" ? "bg-pos/10 text-pos" : t.kind === "expense" ? "bg-neg/10 text-neg" : "bg-brand-500/10 text-brand-400"}`}>{t.kind}</span></td>
                  <td className="py-2">{t.category}</td>
                  <td className="py-2 text-slate-400">{t.account}</td>
                  <td className={`py-2 text-right font-mono ${t.kind === "income" ? "text-pos" : t.kind === "expense" ? "text-neg" : ""}`}>{t.kind === "expense" ? "-" : "+"}{Math.round(t.amount).toLocaleString()}</td>
                  <td className="py-2 text-right"><button onClick={() => del(t.id)} className="text-slate-500 hover:text-neg"><Trash size={12} /></button></td>
                </tr>
              ))}
              {!txns.length && <tr><td colSpan={6} className="py-8 text-center text-slate-500 text-xs">No transactions yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
