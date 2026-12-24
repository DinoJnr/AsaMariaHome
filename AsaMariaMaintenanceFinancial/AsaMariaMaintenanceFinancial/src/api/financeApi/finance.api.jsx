import axiosInstance from '../axiosInstance';

// 1. Master Financial Dashboard
export const fetchFinancialDashboardApi = async () => {
  const { data } = await axiosInstance.get('/finance/dashboard');
  return data;
};

// 2. Individual Fee Streams
export const fetchAgentFeeLedgerApi = async () => {
  const { data } = await axiosInstance.get('/finance/agent-fee');
  return data;
};

export const fetchLegalFeeLedgerApi = async () => {
  const { data } = await axiosInstance.get('/finance/legal-fee');
  return data;
};

export const fetchFieldWorkforceLedgerApi = async () => {
  const { data } = await axiosInstance.get('/finance/fieldwork-force');
  return data;
};

export const fetchConstructionFeeLedgerApi = async () => {
  const { data } = await axiosInstance.get('/finance/construction-fee');
  return data;
};

export const fetchCautionRefundLedgerApi = async () => {
  const { data } = await axiosInstance.get('/finance/caution-refund');
  return data;
};

// 3. Unified Payout Requests & Stage Updates (INITIATED -> IN_PROGRESS -> PAID)
export const createFinancePayoutApi = async (payload, transactionPin) => {
  const { data } = await axiosInstance.post('/finance/payouts', {
    ...payload,
    transactionPin,
  });
  return data;
};

export const updateFinancePayoutStageApi = async (requestId, stage, transactionPin) => {
  const { data } = await axiosInstance.patch(`/finance/payouts/${requestId}/stage`, {
    stage,
    transactionPin,
  });
  return data;
};

// 4. Active Site Construction Payouts (87.5% Site / 12.5% Platform Split)
export const fetchActiveConstructionProjectsApi = async () => {
  const { data } = await axiosInstance.get('/finance/active-construction');
  return data;
};

export const recordConstructionDepositApi = async (projectId, amount, transactionPin) => {
  const { data } = await axiosInstance.post(`/finance/active-construction/${projectId}/deposit`, {
    amount,
    transactionPin,
  });
  return data;
};

export const executeConstructionWireApi = async (projectId, amount, transactionPin) => {
  const { data } = await axiosInstance.post(`/finance/active-construction/${projectId}/wire`, {
    amount,
    transactionPin,
  });
  return data;
};

// 5. Property Rentals & Caution Deductions (+2.5% / -2.5%)
export const fetchPropertyCautionLedgersApi = async () => {
  const { data } = await axiosInstance.get('/finance/property-rentals');
  return data;
};

export const executePropertyCautionDeductionApi = async (payload, transactionPin) => {
  const { data } = await axiosInstance.post('/finance/property-rentals/deduct', {
    ...payload,
    transactionPin,
  });
  return data;
};

// 6. Outward Payout Transaction History & Exports
export const fetchOutwardTransactionsApi = async (params = {}) => {
  const { data } = await axiosInstance.get('/finance/transactions', { params });
  return data;
};