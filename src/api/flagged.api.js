import axiosInstance from "./axiosInstance"

export const getFlaggedStats = (params) =>
  axiosInstance.get("/flagged/stats", { params })

export const getFlaggedQueue = (params) =>
  axiosInstance.get("/flagged", { params })

export const updateFlaggedStatus = (id, status, notes = "") => {

  return axiosInstance.patch(`/flagged/${id}`, { status, notes })
}