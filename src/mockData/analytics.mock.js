export const analyticsStats = {
  detectionAccuracy: {
    percentage: 82,
    valid: 137,
    total: 168,
  },
  duplicateRate: {
    percentage: 14,
    duplicates: 24,
    total: 168,
  },
  totalApplications: {
    count: 480,
    change: 12,
  },
  compliance: {
    percentage: 41,
    daysOnTrack: 4,
    behind: 2,
  },
}

export const analyticsMetrics = [
  { date: "31/03/2024", total: 12, valid: 9, flagged: 3, expected: 10, status: "ON TRACK" },
  { date: "30/03/2024", total: 11, valid: 8, flagged: 3, expected: 10, status: "ON TRACK" },
  { date: "29/03/2024", total: 11, valid: 9, flagged: 1, expected: 10, status: "ON TRACK" },
  { date: "28/03/2024", total: 9,  valid: 7, flagged: 2, expected: 10, status: "BEHIND" },
  { date: "27/03/2024", total: 7,  valid: 6, flagged: 1, expected: 10, status: "BEHIND" },
  { date: "26/03/2024", total: 10, valid: 8, flagged: 2, expected: 10, status: "ON TRACK" },
  { date: "25/03/2024", total: 11, valid: 9, flagged: 2, expected: 10, status: "ON TRACK" },
]

export const expectedVsActual = [
  { date: "Mar 1",  actual: 9,  expected: 10 },
  { date: "Mar 2",  actual: 8,  expected: 10 },
  { date: "Mar 3",  actual: 8,  expected: 10 },
  { date: "Mar 4",  actual: 8,  expected: 10 },
  { date: "Mar 5",  actual: 8,  expected: 10 },
  { date: "Mar 6",  actual: 9,  expected: 10 },
  { date: "Mar 7",  actual: 8,  expected: 10 },
  { date: "Mar 8",  actual: 9,  expected: 10 },
  { date: "Mar 9",  actual: 8,  expected: 10 },
]