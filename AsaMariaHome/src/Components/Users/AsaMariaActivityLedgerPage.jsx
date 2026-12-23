import React, { useState, useEffect } from 'react';
import {
  Search,
  MapPin,
  Key,
  QrCode,
  X,
  PhoneCall,
  Mail,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Scale,
  Loader2,
  AlertCircle,
  Wallet,
  Building2,
  UserPlus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
import { getMyActivitiesApi, requestAgentApi, payLegalFeeApi } from '../../api/users/escrow.api';

const CATEGORY_LABEL = {
  residential: 'Residential',
  shortlet: 'Short-Let',
  commercial: 'Commercial',
  land: 'Land & Plots',
};
const FILTERS = ['ALL', 'Residential', 'Short-Let', 'Commercial', 'Land & Plots'];

const naira = (n) => `₦${Number(n || 0).toLocaleString()}`;
const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

export function AsaMariaActivityLedgerPage() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [teamModalId, setTeamModalId] = useState(null);
  const [payTargetId, setPayTargetId] = useState(null);
  const [selectedPassModal, setSelectedPassModal] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getMyActivitiesApi();
        if (active) setActivities(res.data || []);
      } catch (err) {
        if (active) setError(err?.response?.data?.message || 'Could not load your activities. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const replaceActivity = (updated) =>
    setActivities((prev) => prev.map((a) => (a._id === updated._id ? updated : a)));

  const handleRequestAgent = async (item) => {
    try {
      setBusyId(item._id);
      setActionError('');
      const res = await requestAgentApi(item._id);
      replaceActivity(res.data.activity);
    } catch (err) {
      setActionError(err?.response?.data?.message || 'Could not send your request.');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = activities.filter((act) => {
    const label = CATEGORY_LABEL[act.category] || act.category;
    const q = searchQuery.toLowerCase();
    const matchesCat = activeCategoryFilter === 'ALL' || label === activeCategoryFilter;
    const matchesSearch =
      act.title.toLowerCase().includes(q) ||
      (act.location || '').toLowerCase().includes(q) ||
      act.activityId.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const teamActivity = activities.find((a) => a._id === teamModalId);
  const payActivity = activities.find((a) => a._id === payTargetId);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 font-sans px-4">
      {/* HEADER */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-brand-300 text-xs font-semibold mb-2">
            <Sparkles className="w-3 h-3 text-brand-400" /> My Purchases & Bookings
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Activity Ledger</h1>
          <p className="text-slate-400 text-xs mt-1">
            Track every rental and purchase, your assigned lawyer, and legal fees.
          </p>
        </div>
        <Link
          to="/wallet"
          className="px-4 py-2 bg-white/10 hover:bg-white/20 text-xs font-bold rounded-xl border border-white/15 flex items-center gap-1.5 transition-all self-start md:self-auto"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Escrow Balance
        </Link>
      </div>

      {/* FILTERS & SEARCH */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {FILTERS.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeCategoryFilter === cat
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search activities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-brand-500"
          />
        </div>
      </div>

      {actionError && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {actionError}
        </p>
      )}

      {/* STATES */}
      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm font-semibold text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-brand-600" /> Loading your activities...
        </div>
      )}

      {!loading && error && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <p className="text-sm font-bold text-slate-800">{error}</p>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No activity yet</h3>
          <p className="text-xs text-slate-500">Properties you rent or buy will show up here.</p>
          <Link
            to="/alllisting"
            className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition-all"
          >
            Browse Listings
          </Link>
        </div>
      )}

      {/* LIST */}
      <div className="space-y-4">
        {filtered.map((item) => {
          const isPurchase = item.kind === 'Purchase';
          return (
            <div
              key={item._id}
              className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:border-slate-300 transition-all space-y-4"
            >
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                {/* Image + details */}
                <div className="flex items-center gap-3.5 min-w-0 md:min-w-[280px]">
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-slate-200 to-slate-300 border border-slate-100">
                    {item.image && (
                      <img src={item.image} alt={item.title} className="absolute inset-0 w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold font-mono text-slate-400">{item.activityId}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-brand-50 text-brand-700">
                        {CATEGORY_LABEL[item.category] || item.category}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {item.kind}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-slate-900 text-sm leading-tight">{item.title}</h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                      <MapPin className="w-3 h-3 text-brand-600 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </p>
                  </div>
                </div>

                {/* Amounts */}
                <div className="grid grid-cols-2 gap-4 text-xs w-full md:w-auto bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div>
                    <p className="text-[10px] font-mono text-slate-400 uppercase">Date</p>
                    <p className="font-bold text-slate-800 text-[11px]">{formatDate(item.createdAt)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-mono text-slate-400 uppercase">Total Paid</p>
                    <p className="font-mono font-black text-slate-900 text-[12px]">{naira(item.totalPaid)}</p>
                    {item.cautionFee > 0 && (
                      <p className="text-[10px] text-amber-600 font-medium">incl. {naira(item.cautionFee)} caution</p>
                    )}
                  </div>
                </div>

                {/* Status + key pass */}
                <div className="flex md:flex-col items-center md:items-end justify-between w-full md:w-auto gap-2">
                  <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[11px] font-bold rounded-lg border border-emerald-200/60 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    {item.status}
                  </span>
                  {item.accessPass && (
                    <button
                      onClick={() => setSelectedPassModal(item)}
                      className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm transition-all"
                    >
                      <QrCode className="w-3.5 h-3.5" /> Key Pass
                    </button>
                  )}
                </div>
              </div>

              {/* NEXT STEPS: lawyer + legal fee */}
              <div className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                {/* Lawyer */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                  <p className="text-[10px] font-mono font-bold uppercase text-slate-400 flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5" /> Your Lawyer
                  </p>
                  {item.assignmentStatus === 'Not Requested' && (
                    <>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        Request a lawyer to handle your purchase paperwork.
                      </p>
                      <button
                        onClick={() => handleRequestAgent(item)}
                        disabled={busyId === item._id}
                        className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        {busyId === item._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                        Request Lawyer
                      </button>
                    </>
                  )}
                  {item.assignmentStatus === 'Pending' && (
                    <p className="text-[11px] font-semibold text-amber-700 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> Assigning your lawyer. Their details will show here.
                    </p>
                  )}
                  {item.assignmentStatus === 'Assigned' && (
                    <>
                      <p className="text-[11px] text-slate-600">
                        <span className="font-bold text-slate-800">{item.lawyer?.name || 'Lawyer assigned'}</span>
                        {item.lawyer?.firm && <> · {item.lawyer.firm}</>}
                      </p>
                      {item.lawyer?.phone && (
                        <a href={`tel:${item.lawyer.phone}`} className="text-[11px] font-mono font-bold text-brand-600 flex items-center gap-1.5 hover:underline">
                          <PhoneCall className="w-3 h-3" /> {item.lawyer.phone}
                        </a>
                      )}
                      <button
                        onClick={() => setTeamModalId(item._id)}
                        className="px-3.5 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <PhoneCall className="w-3.5 h-3.5" /> Contact Lawyer
                      </button>
                    </>
                  )}
                </div>

                {/* Legal fee */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                  <p className="text-[10px] font-mono font-bold uppercase text-slate-400 flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5" /> Legal Fee
                  </p>
                  {item.legalFeeStatus === 'Awaiting Lawyer' && (
                    <p className="text-[11px] text-slate-500 leading-snug">
                      Your legal fee appears here once a lawyer is assigned.
                    </p>
                  )}
                  {item.legalFeeStatus === 'Unpaid' && (
                    <>
                      <p className="font-mono font-black text-slate-900 text-sm">{naira(item.legalFee)}</p>
                      {item.legalFeePercent != null && (
                        <p className="text-[11px] text-slate-500">
                          Rate: <span className="font-bold text-slate-700">{item.legalFeePercent}%</span> of the property value
                        </p>
                      )}
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          onClick={() => { setActionError(''); setPayTargetId(item._id); }}
                          className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Wallet className="w-3.5 h-3.5" /> Pay Legal Fee
                        </button>
                        <button
                          onClick={() => setTeamModalId(item._id)}
                          className="text-[11px] font-bold text-brand-600 hover:underline cursor-pointer"
                        >
                          Fee too high? Call your lawyer
                        </button>
                      </div>
                    </>
                  )}
                  {item.legalFeeStatus === 'Paid' && (
                    <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {naira(item.legalFee)} paid {formatDate(item.legalFeePaidAt)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* TEAM CONTACT MODAL */}
      {teamActivity && (
        <Modal onClose={() => setTeamModalId(null)}>
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Your Lawyer</h3>
              <p className="text-xs text-slate-500">{teamActivity.title}</p>
            </div>

            {teamActivity.lawyer && (
              <ContactCard
                label="Lawyer"
                name={teamActivity.lawyer.name}
                sub={teamActivity.lawyer.firm}
                phone={teamActivity.lawyer.phone}
                email={teamActivity.lawyer.email}
              />
            )}

            {teamActivity.legalFeeStatus === 'Unpaid' && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2.5">
                <p className="text-[11px] text-slate-600 leading-snug">
                  Legal fee is <span className="font-bold">{naira(teamActivity.legalFee)}</span>
                  {teamActivity.legalFeePercent != null && <> ({teamActivity.legalFeePercent}%)</>}. If it's too high, ask your lawyer for a lower rate before paying. Any agreed change updates this page.
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  {teamActivity.lawyer?.phone && (
                    <a
                      href={`tel:${teamActivity.lawyer.phone}`}
                      className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5"
                    >
                      <PhoneCall className="w-3 h-3" /> Call about the rate
                    </a>
                  )}
                  {teamActivity.lawyer?.email && (
                    <a
                      href={`mailto:${teamActivity.lawyer.email}?subject=${encodeURIComponent(`Legal fee for ${teamActivity.title} (${teamActivity.activityId})`)}&body=${encodeURIComponent(`Hello ${teamActivity.lawyer.name || ''},\n\nMy legal fee for ${teamActivity.title} is currently ${teamActivity.legalFeePercent ?? ''}% (${naira(teamActivity.legalFee)}). Can you take a lower percentage?\n\nThank you.`)}`}
                      className="px-3 py-1.5 bg-white border border-slate-300 text-slate-800 rounded-lg text-[11px] font-bold flex items-center gap-1.5"
                    >
                      <Mail className="w-3 h-3" /> Email to negotiate
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* PAY LEGAL FEE MODAL */}
      {payActivity && (
        <PayLegalFeeModal
          activity={payActivity}
          onClose={() => setPayTargetId(null)}
          onPaid={(updated) => { replaceActivity(updated); setPayTargetId(null); }}
        />
      )}

      {/* KEY PASS MODAL */}
      {selectedPassModal && (
        <Modal onClose={() => setSelectedPassModal(null)} narrow>
          <div className="text-center space-y-4">
            <div className="w-10 h-10 bg-brand-50 text-brand-600 rounded-xl flex items-center justify-center mx-auto">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Check-In Verification Pass</h3>
              <p className="text-xs text-slate-500 mt-0.5">{selectedPassModal.title}</p>
            </div>
            <div className="bg-slate-900 text-white p-4 rounded-xl space-y-2">
              {selectedPassModal.accessPass.qrValue && (
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(selectedPassModal.accessPass.qrValue)}`}
                  alt="QR Code"
                  className="w-24 h-24 mx-auto bg-white p-1.5 rounded-lg"
                />
              )}
              <p className="text-[10px] font-mono text-slate-400 uppercase">Door Pin Key</p>
              <p className="text-xl font-black font-mono tracking-widest text-emerald-400">
                {selectedPassModal.accessPass.passCode}
              </p>
            </div>
            {selectedPassModal.accessPass.wifiPass && (
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs flex justify-between">
                <span className="text-slate-500">Wi-Fi Password:</span>
                <span className="font-mono font-bold text-brand-700">{selectedPassModal.accessPass.wifiPass}</span>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ children, onClose, narrow = false }) {
  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className={`bg-white rounded-2xl ${narrow ? 'max-w-xs' : 'max-w-md'} w-full p-5 shadow-2xl border border-slate-100 relative`}>
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
        {children}
      </div>
    </div>
  );
}

function ContactCard({ label, name, sub, avatar, phone, email }) {
  const [failed, setFailed] = useState(false);
  const initials = (name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  return (
    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
      <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">{label}</span>
      <div className="flex items-center gap-3">
        <div className="relative w-11 h-11 shrink-0 rounded-full overflow-hidden bg-brand-600 text-white font-black text-sm flex items-center justify-center">
          <span>{initials}</span>
          {avatar && !failed && (
            <img src={avatar} alt={name} onError={() => setFailed(true)} className="absolute inset-0 w-full h-full object-cover" />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-slate-900 truncate">{name}</p>
          {sub && <p className="text-[11px] text-slate-500 truncate">{sub}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {phone && (
          <a
            href={`tel:${phone}`}
            className="px-3 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <PhoneCall className="w-3.5 h-3.5" /> {phone}
          </a>
        )}
        {email && (
          <a
            href={`mailto:${email}`}
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <Mail className="w-3.5 h-3.5" /> {email}
          </a>
        )}
      </div>
    </div>
  );
}

function PayLegalFeeModal({ activity, onClose, onPaid }) {
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [short, setShort] = useState(false);
  const [pinRequest, setPinRequest] = useState(null);

  const payWithPin = async (pin) => {
    if (paying) return;
    try {
      setPaying(true);
      setError('');
      const res = await payLegalFeeApi(activity._id, pin);
      onPaid(res.data.activity);
    } catch (err) {
      if (err?.response?.data?.code !== 'INSUFFICIENT_FUNDS') throw err; // the PIN box shows it
      setShort(true);
      setError(err.response.data.message);
    } finally {
      setPaying(false);
    }
  };

  const handlePay = () =>
    setPinRequest({
      title: 'Confirm legal fee payment',
      details: [{ label: 'Amount', value: naira(activity.legalFee) }],
      onConfirm: payWithPin,
    });

  return (
    <>
    <Modal onClose={paying ? () => {} : onClose} narrow>
      <div className="space-y-4 text-center">
        <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mx-auto">
          <Scale className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900">Pay Legal Fee</h3>
          <p className="text-xs text-slate-500 mt-0.5">{activity.title}</p>
        </div>
        <p className="font-mono font-black text-2xl text-slate-900">{naira(activity.legalFee)}</p>
        <p className="text-[11px] text-slate-500 leading-snug">
          This is debited from your wallet. Want it lower? Close this and contact your lawyer first.
        </p>

        {error && (
          <p className="flex items-start gap-1.5 text-[11px] font-semibold text-rose-600 text-left">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> <span>{error}</span>
          </p>
        )}

        {short ? (
          <Link
            to="/wallet"
            className="block w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
          >
            Top Up Wallet
          </Link>
        ) : (
          <button
            onClick={handlePay}
            disabled={paying}
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed text-slate-950 text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {paying ? <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</> : <>Pay from Wallet</>}
          </button>
        )}
      </div>
    </Modal>
    <TransactionPinModal open={!!pinRequest} onClose={() => setPinRequest(null)} {...pinRequest} />
    </>
  );
}