import axiosInstance from "./axiosInstance"

export const getClientsStats = (params) =>
  axiosInstance.get("/clients/stats", { params })

export const getClients = (params) =>
  axiosInstance.get("/clients", { params })