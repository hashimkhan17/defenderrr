// src/components/sidebar/Sidebar.jsx
import { NavLink } from "react-router-dom"
import {
  LayoutDashboard, Users, Flag,
  BarChart2, FileText, Settings, MessageSquareText, ClipboardList,
} from "lucide-react"
import { useAuth } from "../../context/AuthContext"

const Sidebar = () => {
  const { logout, isSupervisor, isViewer, user } = useAuth()

  const navItems = [
    { label: "Dashboard",            path: "/dashboard", icon: LayoutDashboard, show: true },
    { label: "Clients",              path: "/clients",   icon: Users,            show: isSupervisor },
    { label: "Flagged Applications", path: "/flagged",   icon: Flag,             show: true },
    { label: "Analytics",            path: "/analytics", icon: BarChart2,        show: true },
    { label: "Reports",              path: "/reports",   icon: FileText,         show: true },
    { label: "AI Assistant",         path: "/chat",      icon: MessageSquareText, show: isSupervisor },
    { label: "Audit Log",            path: "/audit",     icon: ClipboardList,    show: isSupervisor },
    { label: "Settings",             path: "/settings",  icon: Settings,         show: isSupervisor },
  ]

  return (
    <div className="w-45 h-screen bg-[#1e2533] flex flex-col">

      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
          <span className="text-white text-sm font-bold">✓</span>
        </div>
        <span className="text-white font-semibold text-lg">AppTracker</span>
      </div>

      {/* Viewer badge */}
      {isViewer && (
        <div className="mx-3 mt-3 px-3 py-2 bg-blue-900/40 border border-blue-700/40 rounded-lg">
          <p className="text-xs text-blue-300 font-medium">👁 View Only</p>
          <p className="text-xs text-blue-400 mt-0.5 truncate">{user?.clientName}</p>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.filter(item => item.show).map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive ? "bg-blue-600 text-white" : "text-gray-400 hover:bg-white/10 hover:text-white"
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 py-4 border-t border-white/10">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-400 hover:bg-white/10 hover:text-white transition-colors"
        >
          Logout
        </button>
      </div>

    </div>
  )
}

export default Sidebar