// src/pages/Settings.jsx
import { useState, useEffect } from "react"
import axiosInstance from "../api/axiosInstance"
import {
  Settings2, Save, Plus, Loader2,
  AlertTriangle, CheckCircle2, Users, Target, Tag,
  UserPlus, Trash2, Shield, Eye, EyeOff
} from "lucide-react"

const Settings = () => {
  const [activeTab, setActiveTab] = useState("clients")

  // ── Client Config State ──────────────────────────────────────
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(null)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [editingClient, setEditingClient] = useState(null)
  const [showAddClient, setShowAddClient] = useState(false)
  const [newClient, setNewClient] = useState({ name: "", target: 300, allowedRoles: "", keywords: "" })

  // ── User Management State ────────────────────────────────────
  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [showAddUser, setShowAddUser] = useState(false)
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "VIEWER", clientName: "" })
  const [savingUser, setSavingUser] = useState(false)
  const [deletingUser, setDeletingUser] = useState(null)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    fetchClients()
  }, [])

  useEffect(() => {
    if (activeTab === "users") fetchUsers()
  }, [activeTab])

  // ── Client Functions ─────────────────────────────────────────
  const fetchClients = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await axiosInstance.get("/clients/config")
      setClients(res.data?.data || res.data || [])
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load clients")
    } finally {
      setLoading(false)
    }
  }

  const handleSaveClient = async (clientId) => {
    try {
      setSaving(clientId)
      setError(null)
      const client = clients.find(c => c.id === clientId)
      await axiosInstance.patch(`/clients/${clientId}`, {
        target: Number(client.dailyQuota ?? client.target ?? 10),
        allowedRoles: client.allowedRoles,
        keywords: client.keywords,
      })
      setSuccess("Client configuration saved successfully")
      setEditingClient(null)
      setTimeout(() => setSuccess(null), 3000)
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save client configuration")
    } finally {
      setSaving(null)
    }
  }

  const handleAddClient = async () => {
    if (!newClient.name.trim()) return
    try {
      setSaving("new")
      setError(null)
      await axiosInstance.post("/clients", {
        name: newClient.name.trim(),
        allowedRoles: newClient.allowedRoles,
        keywords: newClient.keywords,
        dailyQuota: Number(newClient.target) || 10,
      })
      setSuccess("Client added successfully")
      setNewClient({ name: "", target: 300, allowedRoles: "", keywords: "" })
      setShowAddClient(false)
      await fetchClients()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add client")
    } finally {
      setSaving(null)
    }
  }

  const updateClientField = (id, field, value) => {
    setClients(prev => prev.map(c => c.id === id ? { ...c, [field]: value } : c))
    setEditingClient(id)
  }

  // ── User Functions ───────────────────────────────────────────
  const fetchUsers = async () => {
    try {
      setUsersLoading(true)
      const res = await axiosInstance.get("/auth/users")
      setUsers(res.data?.users || res.data || [])
    } catch (err) {
      setError("Failed to load users")
    } finally {
      setUsersLoading(false)
    }
  }

  const handleAddUser = async () => {
    if (!newUser.name.trim() || !newUser.email.trim() || !newUser.password.trim()) return
    try {
      setSavingUser(true)
      setError(null)
      await axiosInstance.post("/auth/users", newUser)
      setSuccess("User created successfully")
      setNewUser({ name: "", email: "", password: "", role: "VIEWER", clientName: "" })
      setShowAddUser(false)
      setShowPassword(false)
      await fetchUsers()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create user")
    } finally {
      setSavingUser(false)
    }
  }

  const handleDeleteUser = async (userId) => {
    if (!confirm("Are you sure you want to delete this user?")) return
    try {
      setDeletingUser(userId)
      setError(null)
      await axiosInstance.delete(`/auth/users/${userId}`)
      setSuccess("User deleted successfully")
      await fetchUsers()
      setTimeout(() => setSuccess(null), 3000)
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete user")
    } finally {
      setDeletingUser(null)
    }
  }

  if (loading && activeTab === "clients") {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading settings...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center">
            <Settings2 size={20} className="text-gray-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">Settings</h1>
            <p className="text-sm text-gray-500">Manage client configurations and user accounts</p>
          </div>
        </div>
        {activeTab === "clients" && (
          <button onClick={() => setShowAddClient(true)} className="flex items-center gap-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg px-4 py-2 transition-colors">
            <Plus size={15} /> Add Client
          </button>
        )}
        {activeTab === "users" && (
          <button onClick={() => { setShowAddUser(true); setShowPassword(false) }} className="flex items-center gap-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg px-4 py-2 transition-colors">
            <UserPlus size={15} /> Add User
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        <button onClick={() => setActiveTab("clients")} className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === "clients" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
          Client Config
        </button>
        <button onClick={() => setActiveTab("users")} className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === "users" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
          Users
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg px-4 py-3">
          <AlertTriangle size={15} /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-4 py-3">
          <CheckCircle2 size={15} /> {success}
        </div>
      )}

      {/* ── CLIENT CONFIG TAB ── */}
      {activeTab === "clients" && (
        <div className="space-y-4">
          {showAddClient && (
            <div className="bg-white rounded-xl border border-blue-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-gray-800">Add New Client</h2>
                <button onClick={() => setShowAddClient(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Client Name *</label>
                  <input type="text" value={newClient.name} onChange={e => setNewClient(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Client D" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Daily Quota</label>
                  <input type="number" value={newClient.target} onChange={e => setNewClient(p => ({ ...p, target: e.target.value }))} className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Allowed Roles <span className="text-gray-400 font-normal">(comma-separated)</span></label>
                  <input type="text" value={newClient.allowedRoles} onChange={e => setNewClient(p => ({ ...p, allowedRoles: e.target.value }))} placeholder="e.g. Software Engineer, DevOps, QA" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Required Keywords <span className="text-gray-400 font-normal">(comma-separated)</span></label>
                  <input type="text" value={newClient.keywords} onChange={e => setNewClient(p => ({ ...p, keywords: e.target.value }))} placeholder="e.g. Application submitted, Thank you" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowAddClient(false)} className="text-sm text-gray-600 border border-gray-200 rounded-lg px-4 py-2 hover:bg-gray-50">Cancel</button>
                <button onClick={handleAddClient} disabled={saving === "new" || !newClient.name.trim()} className="flex items-center gap-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg px-4 py-2 transition-colors disabled:opacity-50">
                  {saving === "new" ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  Add Client
                </button>
              </div>
            </div>
          )}

          {clients.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-400">
              <Users size={32} className="mx-auto mb-3 opacity-40" />
              <p className="text-sm">No clients configured yet. Add your first client above.</p>
            </div>
          ) : (
            clients.map((client) => (
              <div key={client.id} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Users size={16} className="text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-gray-800">{client.name}</h3>
                      <p className="text-xs text-gray-400">Client ID: {client.id}...</p>
                    </div>
                  </div>
                  {editingClient === client.id && (
                    <button onClick={() => handleSaveClient(client.id)} disabled={saving === client.id} className="flex items-center gap-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50">
                      {saving === client.id ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                      Save Changes
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2"><Target size={12} />Daily Quota</label>
                    <input type="number" value={client.dailyQuota ?? client.target ?? 10} onChange={e => updateClientField(client.id, "dailyQuota", e.target.value)} className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2"><Users size={12} />Allowed Job Roles</label>
                    <textarea value={client.allowedRoles ?? ""} onChange={e => updateClientField(client.id, "allowedRoles", e.target.value)} rows={3} className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2"><Tag size={12} />Required Keywords</label>
                    <textarea value={client.keywords ?? ""} onChange={e => updateClientField(client.id, "keywords", e.target.value)} rows={3} className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                  </div>
                </div>
                {(client.allowedRoles || client.keywords) && (
                  <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-2">
                    {(client.allowedRoles ?? "").split(",").filter(Boolean).map((role, i) => (
                      <span key={i} className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">{role.trim()}</span>
                    ))}
                    {(client.keywords ?? "").split(",").filter(Boolean).map((kw, i) => (
                      <span key={i} className="text-xs bg-green-50 text-green-700 px-2.5 py-1 rounded-full">#{kw.trim()}</span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ── USERS TAB ── */}
      {activeTab === "users" && (
        <div className="space-y-4">

          {/* Add User Form */}
          {showAddUser && (
            <div className="bg-white rounded-xl border border-blue-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-gray-800">Add New User</h2>
                <button onClick={() => { setShowAddUser(false); setShowPassword(false) }} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                  <input type="text" value={newUser.name} onChange={e => setNewUser(p => ({ ...p, name: e.target.value }))} placeholder="e.g. John Doe" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                  <input type="email" value={newUser.email} onChange={e => setNewUser(p => ({ ...p, email: e.target.value }))} placeholder="e.g. john@example.com" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={newUser.password}
                      onChange={e => setNewUser(p => ({ ...p, password: e.target.value }))}
                      placeholder="Min 6 characters"
                      className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(p => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role *</label>
                  <select value={newUser.role} onChange={e => setNewUser(p => ({ ...p, role: e.target.value, clientName: e.target.value === "SUPERVISOR" ? "" : p.clientName }))} className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="VIEWER">Viewer (Client)</option>
                    <option value="SUPERVISOR">Supervisor</option>
                  </select>
                </div>
                {newUser.role === "VIEWER" && (
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Client Name * <span className="text-gray-400 font-normal">(must match exactly)</span>
                    </label>
                    <select
                      value={newUser.clientName}
                      onChange={e => setNewUser(p => ({ ...p, clientName: e.target.value }))}
                      className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select a client...</option>
                      {clients.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => { setShowAddUser(false); setShowPassword(false) }} className="text-sm text-gray-600 border border-gray-200 rounded-lg px-4 py-2 hover:bg-gray-50">Cancel</button>
                <button
                  onClick={handleAddUser}
                  disabled={savingUser || !newUser.name.trim() || !newUser.email.trim() || !newUser.password.trim() || (newUser.role === "VIEWER" && !newUser.clientName)}
                  className="flex items-center gap-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg px-4 py-2 transition-colors disabled:opacity-50"
                >
                  {savingUser ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                  Create User
                </button>
              </div>
            </div>
          )}

          {/* Users Table */}
          <div className="bg-white rounded-xl border border-gray-200">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-800">All Users</h2>
            </div>
            {usersLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              </div>
            ) : users.length === 0 ? (
              <div className="py-10 text-center text-gray-400">
                <Users size={32} className="mx-auto mb-3 opacity-40" />
                <p className="text-sm">No users found</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                    <th className="px-5 py-3 font-medium">Name</th>
                    <th className="px-5 py-3 font-medium">Email</th>
                    <th className="px-5 py-3 font-medium">Role</th>
                    <th className="px-5 py-3 font-medium">Client</th>
                    <th className="px-5 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user.id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center text-xs font-semibold text-gray-600">
                            {user.name?.charAt(0)?.toUpperCase()}
                          </div>
                          <span className="font-medium text-gray-800">{user.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-gray-500">{user.email}</td>
                      <td className="px-5 py-3.5">
                        {user.role === "SUPERVISOR" || user.role === "ADMIN" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-100 text-blue-700">
                            <Shield size={11} /> {user.role}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">
                            <Eye size={11} /> VIEWER
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {user.clientName ? (
                          <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{user.clientName}</span>
                        ) : (
                          <span className="text-xs text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          onClick={() => handleDeleteUser(user.id)}
                          disabled={deletingUser === user.id}
                          className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {deletingUser === user.id ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

    </div>
  )
}

export default Settings