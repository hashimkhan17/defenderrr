const statusStyles = {
  "ON TRACK": "bg-green-100 text-green-700",
  "BEHIND": "bg-red-100 text-red-600",
  "PENDING": "bg-yellow-100 text-yellow-700",
  "APPROVED": "bg-green-100 text-green-700",
  "REJECTED": "bg-red-100 text-red-600",
  "DUPLICATE": "bg-red-500 text-white",
  "NO SUBMISSION PROOF": "bg-orange-400 text-white",
  "JOB MISMATCH": "bg-orange-500 text-white",
  "KEYWORD MISSING": "bg-yellow-500 text-white",
  "INVALID FORMAT": "bg-gray-400 text-white",
}

const StatusBadge = ({ status }) => {
  const style = statusStyles[status] || "bg-gray-100 text-gray-600"

  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${style}`}>
      {status}
    </span>
  )
}

export default StatusBadge