// frontend/src/services/analytics.service.js
import axiosInstance from "./axiosInstance"

export const getAnalyticsStats = (params) =>
  axiosInstance.get("/analytics/stats", { params })

export const getAnalyticsMetrics = (params) =>
  axiosInstance.get("/analytics/metrics", { params })

export const getExpectedVsActual = (params) =>
  axiosInstance.get("/analytics/expected-vs-actual", { params })