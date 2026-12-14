import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calculator,
  ShieldCheck,
  Layers,
  CheckCircle2,
  Send,
  Plus,
  Trash2,
  Briefcase,
  Info,
  AlertCircle,
  RefreshCw,
  Lock,
  Loader2,
} from 'lucide-react';
import {
  getPartnerWorkspaceProjectsApi,
  submitPartnerThreeTierQuoteApi,
} from '../../api/buildConsultingApi/buildConsulting.api';

const INITIAL_BOQ_CATEGORIES = [
  { id: 'foundations', name: '1. Concrete & Substructure Foundations', unit: 'm³' },
  { id: 'superstructure', name: '2. Superstructure & Reinforced Frame', unit: 'm²' },
  { id: 'glazing', name: '3. Architectural Glazing & Enclosure', unit: 'm²' },
  { id: 'finishes', name: '4. Architectural Interior & Exterior Finishes', unit: 'm²' },
  { id: 'mep', name: '5. MEP Works (Mechanical, Electrical, Plumbing)', unit: 'pts' },
];

const DEFAULT_BOQ_ITEMS = {
  foundations: [
    { id: 'f1', description: 'Excavation, Anti-Termite & Soil Stabilization', qty: 450, basicRate: 4500, finishedRate: 5200, luxuryRate: 6800 },
    { id: 'f2', description: 'C35/40 High-Grade Reinforced Raft Foundation Concrete', qty: 120, basicRate: 72000, finishedRate: 85000, luxuryRate: 98000 },
  ],
  superstructure: [
    { id: 's1', description: 'Reinforced Columns, Shear Walls & Post-Tensioned Slabs', qty: 320, basicRate: 42000, finishedRate: 52000, luxuryRate: 68000 },
    { id: 's2', description: 'Masonry Infill & High-Acoustic Blockwork', qty: 380, basicRate: 8500, finishedRate: 11000, luxuryRate: 14500 },
  ],
  glazing: [
    { id: 'g1', description: 'Curtain Wall System & High-Performance Thermal Glazing', qty: 95, basicRate: 35000, finishedRate: 58000, luxuryRate: 92000 },
    { id: 'g2', description: 'Waterproofing, Long-Span Roof Deck & Parapet Flashing', qty: 180, basicRate: 12000, finishedRate: 18500, luxuryRate: 28000 },
  ],
  finishes: [
    { id: 'fi1', description: 'Floor Tiling / Porcelain / Italian Marble', qty: 260, basicRate: 14000, finishedRate: 28000, luxuryRate: 65000 },
    { id: 'fi2', description: 'Wall Skimming, POP Ceilings & Decorative Panels', qty: 420, basicRate: 6500, finishedRate: 12000, luxuryRate: 24000 },
  ],
  mep: [
    { id: 'm1', description: 'HVAC Central Ducting & Climate Control', qty: 12, basicRate: 220000, finishedRate: 380000, luxuryRate: 650000 },
    { id: 'm2', description: 'Electrical Distribution, Smart Lighting & Solar Microgrid', qty: 1, basicRate: 3500000, finishedRate: 6500000, luxuryRate: 12500000 },
  ],
};

const ASA_MARIA_SUPERVISION_FEE_RATE = 0.125; // 12.5%

export default function AsaMariaTieredQuotations() {
  const [searchParams] = useSearchParams();
  const preselectedProjectId = searchParams.get('projectId');

  const [briefs, setBriefs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBriefId, setSelectedBriefId] = useState('');
  const [activeTierTab, setActiveTierTab] = useState('finished');
  const [boqData, setBoqData] = useState(DEFAULT_BOQ_ITEMS);

  const [newItemCategory, setNewItemCategory] = useState('foundations');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemQty, setNewItemQty] = useState('');
  const [newItemBasicRate, setNewItemBasicRate] = useState('');
  const [newItemFinishedRate, setNewItemFinishedRate] = useState('');
  const [newItemLuxuryRate, setNewItemLuxuryRate] = useState('');
  const [showAddItemModal, setShowAddItemModal] = useState(false);

  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submittedRef, setSubmittedRef] = useState('');
  const [submissionNotes, setSubmissionNotes] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await getPartnerWorkspaceProjectsApi();
        const all = res?.data?.projects || [];
        const assignedBriefs = all.filter((p) =>
          ['Partner Assigned & In Review', 'Partner Quote Submitted', 'Quotation Ready'].includes(p.status)
        );
        setBriefs(assignedBriefs);
        if (assignedBriefs.length > 0) {
          const match = assignedBriefs.find((b) => b._id === preselectedProjectId);
          setSelectedBriefId(match ? match._id : assignedBriefs[0]._id);
        }
      } catch (err) {
        console.error('Failed to load assigned briefs:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [preselectedProjectId]);

  const currentBrief = useMemo(
    () => briefs.find((b) => b._id === selectedBriefId) || briefs[0] || null,
    [briefs, selectedBriefId]
  );

  const tierTotals = useMemo(() => {
    const totals = {
      basic: { subtotal: 0, fee: 0, total: 0, categoryBreakdown: {} },
      finished: { subtotal: 0, fee: 0, total: 0, categoryBreakdown: {} },
      luxury: { subtotal: 0, fee: 0, total: 0, categoryBreakdown: {} },
    };

    INITIAL_BOQ_CATEGORIES.forEach((cat) => {
      totals.basic.categoryBreakdown[cat.id] = 0;
      totals.finished.categoryBreakdown[cat.id] = 0;
      totals.luxury.categoryBreakdown[cat.id] = 0;
    });

    Object.keys(boqData).forEach((catId) => {
      boqData[catId].forEach((item) => {
        const qty = Number(item.qty) || 0;
        const bCost = qty * (Number(item.basicRate) || 0);
        const fCost = qty * (Number(item.finishedRate) || 0);
        const lCost = qty * (Number(item.luxuryRate) || 0);

        totals.basic.subtotal += bCost;
        totals.basic.categoryBreakdown[catId] += bCost;

        totals.finished.subtotal += fCost;
        totals.finished.categoryBreakdown[catId] += fCost;

        totals.luxury.subtotal += lCost;
        totals.luxury.categoryBreakdown[catId] += lCost;
      });
    });

    ['basic', 'finished', 'luxury'].forEach((tier) => {
      totals[tier].fee = totals[tier].subtotal * ASA_MARIA_SUPERVISION_FEE_RATE;
      totals[tier].total = totals[tier].subtotal + totals[tier].fee;
    });

    return totals;
  }, [boqData]);

  const handleItemChange = (catId, itemId, field, value) => {
    const numValue = Math.max(0, parseFloat(value) || 0);
    setBoqData((prev) => ({
      ...prev,
      [catId]: prev[catId].map((item) =>
        item.id === itemId ? { ...item, [field]: numValue } : item
      ),
    }));
  };

  const handleAddItem = (e) => {
    e.preventDefault();
    if (!newItemDesc || !newItemQty) return;

    const newItem = {
      id: 'custom_' + Date.now(),
      description: newItemDesc,
      qty: parseFloat(newItemQty) || 1,
      basicRate: parseFloat(newItemBasicRate) || 0,
      finishedRate: parseFloat(newItemFinishedRate) || 0,
      luxuryRate: parseFloat(newItemLuxuryRate) || 0,
    };

    setBoqData((prev) => ({
      ...prev,
      [newItemCategory]: [...(prev[newItemCategory] || []), newItem],
    }));

    setNewItemDesc('');
    setNewItemQty('');
    setNewItemBasicRate('');
    setNewItemFinishedRate('');
    setNewItemLuxuryRate('');
    setShowAddItemModal(false);
  };

  const handleDeleteItem = (catId, itemId) => {
    setBoqData((prev) => ({
      ...prev,
      [catId]: prev[catId].filter((i) => i.id !== itemId),
    }));
  };

  const buildTierBreakdown = (rateField) => {
    const items = [];
    INITIAL_BOQ_CATEGORIES.forEach((cat) => {
      (boqData[cat.id] || []).forEach((item) => {
        const qty = Number(item.qty) || 0;
        const unitRate = Number(item[rateField]) || 0;
        items.push({
          item: item.description,
          category: cat.name,
          qty,
          unit: cat.unit,
          unitRate,
          cost: Math.round(qty * unitRate),
        });
      });
    });
    return items;
  };

  const handleExecuteEscrowSubmission = async () => {
    if (!currentBrief) return;
    setIsSubmitting(true);
    try {
      const tiersPayload = {
        base: {
          label: 'Tier 1: Base (Essential)',
          subtitle: 'Structural carcass, standard blockwork & essential finishes',
          directCost: Math.round(tierTotals.basic.subtotal),
          breakdown: buildTierBreakdown('basicRate'),
        },
        medium: {
          label: 'Tier 2: Standard Executive (Finished)',
          subtitle: 'Turnkey structural build with executive POP, porcelain & thermal glazing',
          directCost: Math.round(tierTotals.finished.subtotal),
          breakdown: buildTierBreakdown('finishedRate'),
        },
        exclusive: {
          label: 'Tier 3: Exclusive (Ultra Deluxe)',
          subtitle: 'Imported marble, smart automation, solar microgrid & bespoke facade',
          directCost: Math.round(tierTotals.luxury.subtotal),
          breakdown: buildTierBreakdown('luxuryRate'),
        },
      };

      const res = await submitPartnerThreeTierQuoteApi(currentBrief._id, {
        tiers: tiersPayload,
        serviceChargePercent: 12.5,
        consultantRemarks: submissionNotes,
      });

      setSubmittedRef(res.data?.quoteReferenceCode || 'ESC-NG-2026');
      setBriefs((prev) => prev.map((b) => (b._id === currentBrief._id ? res.data : b)));
      setSubmitSuccess(true);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit 3-tier quotation to Admin pipeline.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    })
      .format(val)
      .replace('NGN', '₦');

  if (loading) {
    return (
      <div className="p-16 text-center text-slate-400 flex items-center justify-center gap-2 text-xs font-mono">
        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
        <span>Loading consulting briefs into 3-Tier BOQ Engine...</span>
      </div>
    );
  }

  if (!currentBrief) {
    return (
      <div className="p-16 text-center bg-slate-900 border border-slate-800 rounded-3xl text-slate-300 space-y-2">
        <Calculator className="w-10 h-10 text-amber-400 mx-auto" />
        <h2 className="text-base font-bold text-white">No Consulting Briefs Assigned Yet</h2>
        <p className="text-xs text-slate-400">
          Once AsaMaria Admin routes a client construction request to your firm, it will appear here for 3-tier BOQ preparation.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 font-sans antialiased">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="flex items-center gap-3">
            <span className="p-2 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400">
              <Calculator className="w-6 h-6" />
            </span>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
                AsaMaria <span className="text-amber-400">Tiered Quotation Engine</span>
              </h1>
              <p className="text-sm text-slate-400">
                Build 3-Tier BOQ Estimates (Base, Finished, Luxury) & Submit Directly to Admin Dispatch Pipeline
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setBoqData(DEFAULT_BOQ_ITEMS)}
              className="px-3 py-2 text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-lg transition flex items-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-400" /> Reset Rates
            </button>
            <button
              onClick={() => setShowAddItemModal(true)}
              className="px-3.5 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg transition flex items-center gap-2"
            >
              <Plus className="w-4 h-4 text-amber-400" /> Add Line Item
            </button>
            <button
              onClick={() => setIsSubmitModalOpen(true)}
              className="px-4 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg shadow-lg shadow-amber-500/10 transition flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> Submit 3-Tier BOQ to Admin
            </button>
          </div>
        </div>

        {/* BRIEF SELECTOR & TIER SUMMARY CARDS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
            <label className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2 block flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-amber-400" /> Assigned Consulting Brief
            </label>
            <select
              value={selectedBriefId}
              onChange={(e) => setSelectedBriefId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500 transition font-medium"
            >
              {briefs.map((brief) => (
                <option key={brief._id} value={brief._id}>
                  {brief.ticketId} - {brief.clientName}
                </option>
              ))}
            </select>

            <div className="mt-4 pt-4 border-t border-slate-800 space-y-2.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400">Project:</span>
                <span className="font-medium text-slate-200 text-right">{currentBrief.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Location:</span>
                <span className="font-medium text-slate-200 text-right">
                  {currentBrief.siteAddress || currentBrief.targetLocation}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Client Target Budget:</span>
                <span className="font-mono text-emerald-400 font-semibold">
                  {formatCurrency(currentBrief.userBudget)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Pipeline Status:</span>
                <span className="font-mono text-amber-400 font-semibold">{currentBrief.status}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* BASIC */}
            <div
              onClick={() => setActiveTierTab('basic')}
              className={`cursor-pointer border rounded-2xl p-4 transition flex flex-col justify-between ${
                activeTierTab === 'basic'
                  ? 'bg-slate-900 border-slate-500 ring-2 ring-slate-500/40'
                  : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  Tier 1: Base (Essential)
                </span>
                <div className="text-xl font-bold font-mono text-slate-100 mt-3">
                  {formatCurrency(tierTotals.basic.total)}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] space-y-1 text-slate-400">
                <div className="flex justify-between">
                  <span>Direct BOQ:</span>
                  <span className="font-mono">{formatCurrency(tierTotals.basic.subtotal)}</span>
                </div>
                <div className="flex justify-between text-amber-400">
                  <span>+12.5% Fee:</span>
                  <span className="font-mono">{formatCurrency(tierTotals.basic.fee)}</span>
                </div>
              </div>
            </div>

            {/* FINISHED */}
            <div
              onClick={() => setActiveTierTab('finished')}
              className={`cursor-pointer border rounded-2xl p-4 transition flex flex-col justify-between relative overflow-hidden ${
                activeTierTab === 'finished'
                  ? 'bg-slate-900 border-amber-500 ring-2 ring-amber-500/30'
                  : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="absolute -top-3 -right-8 bg-amber-500 text-slate-950 font-bold text-[9px] uppercase tracking-wider py-1 px-8 rotate-45">
                Standard
              </div>
              <div>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  Tier 2: Standard Executive
                </span>
                <div className="text-xl font-bold font-mono text-amber-400 mt-3">
                  {formatCurrency(tierTotals.finished.total)}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] space-y-1 text-slate-400">
                <div className="flex justify-between">
                  <span>Direct BOQ:</span>
                  <span className="font-mono">{formatCurrency(tierTotals.finished.subtotal)}</span>
                </div>
                <div className="flex justify-between text-amber-400">
                  <span>+12.5% Fee:</span>
                  <span className="font-mono">{formatCurrency(tierTotals.finished.fee)}</span>
                </div>
              </div>
            </div>

            {/* LUXURY */}
            <div
              onClick={() => setActiveTierTab('luxury')}
              className={`cursor-pointer border rounded-2xl p-4 transition flex flex-col justify-between ${
                activeTierTab === 'luxury'
                  ? 'bg-slate-900 border-emerald-500 ring-2 ring-emerald-500/30'
                  : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  Tier 3: Exclusive Luxury
                </span>
                <div className="text-xl font-bold font-mono text-emerald-400 mt-3">
                  {formatCurrency(tierTotals.luxury.total)}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] space-y-1 text-slate-400">
                <div className="flex justify-between">
                  <span>Direct BOQ:</span>
                  <span className="font-mono">{formatCurrency(tierTotals.luxury.subtotal)}</span>
                </div>
                <div className="flex justify-between text-amber-400">
                  <span>+12.5% Fee:</span>
                  <span className="font-mono">{formatCurrency(tierTotals.luxury.fee)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOQ TABLE */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between border-b border-slate-800 px-6 py-4 bg-slate-900/80">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-200 mr-2 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-amber-400" /> Active Tier View:
              </span>
              {[
                { key: 'basic', label: 'Tier 1: Base' },
                { key: 'finished', label: 'Tier 2: Standard Executive' },
                { key: 'luxury', label: 'Tier 3: Exclusive' },
              ].map((t) => (
                <button
                  key={t.key}
                  onClick={() => setActiveTierTab(t.key)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    activeTierTab === t.key
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-400 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400" /> Auto-includes 12.5% AsaMaria Supervision Fee
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-mono uppercase">
                  <th className="py-3.5 px-4 font-semibold w-1/3">Item & Technical Description</th>
                  <th className="py-3.5 px-3 font-semibold text-center w-24">Quantity</th>
                  <th className="py-3.5 px-3 font-semibold text-right w-32">Base Rate (₦)</th>
                  <th className="py-3.5 px-3 font-semibold text-right w-32">Executive Rate (₦)</th>
                  <th className="py-3.5 px-3 font-semibold text-right w-32">Exclusive Rate (₦)</th>
                  <th className="py-3.5 px-4 font-semibold text-right w-40">Active Tier Amount</th>
                  <th className="py-3.5 px-3 text-center w-12">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {INITIAL_BOQ_CATEGORIES.map((category) => {
                  const catItems = boqData[category.id] || [];
                  const categoryActiveSubtotal =
                    tierTotals[activeTierTab].categoryBreakdown[category.id] || 0;

                  return (
                    <React.Fragment key={category.id}>
                      <tr className="bg-slate-900/90 font-bold text-amber-400 border-t border-b border-slate-800">
                        <td colSpan={5} className="py-2.5 px-4 text-xs font-semibold">
                          {category.name}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-200">
                          {formatCurrency(categoryActiveSubtotal)}
                        </td>
                        <td />
                      </tr>

                      {catItems.map((item) => {
                        const activeRate = item[`${activeTierTab}Rate`] || 0;
                        const lineTotal = (item.qty || 0) * activeRate;

                        return (
                          <tr key={item.id} className="hover:bg-slate-800/30 transition">
                            <td className="py-3 px-4 text-slate-200">
                              <input
                                type="text"
                                value={item.description}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setBoqData((prev) => ({
                                    ...prev,
                                    [category.id]: prev[category.id].map((i) =>
                                      i.id === item.id ? { ...i, description: val } : i
                                    ),
                                  }));
                                }}
                                className="w-full bg-transparent border border-transparent hover:border-slate-700 focus:border-amber-500 rounded px-2 py-1 text-xs text-slate-200 focus:bg-slate-950 outline-none"
                              />
                            </td>
                            <td className="py-3 px-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <input
                                  type="number"
                                  value={item.qty}
                                  onChange={(e) =>
                                    handleItemChange(category.id, item.id, 'qty', e.target.value)
                                  }
                                  className="w-20 text-center bg-slate-950 border border-slate-800 focus:border-amber-500 rounded px-2 py-1 text-xs font-mono text-slate-100 outline-none"
                                />
                                <span className="text-[10px] text-slate-500 font-mono">
                                  {category.unit}
                                </span>
                              </div>
                            </td>
                            {['basicRate', 'finishedRate', 'luxuryRate'].map((rateKey) => (
                              <td key={rateKey} className="py-3 px-3 text-right">
                                <input
                                  type="number"
                                  value={item[rateKey]}
                                  onChange={(e) =>
                                    handleItemChange(category.id, item.id, rateKey, e.target.value)
                                  }
                                  className="w-28 text-right bg-slate-950 border border-slate-800 focus:border-amber-500 rounded px-2 py-1 text-xs font-mono text-slate-200 outline-none"
                                />
                              </td>
                            ))}
                            <td className="py-3 px-4 text-right font-mono font-medium text-slate-100">
                              {formatCurrency(lineTotal)}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <button
                                onClick={() => handleDeleteItem(category.id, item.id)}
                                className="text-slate-600 hover:text-red-400 transition p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-950 p-6 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="space-y-2 text-xs text-slate-400">
              <div className="flex items-center gap-2 text-slate-200 font-semibold">
                <Info className="w-4 h-4 text-amber-400" /> Automated Admin & Client Delivery
              </div>
              <p>
                Submitting sends all 3 tiers (Base, Standard Executive, Exclusive) with full itemized BOQ breakdowns straight to the AsaMaria Admin Quotation Pipeline for immediate client dispatch.
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2 font-mono text-sm">
              <div className="flex justify-between text-slate-400 text-xs">
                <span>Direct Construction Cost ({activeTierTab.toUpperCase()}):</span>
                <span>{formatCurrency(tierTotals[activeTierTab].subtotal)}</span>
              </div>
              <div className="flex justify-between text-amber-400 text-xs">
                <span>+ AsaMaria Supervision & Escrow Fee (12.5%):</span>
                <span>{formatCurrency(tierTotals[activeTierTab].fee)}</span>
              </div>
              <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-base text-white">
                <span>Total Package Quote:</span>
                <span className="text-amber-400">
                  {formatCurrency(tierTotals[activeTierTab].total)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ADD LINE ITEM MODAL */}
      {showAddItemModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-400" /> Add Custom BOQ Line Item
              </h3>
              <button onClick={() => setShowAddItemModal(false)} className="text-slate-400 hover:text-white text-xs">
                ✕
              </button>
            </div>

            <form onSubmit={handleAddItem} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 mb-1 block">Category Section</label>
                <select
                  value={newItemCategory}
                  onChange={(e) => setNewItemCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-200"
                >
                  {INITIAL_BOQ_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-slate-400 mb-1 block">Item Technical Description</label>
                <input
                  type="text"
                  required
                  value={newItemDesc}
                  onChange={(e) => setNewItemDesc(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 mb-1 block">Quantity</label>
                  <input
                    type="number"
                    required
                    value={newItemQty}
                    onChange={(e) => setNewItemQty(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 mb-1 block">Base Tier Rate (₦)</label>
                  <input
                    type="number"
                    required
                    value={newItemBasicRate}
                    onChange={(e) => setNewItemBasicRate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-200 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 mb-1 block">Executive Tier Rate (₦)</label>
                  <input
                    type="number"
                    required
                    value={newItemFinishedRate}
                    onChange={(e) => setNewItemFinishedRate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 mb-1 block">Exclusive Tier Rate (₦)</label>
                  <input
                    type="number"
                    required
                    value={newItemLuxuryRate}
                    onChange={(e) => setNewItemLuxuryRate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-200 font-mono"
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddItemModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold"
                >
                  Add Line Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUBMIT TO ADMIN QUOTATION PIPELINE MODAL */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl p-6 space-y-5 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
                <h3 className="font-bold text-lg text-white">Submit 3-Tier BOQ to Admin Pipeline</h3>
              </div>
              {!isSubmitting && (
                <button
                  onClick={() => {
                    setIsSubmitModalOpen(false);
                    setSubmitSuccess(false);
                  }}
                  className="text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              )}
            </div>

            {!submitSuccess ? (
              <div className="space-y-4 text-xs">
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex justify-between text-slate-300">
                    <span>Brief ID:</span>
                    <span className="font-mono text-amber-400 font-bold">{currentBrief.ticketId}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Tier 1 (Base):</span>
                    <span className="font-mono text-white">{formatCurrency(tierTotals.basic.total)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Tier 2 (Standard Executive):</span>
                    <span className="font-mono text-amber-400 font-bold">
                      {formatCurrency(tierTotals.finished.total)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Tier 3 (Exclusive Luxury):</span>
                    <span className="font-mono text-emerald-400 font-bold">
                      {formatCurrency(tierTotals.luxury.total)}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 mb-1 block">
                    Consultant Engineering Remarks / Assumptions
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter engineering assumptions, soil foundation notes, or material grade specifications..."
                    value={submissionNotes}
                    onChange={(e) => setSubmissionNotes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 text-xs focus:border-amber-500 outline-none"
                  />
                </div>

                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-amber-300 flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
                  <p className="leading-relaxed">
                    Once submitted, this 3-tier BOQ document automatically appears in the AsaMaria Admin Quotation Pipeline so Admin can review, download, and dispatch it to <strong>{currentBrief.clientName}</strong>.
                  </p>
                </div>

                <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                  <button
                    disabled={isSubmitting}
                    onClick={() => setIsSubmitModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={isSubmitting}
                    onClick={handleExecuteEscrowSubmission}
                    className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" /> Submitting BOQ...
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" /> Submit 3-Tier Quotation
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 bg-emerald-500/20 border border-emerald-500/40 rounded-full flex items-center justify-center mx-auto text-emerald-400">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-lg font-bold text-white">3-Tier BOQ Delivered to Admin Pipeline!</h4>
                  <p className="text-xs text-slate-400">
                    Reference Key: <span className="font-mono text-amber-400">{submittedRef}</span>
                  </p>
                </div>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  AsaMaria Admin can now view and download the generated 3-tier quotation document and dispatch it to {currentBrief.clientName}.
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => {
                      setIsSubmitModalOpen(false);
                      setSubmitSuccess(false);
                    }}
                    className="px-6 py-2.5 rounded-xl bg-slate-800 text-white font-semibold hover:bg-slate-700 text-xs"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}