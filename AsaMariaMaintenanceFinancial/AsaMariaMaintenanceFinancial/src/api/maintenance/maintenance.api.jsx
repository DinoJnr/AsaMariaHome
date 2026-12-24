import axiosInstance from '../axiosInstance';

// ================= TENANT PORTAL =================
export const getTenantMaintenanceOverviewApi = async () => {
  const { data } = await axiosInstance.get('/maintenance/tenant/overview');
  return data;
};

export const createTenantMaintenanceRequestApi = async ({
  activityId,
  issueCategory,
  urgency,
  description,
  photoFiles = [],
}) => {
  const formData = new FormData();
  formData.append('activityId', activityId);
  formData.append('issueCategory', issueCategory);
  formData.append('urgency', urgency || 'NORMAL');
  formData.append('description', description);
  photoFiles.forEach((file) => formData.append('photos', file));

  const { data } = await axiosInstance.post('/maintenance/tenant/requests', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

// ================= PROPERTY CARE ADMIN DESK =================
export const getAdminPropertyCareOverviewApi = async () => {
  const { data } = await axiosInstance.get('/maintenance/admin/overview');
  return data;
};

export const adminReviewTicketApi = async (ticketId, decision) => {
  const { data } = await axiosInstance.patch(`/maintenance/admin/tickets/${ticketId}/decision`, {
    decision,
  });
  return data;
};

export const adminDispatchSpecialistApi = async (ticketId, payload) => {
  const { data } = await axiosInstance.post(
    `/maintenance/admin/tickets/${ticketId}/dispatch`,
    payload
  );
  return data;
};

export const adminApproveMaterialFeeApi = async (ticketId, transactionPin) => {
  const { data } = await axiosInstance.patch(
    `/maintenance/admin/tickets/${ticketId}/approve-materials`,
    transactionPin ? { transactionPin } : {}
  );
  return data;
};

export const adminCompleteSignOffApi = async (ticketId, transactionPin) => {
  const { data } = await axiosInstance.patch(
    `/maintenance/admin/tickets/${ticketId}/complete-signoff`,
    transactionPin ? { transactionPin } : {}
  );
  return data;
};

export const replyContactInquiryApi = async (inquiryId, replyMessage) => {
  const { data } = await axiosInstance.post(`/maintenance/admin/inquiries/${inquiryId}/reply`, {
    replyMessage,
  });
  return data;
};

// ================= FIELD SERVICE WORKER PORTAL =================
export const getWorkerPortalOverviewApi = async () => {
  const { data } = await axiosInstance.get('/maintenance/worker/overview');
  return data;
};

export const workerJobDecisionApi = async (ticketId, decision) => {
  const { data } = await axiosInstance.patch(`/maintenance/worker/jobs/${ticketId}/decision`, {
    decision,
  });
  return data;
};

export const workerUploadInspectionPhotosApi = async (ticketId, files = []) => {
  const formData = new FormData();
  files.forEach((f) => formData.append('photos', f));
  const { data } = await axiosInstance.post(
    `/maintenance/worker/jobs/${ticketId}/inspection-photos`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return data;
};

export const workerSubmitQuotationApi = async (ticketId, payload) => {
  const { data } = await axiosInstance.post(
    `/maintenance/worker/jobs/${ticketId}/quotation`,
    payload
  );
  return data;
};

export const workerUploadPurchaseReceiptsApi = async (
  ticketId,
  { receiptFiles = [], itemFiles = [], purchaseNotes = '' }
) => {
  const formData = new FormData();
  receiptFiles.forEach((f) => formData.append('receiptPhotos', f));
  itemFiles.forEach((f) => formData.append('purchasedItemsPhotos', f));
  formData.append('purchaseNotes', purchaseNotes);

  const { data } = await axiosInstance.post(
    `/maintenance/worker/jobs/${ticketId}/receipts`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return data;
};

export const workerSubmitCompletionProofApi = async (
  ticketId,
  { beforeFile, afterFile, executionNotes = '' }
) => {
  const formData = new FormData();
  if (beforeFile) formData.append('beforePhoto', beforeFile);
  if (afterFile) formData.append('afterPhoto', afterFile);
  formData.append('executionNotes', executionNotes);

  const { data } = await axiosInstance.post(
    `/maintenance/worker/jobs/${ticketId}/completion-proof`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return data;
};

export const workerRequestWithdrawalApi = async (payload) => {
  const { data } = await axiosInstance.post('/maintenance/worker/wallet/withdraw', payload);
  return data;
};

export const workerUpdateProfileApi = async ({ profilePayload, governmentIdFile }) => {
  const formData = new FormData();
  Object.entries(profilePayload).forEach(([k, v]) => {
    formData.append(k, typeof v === 'object' ? JSON.stringify(v) : v);
  });
  if (governmentIdFile) formData.append('governmentId', governmentIdFile);

  const { data } = await axiosInstance.patch('/maintenance/worker/profile', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const workerUpdateDutyStatusApi = async (dutyStatus) => {
  const { data } = await axiosInstance.patch('/maintenance/worker/duty-status', { dutyStatus });
  return data;
};