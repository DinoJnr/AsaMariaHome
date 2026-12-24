// assignLegalApi.js
import api from '../axiosInstance';

/* ------------------------------------------------------------------ *
 * FEE RULES (single source of truth for every page)
 * ------------------------------------------------------------------ */
export const DEFAULT_LEGAL_PERCENT = 9;   
export const MIN_LEGAL_PERCENT = 5;       
export const PLATFORM_PERCENT = 1.5;      

export const computeFeeSplit = (propertyValue, totalPercent) => {
  const total = Number(totalPercent);
  const value = Number(propertyValue) || 0;
  const platformPercent = Math.min(PLATFORM_PERCENT, total);
  const firmPercent = +(total - platformPercent).toFixed(2);
  return {
    propertyValue: value,
    totalPercent: total,
    firmPercent,
    platformPercent,
    totalAmount: Math.round((value * total) / 100),
    firmAmount: Math.round((value * firmPercent) / 100),
    platformAmount: Math.round((value * platformPercent) / 100),
  };
};

/* ------------------------------------------------------------------ *
 * ADMIN / ASSIGN SIDE
 * ------------------------------------------------------------------ */
export const getLegalRequestsApi = (params = {}) =>
  api.get('/legal-assign/requests', { params });

export const getLegalCounselsApi = () => api.get('/legal-assign/counsels');

export const assignLegalCounselApi = ({ activityId, counselId, totalPercent, note }) =>
  api.post('/legal-assign/assign', { activityId, counselId, totalPercent, note });

export const recordAgreedRateApi = (orderId, agreedRate) =>
  api.post('/legal-assign/negotiation', { orderId, status: 'agreed', agreedRate });

/* ------------------------------------------------------------------ *
 * LEGAL COUNSEL SIDE (All pointing to /legal/directives)
 * ------------------------------------------------------------------ */
// Inbox: PENDING_ACCEPTANCE
export const getDirectiveInboxApi = (kind) =>
  api.get('/legal/directives', { params: { status: 'PENDING_ACCEPTANCE', kind } });

// Work queue for Studio Mailer / Title Search: IN_PROGRESS and COMPLETED
export const getDirectiveWorkApi = (params = {}) =>
  api.get('/legal/directives', { params: { status: 'IN_PROGRESS,COMPLETED', ...params } });

export const acceptDirectiveApi = (id) => 
  api.patch(`/legal/directives/${id}/accept`);

export const rejectDirectiveApi = (id, reason = '') =>
  api.patch(`/legal/directives/${id}/reject`, { reason });

export const adjustDirectiveFeeApi = (id, totalPercent) =>
  api.patch(`/legal/directives/${id}/fee`, { totalPercent });

export const uploadDirectiveDocumentApi = (id, file) => {
  const form = new FormData();
  form.append('file', file);
  return api.post(`/legal/directives/${id}/documents`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const saveTitleFindingsApi = (id, { outcomeStatus, findings, searchNotes }) =>
  api.patch(`/legal/directives/${id}/findings`, { outcomeStatus, findings, searchNotes });

export const completeDirectiveApi = (id, { recipientEmail, recipientName, subject, messageBody }) =>
  api.post(`/legal/directives/${id}/complete`, { recipientEmail, recipientName, subject, messageBody });

// Escrow Payout Portal APIs
export const getLegalPayoutOverviewApi = () => 
  api.get('/escrow/legal/payout-overview');

export const requestLegalWithdrawalApi = ({ amount, bankName, accountNumber, accountName, pin }) =>
  api.post('/escrow/legal/withdraw', { amount, bankName, accountNumber, accountName, pin });

export const getLegalDashboardOverviewApi = () => 
  api.get('/legal/dashboard/overview');
export const deleteDirectiveDocumentApi = (id, docIndex) =>
  api.delete(`/legal/directives/${id}/documents/${docIndex}`);