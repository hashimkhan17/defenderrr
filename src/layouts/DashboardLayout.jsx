// src/layouts/DashboardLayout.jsx
import { Outlet } from "react-router-dom"
import Sidebar from "../components/sidebar/Sidebar"
import TopBar from "../components/topbar/TopBar"
import { DateRangeProvider } from "../context/DateRangeContext"

const DashboardLayout = () => {
  return (
    <DateRangeProvider>
      <div className="flex h-screen bg-gray-100">
        
        {/* Sidebar — fixed left */}
        <Sidebar />

        {/* Right side — topbar + page content */}
        <div className="flex flex-col flex-1 min-h-0">
          <TopBar />
          
          {/* Page content scrolls here */}
          <main className="flex-1 overflow-y-auto p-6">
            <Outlet />
          </main>
        </div>

      </div>
    </DateRangeProvider>
  )
}

export default DashboardLayout