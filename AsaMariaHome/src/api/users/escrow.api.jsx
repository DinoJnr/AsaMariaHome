// src/api/users/escrow.api.js
import axiosInstance from '../axiosInstance';

export const getEscrowQuoteApi = async (propertyId) =>
  (await axiosInstance.get(`/userEscrow/escrow/quote/${propertyId}`)).data;

export const initiateEscrowApi = async (propertyId, pin) =>
  (await axiosInstance.post('/userEscrow/escrow/initiate', { propertyId, pin })).data;

export const getMyActivitiesApi = async () =>
  (await axiosInstance.get('/userEscrow/activities')).data;

export const requestAgentApi = async (activityId) =>
  (await axiosInstance.post(`/userEscrow/activities/${activityId}/request-agent`)).data;

export const payLegalFeeApi = async (activityId, pin) =>
  (await axiosInstance.post(`/userEscrow/activities/${activityId}/pay-legal-fee`, { pin })).data;
