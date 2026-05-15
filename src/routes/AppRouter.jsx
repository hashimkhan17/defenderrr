import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import ProtectedRoute from "./ProtectedRoute"

import Login       from "../pages/auth/Login"
import Dashboard           from "../pages/Dashboard"
import Clients             from "../pages/Clients"
import FlaggedApplications from "../pages/FlaggedApplications"
import Analytics           from "../pages/Analytics"
import Reports             from "../pages/Reports"
import Settings            from "../pages/Settings"
import Chat                from "../pages/Chat_custom"
import AuditLog            from "../pages/AuditLog"
import DashboardLayout     from "../layouts/DashboardLayout"

const AppRouter = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index             element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"  element={<Dashboard />} />
          <Route path="clients"    element={<Clients />} />
          <Route path="flagged"    element={<FlaggedApplications />} />
          <Route path="analytics"  element={<Analytics />} />
          <Route path="reports"    element={<Reports />} />
          <Route path="chat"       element={<Chat />} />
          <Route path="settings"   element={<Settings />} />
          <Route path="audit"      element={<AuditLog />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default AppRouter