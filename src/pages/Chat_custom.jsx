// src/pages/Chat.jsx
// Custom Thesys C1-style chat — no SDK dependencies
// Connects to n8n via Express backend /api/chat

import { useState, useRef, useEffect, useCallback } from "react"
import { Send, RotateCcw, Plus, TrendingUp, TrendingDown, Minus, PanelLeft, Trash2, Download } from "lucide-react"
import ReactMarkdown from "react-markdown"

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api"
const STORAGE_KEY = "apptracker_chat_sessions"

// ─── QUICK PROMPTS ────────────────────────────────────────────────────────────
const QUICK_PROMPTS = [
  { icon: "📊", text: "Give me today's application summary" },
  { icon: "🚩", text: "Show flagged applications this week" },
  { icon: "🔴", text: "Show duplicate screenshots from this week" },
  { icon: "🎯", text: "Which clients missed their quota today?" },
  { icon: "📈", text: "What trends do you see this week?" },
  { icon: "⚡", text: "What should I review first?" },
  { icon: "📄", text: "Generate a performance report for Client A" },
  { icon: "❓", text: "What are the top reasons for rejection?" },
]

// ─── STORAGE HELPERS ─────────────────────────────────────────────────────────
const loadSessions = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch { }
  return [{ id: "default", label: "New Chat", messages: [] }]
}

const saveSessions = (sessions) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions))
  } catch { }
}

// ─── PARSE RESPONSE ───────────────────────────────────────────────────────────
function parseResponse(raw) {
  try {
    const text = typeof raw === "string" ? raw :
      raw?.output ?? raw?.text ?? raw?.message ?? JSON.stringify(raw)
    const match = text.match(/```json\s*([\s\S]*?)```/) || text.match(/(\{[\s\S]*\})/m)
    if (match) {
      const rich = JSON.parse(match[1])
      const plain = text.replace(/```json[\s\S]*?```/, "").trim()
      return { plain, rich }
    }
    return { plain: text, rich: null }
  } catch {
    return {
      plain: typeof raw === "string" ? raw : raw?.output ?? raw?.text ?? "Sorry, I could not process that.",
      rich: null
    }
  }
}

// ─── CSV EXPORT HELPER ────────────────────────────────────────────────────────
function downloadCSV(data, filename = "report.csv") {
  const rows = []

  if (data.type === "report") {
    // Export report sections as CSV
    rows.push(["Section", "Metric", "Value"])
    ;(data.sections ?? []).forEach(sec => {
      ;(sec.rows ?? []).forEach(row => {
        rows.push([sec.label, row.label, row.value])
      })
    })
    if (data.recommendation) {
      rows.push(["Recommendation", "", data.recommendation])
    }
  } else if (data.type === "table") {
    // Export table as CSV
    if (data.headers) rows.push(data.headers)
    const tabs = data.tabs ?? [{ rows: data.rows ?? [] }]
    tabs.forEach(tab => {
      ;(tab.rows ?? []).forEach(row => rows.push(row))
    })
  } else if (data.type === "stats") {
    // Export stats as CSV
    rows.push(["Metric", "Value"])
    ;(data.stats ?? []).forEach(stat => {
      rows.push([stat.label, stat.value])
    })
  }

  const csv = rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n")
  const blob = new Blob([csv], { type: "text/csv" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// ─── RICH UI COMPONENTS ───────────────────────────────────────────────────────
function Badge({ value }) {
  if (!value) return <span className="text-gray-400">—</span>
  const v = String(value).toLowerCase()
  let cls = "bg-gray-100 text-gray-600"
  if (v.includes("pending")) cls = "bg-amber-50 text-amber-700 border border-amber-200"
  if (v.includes("approved") || v.includes("scaling") || v.includes("track")) cls = "bg-green-50 text-green-700 border border-green-200"
  if (v.includes("reject") || v.includes("duplicate") || v.includes("flagged")) cls = "bg-red-50 text-red-600 border border-red-200"
  if (v.includes("mismatch")) cls = "bg-orange-50 text-orange-700 border border-orange-200"
  if (v.includes("missing") || v.includes("keyword")) cls = "bg-purple-50 text-purple-700 border border-purple-200"
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap ${cls}`}>{value}</span>
}

function DonutChart({ segments }) {
  const size = 110, stroke = 20, r = (size - stroke) / 2, circ = 2 * Math.PI * r, cx = size / 2
  const colors = ["#18181b", "#52525b", "#a1a1aa", "#d4d4d8", "#e4e4e7"]
  const total = segments.reduce((s, seg) => s + seg.value, 0)
  let offset = 0
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)", flexShrink: 0 }}>
      <circle cx={cx} cy={cx} r={r} fill="none" stroke="#f4f4f5" strokeWidth={stroke} />
      {segments.map((seg, i) => {
        const dash = (seg.value / total) * circ
        const el = (
          <circle key={i} cx={cx} cy={cx} r={r} fill="none"
            stroke={colors[i % colors.length]} strokeWidth={stroke}
            strokeDasharray={`${dash} ${circ}`} strokeDashoffset={-offset} strokeLinecap="butt" />
        )
        offset += dash
        return el
      })}
    </svg>
  )
}

function RichResponse({ data, onRelatedClick }) {
  const [activeTab, setActiveTab] = useState(0)
  if (!data) return null
  const isBadgeCol = (h) => ["status", "decision", "reason"].some(k => h?.toLowerCase().includes(k))

  const Related = ({ related }) => related?.length > 0 ? (
    <div className="border-t border-gray-100 px-5 py-3">
      <p className="text-xs text-gray-400 mb-2 font-medium">Related Queries</p>
      {related.map((r, i) => (
        <button key={i} onClick={() => onRelatedClick(r)}
          className="w-full flex items-center justify-between py-2.5 border-t border-gray-50 text-sm text-gray-600 hover:text-gray-900 text-left transition-colors first:border-t-0 group">
          <span>{r}</span>
          <span className="text-gray-300 group-hover:text-gray-500 text-lg leading-none">+</span>
        </button>
      ))}
    </div>
  ) : null

  // ── Download Button ──
  const DownloadButton = ({ filename }) => (
    <button
      onClick={() => downloadCSV(data, filename)}
      className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800 border border-gray-200 hover:border-gray-400 rounded-lg px-3 py-1.5 transition-all hover:bg-gray-50"
    >
      <Download size={12} />
      Download CSV
    </button>
  )

  if (data.type === "stats") {
    const icons = { submitted: "📬", approved: "✅", flagged: "🚩", duplicates: "🔴", quota: "🎯", valid: "✔️", pending: "⏳" }
    const pairs = []
    for (let i = 0; i < (data.stats || []).length; i += 2)
      pairs.push([data.stats[i], data.stats[i + 1]].filter(Boolean))
    return (
      <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-sm">
        <div className="px-5 pt-4 pb-2 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{data.title ?? "Summary"}</h3>
            {data.subtitle && <p className="text-xs text-gray-400 mt-0.5">{data.subtitle}</p>}
          </div>
          <DownloadButton filename={`stats-${Date.now()}.csv`} />
        </div>
        <div className="border-t border-gray-100">
          {pairs.map((pair, i) => (
            <div key={i} className={`grid grid-cols-2 ${i < pairs.length - 1 ? "border-b border-gray-100" : ""}`}>
              {pair.map((stat, j) => {
                const isUp = stat.delta?.startsWith("+"), isDown = stat.delta?.startsWith("-")
                return (
                  <div key={j} className={`flex items-center gap-3 p-4 ${j === 0 ? "border-r border-gray-100" : ""}`}>
                    <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-sm flex-shrink-0">{icons[stat.key] ?? "📊"}</div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-gray-400 truncate">{stat.label}</div>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-lg font-semibold text-gray-900 font-mono tracking-tight">{stat.value}</span>
                        {stat.delta && (
                          <span className={`text-xs font-medium flex items-center gap-0.5 ${isUp ? "text-green-600" : isDown ? "text-red-500" : "text-gray-400"}`}>
                            {isUp ? <TrendingUp size={10} /> : isDown ? <TrendingDown size={10} /> : <Minus size={10} />}{stat.delta}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <Related related={data.related} />
      </div>
    )
  }

  if (data.type === "table") {
    const tabs = data.tabs ?? [{ label: "All", rows: data.rows ?? [] }]
    const active = tabs[activeTab] ?? tabs[0]
    return (
      <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-sm">
        <div className="px-5 pt-4 pb-2 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{data.title}</h3>
            {data.subtitle && <p className="text-xs text-gray-400 mt-0.5">{data.subtitle}</p>}
          </div>
          <DownloadButton filename={`table-${Date.now()}.csv`} />
        </div>
        {tabs.length > 1 && (
          <div className="flex px-5 border-t border-gray-100">
            {tabs.map((t, i) => (
              <button key={i} onClick={() => setActiveTab(i)}
                className={`flex items-center gap-1 px-3 py-2 text-xs border-b-2 transition-colors whitespace-nowrap font-medium ${i === activeTab ? "border-gray-900 text-gray-900" : "border-transparent text-gray-400 hover:text-gray-600"}`}>
                {t.icon && <span>{t.icon}</span>}{t.label}
              </button>
            ))}
          </div>
        )}
        <div className="overflow-x-auto border-t border-gray-100">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50">
                {(data.headers ?? []).map((h, i) => (
                  <th key={i} className="text-left px-4 py-2.5 font-medium text-gray-500 whitespace-nowrap border-b border-gray-100">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {!(active.rows ?? []).length
                ? <tr><td colSpan={data.headers?.length} className="text-center py-8 text-sm text-gray-400">No records found</td></tr>
                : (active.rows ?? []).map((row, i) => (
                  <tr key={i} className="hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-b-0">
                    {row.map((cell, j) => (
                      <td key={j} className="px-4 py-3 text-gray-700 whitespace-nowrap">
                        {isBadgeCol(data.headers?.[j]) ? <Badge value={cell} />
                          : j === data.urlCol ? (cell ? <a href={cell} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">View ↗</a> : <span className="text-gray-400">—</span>)
                          : (cell || <span className="text-gray-400">—</span>)}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <Related related={data.related} />
      </div>
    )
  }

  if (data.type === "donut") {
    const colors = ["#18181b", "#52525b", "#a1a1aa", "#d4d4d8", "#e4e4e7"]
    const total = (data.segments ?? []).reduce((s, seg) => s + seg.value, 0)
    return (
      <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-sm">
        <div className="px-5 pt-4 pb-2">
          <h3 className="text-sm font-semibold text-gray-900">{data.title}</h3>
          {data.subtitle && <p className="text-xs text-gray-400 mt-0.5">{data.subtitle}</p>}
        </div>
        <div className="flex items-center gap-6 px-5 py-4 border-t border-gray-100">
          <DonutChart segments={data.segments ?? []} />
          <div className="flex flex-col gap-2">
            {(data.segments ?? []).map((seg, i) => (
              <div key={i} className="flex items-center gap-2 text-xs">
                <div className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: colors[i % colors.length] }} />
                <span className="text-gray-500 flex-1">{seg.label}</span>
                <span className="font-semibold text-gray-900 font-mono ml-3">{Math.round((seg.value / total) * 100)}%</span>
              </div>
            ))}
          </div>
        </div>
        <Related related={data.related} />
      </div>
    )
  }

  if (data.type === "insight" || data.type === "report") {
    return (
      <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-sm">
        <div className="px-5 pt-4 pb-2 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{data.title ?? "Insights"}</h3>
            {data.subtitle && <p className="text-xs text-gray-400 mt-0.5">{data.subtitle}</p>}
          </div>
          {/* Download button only for report type */}
          {data.type === "report" && (
            <DownloadButton filename={`report-${(data.title ?? "report").toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().split("T")[0]}.csv`} />
          )}
        </div>
        {data.type === "insight" && (
          <div className="px-5 py-4 border-t border-gray-100">
            {data.intro && <p className="text-sm text-gray-700 leading-relaxed mb-3">{data.intro}</p>}
            <div className="flex flex-col gap-2">
              {(data.points ?? []).map((p, i) => (
                <div key={i} className="flex items-start gap-2 text-sm text-gray-600 leading-relaxed">
                  <div className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-2 flex-shrink-0" /><span>{p}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {data.type === "report" && (
          <>
            {(data.sections ?? []).map((sec, i) => (
              <div key={i} className="border-t border-gray-100 px-5 py-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-2">{sec.label}</p>
                <div className="flex flex-col gap-1.5">
                  {(sec.rows ?? []).map((row, j) => (
                    <div key={j} className="flex justify-between items-center text-sm">
                      <span className="text-gray-500">{row.label}</span>
                      <span className="font-semibold text-gray-900 font-mono text-xs">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {data.recommendation && (
              <div className="border-t border-gray-100 px-5 py-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-2">Recommendation</p>
                <div className="bg-gray-50 rounded-xl px-3 py-2.5 text-sm text-gray-700 leading-relaxed">{data.recommendation}</div>
              </div>
            )}
          </>
        )}
        <Related related={data.related} />
      </div>
    )
  }

  return (
    <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-sm">
      <div className="px-5 pt-4 pb-2"><h3 className="text-sm font-semibold text-gray-900">Response</h3></div>
      <div className="px-5 py-4 border-t border-gray-100 text-sm text-gray-700 leading-relaxed chat-markdown">
        <ReactMarkdown>{data.text ?? data.intro ?? JSON.stringify(data)}</ReactMarkdown>
      </div>
    </div>
  )
}

// ─── TYPING INDICATOR ─────────────────────────────────────────────────────────
function Typing() {
  return (
    <div className="flex gap-1 items-center py-1 px-1">
      {[0, 150, 300].map((d, i) => (
        <span key={i} className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: `${d}ms` }} />
      ))}
    </div>
  )
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
const Chat = () => {
  const [sessions, setSessions] = useState(loadSessions)
  const [activeSession, setActiveSession] = useState(() => loadSessions()[0]?.id ?? "default")
  const [messages, setMessages] = useState(() => loadSessions()[0]?.messages ?? [])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const leftRef = useRef(null)
  const rightRef = useRef(null)
  const textareaRef = useRef(null)
  const sessionId = useRef(activeSession)

  useEffect(() => {
    leftRef.current?.scrollTo({ top: leftRef.current.scrollHeight, behavior: "smooth" })
    rightRef.current?.scrollTo({ top: rightRef.current.scrollHeight, behavior: "smooth" })
  }, [messages, loading])

  useEffect(() => {
    saveSessions(sessions)
  }, [sessions])

  const autoResize = () => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "22px"
    el.style.height = Math.min(el.scrollHeight, 120) + "px"
  }

  const switchSession = (sessionId_) => {
    const session = sessions.find(s => s.id === sessionId_)
    if (session) {
      setActiveSession(sessionId_)
      setMessages(session.messages || [])
      sessionId.current = sessionId_
    }
  }

  const send = useCallback(async (overrideText) => {
    const text = (overrideText ?? input).trim()
    if (!text || loading) return

    const userMsg = { id: Date.now(), role: "user", text }

    setMessages(prev => {
      const newMsgs = [...prev, userMsg]
      setSessions(s => s.map(sess =>
        sess.id === activeSession
          ? {
              ...sess,
              messages: newMsgs,
              label: sess.label === "New Chat"
                ? text.slice(0, 30) + (text.length > 30 ? "..." : "")
                : sess.label
            }
          : sess
      ))
      return newMsgs
    })

    setInput("")
    if (textareaRef.current) textareaRef.current.style.height = "22px"
    setLoading(true)

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: text }],
          threadId: sessionId.current,
          prompt: { id: `msg_${Date.now()}`, role: "user", content: text },
          responseId: `resp_${Date.now()}`,
        }),
      })
      const raw = await res.json()
      const responseText = raw?.choices?.[0]?.message?.content ?? raw?.output ?? raw?.text ?? "Sorry, I could not process that."
      const { plain, rich } = parseResponse(responseText)
      const botMsg = { id: Date.now() + 1, role: "bot", plain, rich }

      setMessages(prev => {
        const newMsgs = [...prev, botMsg]
        setSessions(s => s.map(sess =>
          sess.id === activeSession ? { ...sess, messages: newMsgs } : sess
        ))
        return newMsgs
      })
    } catch {
      const errMsg = { id: Date.now() + 1, role: "bot", plain: "Connection error. Please check your backend server.", rich: null }
      setMessages(prev => {
        const newMsgs = [...prev, errMsg]
        setSessions(s => s.map(sess =>
          sess.id === activeSession ? { ...sess, messages: newMsgs } : sess
        ))
        return newMsgs
      })
    } finally {
      setLoading(false)
    }
  }, [input, loading, activeSession])

  const newChat = () => {
    const id = `sess_${Date.now()}`
    const newSession = { id, label: "New Chat", messages: [] }
    sessionId.current = id
    setSessions(prev => [newSession, ...prev])
    setActiveSession(id)
    setMessages([])
    setInput("")
  }

  const deleteSession = (e, sessionId_) => {
    e.stopPropagation()
    setSessions(prev => {
      const updated = prev.filter(s => s.id !== sessionId_)
      if (updated.length === 0) {
        const fallback = { id: "default", label: "New Chat", messages: [] }
        setActiveSession("default")
        setMessages([])
        return [fallback]
      }
      if (sessionId_ === activeSession) {
        setActiveSession(updated[0].id)
        setMessages(updated[0].messages || [])
      }
      return updated
    })
  }

  return (
    <div className="flex h-full -m-6 bg-white overflow-hidden">

      {/* Sidebar */}
      {sidebarOpen && (
        <div className="w-56 border-r border-gray-100 flex flex-col flex-shrink-0 bg-white">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-black rounded-md flex items-center justify-center">
                <span className="text-white text-xs font-bold">V</span>
              </div>
              <span className="text-sm font-semibold text-gray-900">AI Chat</span>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 transition-colors">
              <PanelLeft size={14} />
            </button>
          </div>
          <div className="px-3 py-2">
            <button onClick={newChat}
              className="w-full flex items-center justify-between px-3 py-2 bg-black text-white text-sm rounded-lg hover:bg-gray-800 transition-colors font-medium">
              New Chat <Plus size={14} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-2 py-1">
            <p className="px-2 py-1.5 text-xs text-gray-400 font-medium">History</p>
            {sessions.map(s => (
              <div key={s.id} className={`group flex items-center rounded-lg mb-0.5 ${s.id === activeSession ? "bg-gray-100" : "hover:bg-gray-50"}`}>
                <button
                  onClick={() => switchSession(s.id)}
                  className="flex-1 text-left px-3 py-2 text-sm truncate transition-colors"
                  style={{ color: s.id === activeSession ? "#111827" : "#6b7280" }}
                >
                  {s.label}
                </button>
                <button
                  onClick={(e) => deleteSession(e, s.id)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 mr-1 text-gray-400 hover:text-red-500 transition-all rounded"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">

        {/* Column headers */}
        <div className="grid grid-cols-[1fr_1px_1fr] border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2 px-4 py-2.5">
            {!sidebarOpen && (
              <button onClick={() => setSidebarOpen(true)} className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 transition-colors mr-1">
                <PanelLeft size={14} />
              </button>
            )}
            <span className="text-xs text-gray-400 font-medium">Plain Response</span>
          </div>
          <div className="bg-gray-100" />
          <div className="flex items-center px-4 py-2.5">
            <span className="text-xs text-gray-400 font-medium">Rich UI Response</span>
          </div>
        </div>

        {/* Split panels */}
        <div className="grid grid-cols-[1fr_1px_1fr] flex-1 overflow-hidden min-h-0">

          {/* Left — plain text */}
          <div ref={leftRef} className="overflow-y-auto px-5 py-4 flex flex-col gap-3">
            {messages.length === 0 && !loading && (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-300">
                <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-xl">💬</div>
                <p className="text-xs text-center">Plain text responses appear here</p>
              </div>
            )}
            {messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                {msg.role === "user"
                  ? <div className="bg-black text-white rounded-2xl rounded-br-sm px-3 py-2 text-sm max-w-[80%]">{msg.text}</div>
                  : <div className="text-sm text-gray-700 leading-relaxed chat-markdown">
                      <ReactMarkdown>{msg.plain}</ReactMarkdown>
                    </div>
                }
              </div>
            ))}
            {loading && <Typing />}
          </div>

          <div className="bg-gray-100 flex-shrink-0" />

          {/* Right — rich UI */}
          <div ref={rightRef} className="overflow-y-auto px-5 py-4 flex flex-col gap-3">
            {messages.length === 0 && !loading && (
              <div className="flex flex-col items-center justify-center h-full gap-4 text-gray-300">
                <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-xl">📊</div>
                <p className="text-xs text-center max-w-[180px]">Ask me anything about your application data</p>
                <div className="flex flex-wrap gap-1.5 justify-center max-w-[280px]">
                  {QUICK_PROMPTS.slice(0, 4).map((p, i) => (
                    <button key={i} onClick={() => send(p.text)}
                      className="flex items-center gap-1 px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-500 hover:border-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-all">
                      {p.icon} {p.text.slice(0, 20)}...
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start w-full"}`}>
                {msg.role === "user"
                  ? <div className="bg-black text-white rounded-2xl rounded-br-sm px-3 py-2 text-sm max-w-[80%]">{msg.text}</div>
                  : <div className="w-full">
                      <RichResponse
                        data={msg.rich ?? { type: "insight", title: "Response", intro: msg.plain }}
                        onRelatedClick={send}
                      />
                    </div>
                }
              </div>
            ))}
            {loading && (
              <div className="border border-gray-200 rounded-2xl p-4 bg-white w-full">
                <Typing />
              </div>
            )}
          </div>
        </div>

        {/* Input area */}
        <div className="border-t border-gray-100 px-5 py-3 flex-shrink-0 bg-white">
          <div className="flex gap-1.5 mb-2.5 flex-wrap">
            {QUICK_PROMPTS.map((p, i) => (
              <button key={i} onClick={() => send(p.text)} disabled={loading}
                className="flex items-center gap-1 px-2.5 py-1 border border-gray-200 rounded-full text-xs text-gray-500 hover:border-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap">
                {p.icon} {p.text}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2 border border-gray-200 rounded-xl px-4 py-2.5 focus-within:border-gray-400 transition-colors bg-white">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => { setInput(e.target.value); autoResize() }}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send() } }}
              placeholder="Ask anything about your application data…"
              rows={1}
              disabled={loading}
              className="flex-1 resize-none outline-none bg-transparent text-sm text-gray-800 placeholder-gray-400 min-h-[22px] max-h-[120px] leading-relaxed disabled:opacity-50"
            />
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                onClick={() => {
                  setMessages([])
                  setSessions(prev => prev.map(s => s.id === activeSession ? { ...s, messages: [] } : s))
                  setInput("")
                }}
                title="Clear"
                className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-all">
                <RotateCcw size={12} />
              </button>
              <button onClick={() => send()} disabled={loading || !input.trim()}
                className="w-8 h-8 rounded-lg bg-black flex items-center justify-center text-white hover:bg-gray-800 transition-colors disabled:bg-gray-200 disabled:cursor-not-allowed">
                <Send size={13} />
              </button>
            </div>
          </div>
          <p className="text-xs text-gray-400 text-center mt-1.5">Enter to send · Shift+Enter for new line</p>
        </div>
      </div>
    </div>
  )
}

export default Chat