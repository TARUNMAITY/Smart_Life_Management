import { useEffect, useState } from "react";
import api from "@/lib/api";
import { ShieldCheck, Users, Cpu, WarningOctagon } from "@phosphor-icons/react";

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [health, setHealth] = useState(null);

  const load = async () => {
    const [u, l, h] = await Promise.all([
      api.get("/admin/users"),
      api.get("/admin/audit-logs?limit=100"),
      api.get("/admin/health"),
    ]);
    setUsers(u.data); setLogs(l.data); setHealth(h.data);
  };
  useEffect(() => { load(); const id = setInterval(load, 20000); return () => clearInterval(id); }, []);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <div className="label-xs text-warn">Super Admin Console</div>
        <h1 className="font-display text-4xl tracking-tighter">System Command</h1>
        <p className="text-slate-400 text-sm mt-1">Full visibility: users, audit trail, and infrastructure health.</p>
      </div>

      {/* health strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface p-5">
          <div className="flex items-center justify-between"><div className="label-xs">CPU</div><Cpu size={14} className="text-brand-400" /></div>
          <div className="mt-2 font-mono text-2xl">{health?.system?.cpu ?? "—"}%</div>
        </div>
        <div className="surface p-5">
          <div className="flex items-center justify-between"><div className="label-xs">Memory</div><Cpu size={14} className="text-warn" /></div>
          <div className="mt-2 font-mono text-2xl">{health?.system?.memory ?? "—"}%</div>
        </div>
        <div className="surface p-5">
          <div className="flex items-center justify-between"><div className="label-xs">Users</div><Users size={14} className="text-pos" /></div>
          <div className="mt-2 font-mono text-2xl">{health?.db?.users ?? "—"}</div>
        </div>
        <div className="surface p-5">
          <div className="flex items-center justify-between"><div className="label-xs">Failed Logins</div><WarningOctagon size={14} className="text-neg" /></div>
          <div className="mt-2 font-mono text-2xl">{health?.security?.failed_logins ?? "—"}</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="surface p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="label-xs">Users</div>
            <span className="pill bg-white/5 text-slate-400">{users.length}</span>
          </div>
          <div className="max-h-[400px] overflow-auto scrollbar-thin">
            <table className="w-full text-sm">
              <thead className="text-[10px] uppercase tracking-widest text-slate-500">
                <tr className="border-b border-white/10">
                  <th className="text-left py-2">Name</th>
                  <th className="text-left py-2">Email</th>
                  <th className="text-left py-2">Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-white/5">
                    <td className="py-2">{u.name}</td>
                    <td className="py-2 font-mono text-xs">{u.email}</td>
                    <td className="py-2">
                      <span className={`pill ${u.role === "super_admin" ? "bg-warn/10 text-warn" : "bg-white/5 text-slate-400"}`}>{u.role}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="surface p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="label-xs">Audit Log (last 100)</div>
            <ShieldCheck size={14} className="text-warn" />
          </div>
          <div className="max-h-[400px] overflow-auto scrollbar-thin space-y-1">
            {logs.map((l) => (
              <div key={l.id} className="grid grid-cols-12 gap-2 py-1.5 border-b border-white/5 text-xs">
                <div className="col-span-5 font-mono text-[10px] text-slate-500">{new Date(l.ts).toLocaleString()}</div>
                <div className="col-span-3">{l.action}</div>
                <div className="col-span-2 text-slate-400">{l.resource}</div>
                <div className="col-span-2 text-right">
                  <span className={`pill ${l.status === "failed" ? "bg-red-500/10 text-red-400" : "bg-pos/10 text-pos"}`}>{l.status}</span>
                </div>
              </div>
            ))}
            {!logs.length && <div className="text-xs text-slate-500 py-8 text-center">No events yet.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
