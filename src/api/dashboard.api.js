// src/services/dashboard.service.js
import axiosInstance from "./axiosInstance"

export const getDashboardStats = (params, config = {}) => {
  return axiosInstance.get("/dashboard/stats", { params, ...config })
}

export const getDashboardTrends = (params, config = {}) => {
  return axiosInstance.get("/dashboard/trends", { params, ...config })
}

export const getDashboardPerformance = (params, config = {}) => {
  return axiosInstance.get("/dashboard/performance", { params, ...config })
}