import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import AppShell from "@/components/AppShell";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Dashboard from "@/pages/Dashboard";
import Planner from "@/pages/Planner";
import Finance from "@/pages/Finance";
import Work from "@/pages/Work";
import Learning from "@/pages/Learning";
import Communication from "@/pages/Communication";
import Analytics from "@/pages/Analytics";
import Reports from "@/pages/Reports";
import Admin from "@/pages/Admin";
import { Toaster } from "sonner";

function Shell({ children }) {
  return <AppShell>{children}</AppShell>;
}

function RootRedirect() {
  const { user } = useAuth();
  if (user === undefined) return null;
  return <Navigate to={user ? "/dashboard" : "/login"} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster theme="dark" position="top-right" richColors />
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<ProtectedRoute><Shell><Dashboard /></Shell></ProtectedRoute>} />
          <Route path="/planner" element={<ProtectedRoute><Shell><Planner /></Shell></ProtectedRoute>} />
          <Route path="/finance" element={<ProtectedRoute><Shell><Finance /></Shell></ProtectedRoute>} />
          <Route path="/work" element={<ProtectedRoute><Shell><Work /></Shell></ProtectedRoute>} />
          <Route path="/learning" element={<ProtectedRoute><Shell><Learning /></Shell></ProtectedRoute>} />
          <Route path="/communication" element={<ProtectedRoute><Shell><Communication /></Shell></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><Shell><Analytics /></Shell></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute><Shell><Reports /></Shell></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={["super_admin", "admin"]}><Shell><Admin /></Shell></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
