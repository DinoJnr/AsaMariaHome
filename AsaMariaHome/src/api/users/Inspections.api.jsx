// src/api/users/inspections.api.js
import axiosInstance from '../axiosInstance';

export const requestInspectionApi = async (payload) => {
  const res = await axiosInstance.post('/user/inspections', payload);
  return res.data;
};

export const requestInspectionsApi = async (payload) => {
  const res = await axiosInstance.post('/inspection/inspections/request', payload);
  return res.data;
};

export const getAgentInspectionsApi = async () => {
  const response = await axiosInstance.get("/inspection/agent/inspections");
  return response.data;
};

export const updateInspectionStatusApi = async (inspectionId, payload) => {
  const response = await axiosInstance.patch(`/inspection/agent/inspections/${inspectionId}/status`, payload);
  return response.data;
};

export const replyToInspectionApi = async (inspectionId, payload) => {
  const response = await axiosInstance.post(`/inspection/agent/inspections/${inspectionId}/reply`, payload);
  return response.data;
};