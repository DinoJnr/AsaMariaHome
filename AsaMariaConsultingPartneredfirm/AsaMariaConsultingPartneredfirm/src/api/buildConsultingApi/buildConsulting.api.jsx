import axiosInstance from '../axiosInstance';

/* ---------------------- CLIENT BUILDHOME ENDPOINTS ---------------------- */
export const createBuildRequestApi = async (payload) => {
  const response = await axiosInstance.post('/build-consulting/requests', payload);
  return response.data;
};

export const getMyBuildProjectsApi = async () => {
  const response = await axiosInstance.get('/build-consulting/my-projects');
  return response.data;
};

export const selectProjectTierApi = async (projectId, tierKey) => {
  const response = await axiosInstance.patch(`/build-consulting/projects/${projectId}/select-tier`, {
    tierKey,
  });
  return response.data;
};

export const submitQuoteDecisionApi = async (projectId, decision, tierKey) => {
  const response = await axiosInstance.patch(`/build-consulting/projects/${projectId}/decision`, {
    decision,
    tierKey,
  });
  return response.data;
};

export const fundProjectEscrowApi = async (projectId, amount) => {
  const response = await axiosInstance.post(`/build-consulting/projects/${projectId}/fund-escrow`, {
    amount: Number(amount),
  });
  return response.data;
};

/* ----------------------- ADMIN BUILDHOME ENDPOINTS ---------------------- */
export const getAllAdminBuildProjectsApi = async () => {
  const response = await axiosInstance.get('/build-consulting/admin/all');
  return response.data;
};

export const routeRequestToPartnerApi = async (projectId, partnerId) => {
  const response = await axiosInstance.patch(`/build-consulting/admin/${projectId}/route-review`, {
    partnerId,
  });
  return response.data;
};

export const publishThreeTierQuoteApi = async (projectId, payload) => {
  const response = await axiosInstance.patch(`/build-consulting/admin/${projectId}/publish-quote`, payload);
  return response.data;
};

export const dispatchConstructingPartnerApi = async (projectId, payload) => {
  const response = await axiosInstance.patch(
    `/build-consulting/admin/${projectId}/dispatch-partner`,
    payload
  );
  return response.data;
};

/* ----------------- CONSULTING PARTNER PORTAL ENDPOINTS ------------------ */
export const getPartnerWorkspaceProjectsApi = async () => {
  const response = await axiosInstance.get('/build-consulting/partner/my-workspace');
  return response.data;
};

export const submitPartnerThreeTierQuoteApi = async (projectId, payload) => {
  const response = await axiosInstance.post(
    `/build-consulting/partner/projects/${projectId}/submit-quote`,
    payload
  );
  return response.data;
};

export const respondToAwardedProjectApi = async (projectId, decision) => {
  const response = await axiosInstance.patch(
    `/build-consulting/partner/projects/${projectId}/award-decision`,
    { decision }
  );
  return response.data;
};

export const postPartnerSiteUpdateApi = async (projectId, payload) => {
  const response = await axiosInstance.post(
    `/build-consulting/partner/projects/${projectId}/site-update`,
    payload
  );
  return response.data;
};

export const requestPartnerTrancheSettlementApi = async (projectId) => {
  const response = await axiosInstance.post(
    `/build-consulting/partner/projects/${projectId}/settle-tranche`
  );
  return response.data;
};

export const getConstructionBankSettingsApi = async () => {
  const response = await axiosInstance.get('/construction-partner/bank-settings');
  return response.data;
};

export const updateConstructionBankSettingsApi = async (payload) => {
  const response = await axiosInstance.put('/construction-partner/bank-settings', payload);
  return response.data;
};