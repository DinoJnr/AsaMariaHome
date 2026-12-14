// src/api/agent/agentDashboard.api.js
import axiosInstance from '../axiosInstance';

export const fetchAgentDashboardApi = async () =>
  (await axiosInstance.get('/agentDashboard/overview')).data;