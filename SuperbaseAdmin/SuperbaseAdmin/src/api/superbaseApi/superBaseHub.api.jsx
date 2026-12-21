import axiosInstance from '../axiosInstance';

// 1. Read-Only Superbase Build Projects
export const getSuperbaseBuildProjectsApi = () =>
  axiosInstance.get('/superbase/build-projects');

// 2. Live Superbase Ecosystem (Listed Properties + Agents)
export const getSuperbaseEcosystemApi = () =>
  axiosInstance.get('/superbase/ecosystem');

// 3. Superbase Staff Partners
export const getAllSuperbasePartnersApi = () =>
  axiosInstance.get('/superbase/partners');

export const toggleSuperbasePartnerVerificationApi = (category, id, isVerified) =>
  axiosInstance.patch(`/superbase/partners/${encodeURIComponent(category)}/${id}/verify`, {
    isVerified,
  });

export const toggleSuperbasePartnerStatusApi = (category, id, status) =>
  axiosInstance.patch(`/superbase/partners/${encodeURIComponent(category)}/${id}/status`, {
    status,
  });

export const updateSuperbasePartnerProfileApi = (category, id, payload) =>
  axiosInstance.patch(`/superbase/partners/${encodeURIComponent(category)}/${id}/profile`, payload);

// 4. Live Unified Financial & Platform Transactions
export const getSuperbaseLiveTransactionsApi = () =>
  axiosInstance.get('/superbase/transactions');