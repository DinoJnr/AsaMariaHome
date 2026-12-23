import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { AsaMariaBuildHomeLanding } from './AsaMariaBuildHomeLanding';
import { AsaMariaBuildHomeForm } from './AsaMariaBuildHomeForm';
import { AsaMariaBuildHomeDashboard } from './AsaMariaBuildHomeDashboard';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
import {
  createBuildRequestApi,
  getMyBuildProjectsApi,
  selectProjectTierApi,
  submitQuoteDecisionApi,
  fundProjectEscrowApi,
} from '../../api/buildConsultingApi/buildConsulting.api';

const mapPartner = (p) =>
  p
    ? {
        firmName: p.companyName || p.partnerName || p.firmName,
        leadEngineer: p.contactPerson || p.leadRepresentative || 'Assigned Engineer',
        email: p.email || '',
        phone: p.phone || '',
        corenNumber: p.regNumber || p.licenseOrId || 'COREN-VERIFIED',
      }
    : null;

const normalizeProject = (p) => ({
  ...p,
  id: p.ticketId || p._id,
  mongoId: p._id,
  createdAt: p.createdAt ? new Date(p.createdAt).toISOString().split('T')[0] : '',
  assignedPartner: mapPartner(p.assignedPartner || p.quotingPartner),
  transactions: (p.transactions || []).map((tx) => ({
    id: tx.receiptRef || tx.txId,
    amount: Number(tx.amount) || 0,
    date: tx.paidAt
      ? new Date(tx.paidAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : '',
    status: tx.status || 'Verified Wallet Escrow',
  })),
  siteUpdates: (p.siteUpdates || []).map((u) => ({
    ...u,
    id: u.updateId || u._id,
  })),
});

export function AsaMariaBuildHomeContainer() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [currentView, setCurrentView] = useState('landing');
  const [projectsList, setProjectsList] = useState([]);
  const [pinRequest, setPinRequest] = useState(null);
  const [walletBalance, setWalletBalance] = useState(Number(user?.walletBalance) || 0);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadProjects = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await getMyBuildProjectsApi();
      const normalized = (res?.data || []).map(normalizeProject);
      setProjectsList(normalized);
      if (res?.walletBalance !== undefined) {
        setWalletBalance(Number(res.walletBalance) || 0);
      }
      if (normalized.length > 0) {
        setSelectedProjectId((prev) => prev || normalized[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch build projects:', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleStartProjectClick = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setCurrentView('form');
  };

  const handleFormSubmitted = async (submittedData) => {
    try {
      const res = await createBuildRequestApi(submittedData);
      const created = normalizeProject(res.data);
      setProjectsList((prev) => [created, ...prev]);
      if (res?.walletBalance !== undefined) {
        setWalletBalance(Number(res.walletBalance) || 0);
      }
      setSelectedProjectId(created.id);
      setCurrentView('dashboard');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit building request.');
    }
  };

  const findMongoId = (ticketOrMongoId) => {
    const found = projectsList.find(
      (p) => p.id === ticketOrMongoId || p.mongoId === ticketOrMongoId
    );
    return found?.mongoId || ticketOrMongoId;
  };

  const handleSelectTier = async (projectId, tierKey) => {
    const mongoId = findMongoId(projectId);
    try {
      const res = await selectProjectTierApi(mongoId, tierKey);
      const updated = normalizeProject(res.data);
      setProjectsList((prev) => prev.map((p) => (p.mongoId === mongoId ? updated : p)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleQuoteDecision = async (projectId, decision, chosenTierKey) => {
    const mongoId = findMongoId(projectId);
    try {
      const res = await submitQuoteDecisionApi(mongoId, decision, chosenTierKey);
      const updated = normalizeProject(res.data);
      setProjectsList((prev) => prev.map((p) => (p.mongoId === mongoId ? updated : p)));
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update quote decision.');
    }
  };

  const handleFundEscrow = (projectId, depositAmount) => {
    setPinRequest({
      title: 'Confirm project funding',
      description: 'Enter your PIN to move this money from your wallet into escrow.',
      details: [{ label: 'Amount', value: `₦${Number(depositAmount).toLocaleString()}` }],
      onConfirm: (pin) => fundEscrow(projectId, depositAmount, pin),
    });
  };

  const fundEscrow = async (projectId, depositAmount, pin) => {
    const mongoId = findMongoId(projectId);
    const res = await fundProjectEscrowApi(mongoId, depositAmount, pin);
    const updated = normalizeProject(res.data);
    setProjectsList((prev) => prev.map((p) => (p.mongoId === mongoId ? updated : p)));
    if (res?.walletBalance !== undefined) {
      setWalletBalance(Number(res.walletBalance) || 0);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-8 font-sans">
      {currentView === 'landing' && (
        <AsaMariaBuildHomeLanding
          onStartProject={handleStartProjectClick}
          hasBookings={projectsList.length > 0}
          onViewDashboard={() => setCurrentView('dashboard')}
        />
      )}

      {currentView === 'form' && (
        <AsaMariaBuildHomeForm
          onSubmitSuccess={handleFormSubmitted}
          onCancel={() => setCurrentView('landing')}
        />
      )}

      {currentView === 'dashboard' && (
        <AsaMariaBuildHomeDashboard
          projects={projectsList}
          loading={loading}
          walletBalance={walletBalance}
          selectedProjectId={selectedProjectId}
          onSelectProject={setSelectedProjectId}
          onBookNewProject={handleStartProjectClick}
          onBackToLanding={() => setCurrentView('landing')}
          onSelectTier={handleSelectTier}
          onQuoteDecision={handleQuoteDecision}
          onFundEscrow={handleFundEscrow}
        />
      )}
      <TransactionPinModal variant="dark" open={!!pinRequest} onClose={() => setPinRequest(null)} {...pinRequest} />
    </div>
  );
}