import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (user === undefined)
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-xs tracking-[0.3em] uppercase">
        Loading LifeOS…
      </div>
    );
  if (!user) return <Navigate to="/login" state={{ from: loc }} replace />;
  if (roles && !roles.includes(user.role))
    return <Navigate to="/dashboard" replace />;
  return children;
}
