import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TrendingUp, Wallet, Clock, ShieldCheck, Download,
  Users, Scale, HardHat, MapPinned, ArrowUpRight,
  Activity, ExternalLink, CreditCard, Home, UserCheck, Radio, BadgeCheck,
  KeyRound, Briefcase, AlertTriangle, Loader2, Inbox, Snowflake, UserPlus,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid,
  ComposedChart, Bar, Line, BarChart, AreaChart, Area, Legend,
} from 'recharts';
import { fetchWorkersApi, getAllUsersApi } from '../../api/superbaseApi/superBaseAccessControl.api';
import {
  getAllSuperbasePartnersApi,
  getSuperbaseLiveTransactionsApi,
} from "../../api/superbaseApi/superBaseHub.api";

const PORTALS = [
  { id: 'home_admin', label: 'Home Admin' },
  { id: 'financial_portal', label: 'Financials' },
  { id: 'property_care', label: 'Property Care' },
];

const CATS = [
  { key: 'Agents', label: 'Agents', icon: UserCheck, color: '#f59e0b' },
  { key: 'Legal', label: 'Legal', icon: Scale, color: '#3b82f6' },
  { key: 'Fieldwork', label: 'Field workers', icon: MapPinned, color: '#10b981' },
  { key: 'Construction Firm', label: 'Construction', icon: HardHat, color: '#f43f5e' },
];

const num = (v) => Number(v) || 0;
const getTxProfit = (t) =>
  num(
    t?.platformFee ??
      t?.profit ??
      t?.commission ??
      t?.platformCut ??
      t?.serviceCharge ??
      t?.asaMariaFee
  );
const naira = (n) => '₦' + Math.round(num(n)).toLocaleString('en-NG');
const short = (n) => {
  n = num(n);
  return n >= 1e9 ? `₦${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `₦${(n / 1e6).toFixed(1)}M` : naira(n);
};
const dateOf = (o) => {
  const d = new Date(o?.createdAt || o?.registeredAt || o?.dateJoined || o?.lastLogin || o?.updatedAt || '');
  return isNaN(d) ? null : d;
};
const toArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.user)) return res.user;
  if (Array.isArray(res?.users)) return res.users;
  if (Array.isArray(res?.data?.user)) return res.data.user;
  if (Array.isArray(res?.data?.users)) return res.data.users;
  if (Array.isArray(res?.data)) return res.data;
  return [];
};

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const toCsv = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n');

function downloadAudit({ range, partners, workers, userList, transactions, payouts, activeRents, totals }) {
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const sections = [
    [['AsaMaria Live Executive Audit Export'], ['Generated', stamp], ['Date Filter', range], []],
    [['FINANCIAL & EXECUTIVE SUMMARY'], ...Object.entries(totals).map(([k, v]) => [k, v]), []],
    [
      ['REGISTERED AGENTS & EXTERNAL STAFF PARTNERS'],
      ['ID', 'Partner / Agent Name', 'Category', 'Lead Representative', 'Email', 'Phone', 'Verified', 'Account Status', 'Total Paid (NGN)', 'Available Wallet (NGN)', 'Pending Work Balance (NGN)', 'Date'],
      ...partners.map((p) => [
        p.id ?? p._id,
        p.partnerName,
        p.partnerCategory,
        p.leadRepresentative,
        p.email,
        p.phone,
        p.partnerCategory === 'Agents' ? 'N/A' : p.isVerified ? 'Yes' : 'No',
        p.accountStatus,
        num(p.financials?.totalAmountPaid),
        num(p.financials?.availableWalletBalance),
        num(p.financials?.pendingWorkBalance),
        p.createdAt || p.updatedAt || '',
      ]),
      [],
    ],
    [
      ['INTERNAL EMPLOYED STAFF (ACCESS CONTROL)'],
      ['ID', 'Full Name', 'Company Email', 'Account Status', 'Full Access', 'Allowed Portals'],
      ...workers.map((w) => [
        w._id ?? w.id,
        w.fullName,
        w.companyEmail,
        w.accountStatus,
        w.hasAllAccess ? 'Yes' : 'No',
        (w.allowedPortals || []).join(' | '),
      ]),
      [],
    ],
    [
      ['REGISTERED USER DIRECTORY & ESCROW'],
      ['ID', 'Full Name', 'Email', 'Phone', 'Wallet Balance (NGN)', 'Caution Escrow Held (NGN)', 'Joined'],
      ...userList.map((u) => {
        const held = (u.cautionEscrows || [])
          .filter((e) => ['Active Tenancy', 'Inspection Pending'].includes(e.status))
          .reduce((s, e) => s + num(e.cautionAmount), 0);
        return [
          u._id ?? u.id,
          u.name || u.fullName,
          u.email,
          u.phone,
          num(u.walletBalance),
          held,
          u.createdAt || '',
        ];
      }),
      [],
    ],
  ];

  if (activeRents.length) {
    sections.push([
      ['ACTIVE CAUTION ESCROWS'],
      ['Booking ID', 'Tenant', 'Property', 'Category', 'Status', 'Caution Held (NGN)'],
      ...activeRents.map((r) => [r.id, r.tenant, r.property, r.category, r.status, num(r.caution)]),
      [],
    ]);
  }

  if (transactions.length) {
    sections.push([
      ['TRANSACTIONS LEDGER'],
      ['Ref', 'User / Payer', 'Title', 'Category', 'Amount (NGN)', 'Platform Cut (NGN)', 'Type', 'Status', 'Date'],
      ...transactions.map((t) => [
        t.txRef || t.id || t._id,
        t.payerName || t.name || 'User',
        t.title || t.description,
        t.category || '',
        num(t.amount),
        getTxProfit(t),
        t.type || '',
        t.status || 'Completed',
        t.createdAt || '',
      ]),
    ]);
  }

  const csv = '\uFEFF' + sections.map(toCsv).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `asamaria-live-audit-${stamp.slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ---------- UI COMPONENTS ---------- */
const Card = ({ className = '', onClick, children }) => (
  <div
    onClick={onClick}
    className={`relative rounded-3xl border border-slate-800/80 bg-slate-900/60 shadow-xl backdrop-blur-xl ${
      onClick ? 'cursor-pointer transition hover:border-amber-500/40 hover:bg-slate-900/80' : ''
    } ${className}`}
  >
    {children}
  </div>
);

const CardHead = ({ icon: Icon, title, sub, right }) => (
  <div className="mb-5 flex items-start justify-between gap-3">
    <div className="flex items-start gap-3">
      <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-2 text-amber-400">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <h2 className="text-sm font-bold leading-tight text-white">{title}</h2>
        {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
      </div>
    </div>
    {right}
  </div>
);

const Empty = ({ text }) => (
  <div className="flex h-full min-h-[10rem] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-700 p-6 text-center">
    <Inbox className="h-5 w-5 text-slate-600" />
    <p className="max-w-xs text-xs text-slate-500">{text}</p>
  </div>
);

const Tip = ({ active, payload, label, money = false, suffix = '' }) =>
  active && payload?.length ? (
    <div className="rounded-xl border border-slate-700 bg-slate-950/95 px-3 py-2 text-xs shadow-2xl">
      {label && <p className="mb-1 font-bold text-white">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className="flex items-center justify-between gap-4 text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.color }} />
            {p.name}
          </span>
          <b className="tabular-nums text-white">
            {money ? short(p.value) : `${num(p.value).toLocaleString()}${suffix}`}
          </b>
        </p>
      ))}
    </div>
  ) : null;

const LegendGrid = ({ items }) => (
  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
    {items.map((s) => (
      <div key={s.name} className="flex items-center justify-between rounded-xl border border-slate-800/70 bg-slate-950/50 px-3 py-2">
        <span className="flex items-center gap-2 text-slate-300">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
          {s.name}
        </span>
        <b className="tabular-nums text-white">{s.value}</b>
      </div>
    ))}
  </div>
);

export default function SuperBaseDashboard({ loaders = {} }) {
  const navigate = useNavigate();

  const [range, setRange] = useState('ALL_TIME');
  const [partners, setPartners] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [userList, setUserList] = useState([]);
  const [externalTx, setExternalTx] = useState([]);
  const [externalPayouts, setExternalPayouts] = useState([]);
  const [finSummary, setFinSummary] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [errors, setErrors] = useState([]);
  const [exporting, setExporting] = useState(false);
  const [lastTick, setLastTick] = useState(null);

  const loadersRef = useRef(loaders);
  loadersRef.current = loaders;

  const syncLive = useCallback(async (isInitial = false) => {
    if (isInitial) setInitialLoading(true);
    const L = loadersRef.current;
    const userFn = L.user || L.users || getAllUsersApi;
    const txFn = L.transactions || getSuperbaseLiveTransactionsApi;

    const [p, w, u, t, pay] = await Promise.allSettled([
      getAllSuperbasePartnersApi(),
      fetchWorkersApi(),
      userFn(),
      txFn(),
      L.payouts?.(),
    ]);

    const errs = [];
    if (p.status === 'fulfilled') {
      const list = p.value?.data?.partners ?? p.value?.partners ?? (Array.isArray(p.value) ? p.value : []);
      setPartners(list);
    } else {
      errs.push('Partners & agents stream interrupted.');
    }

    if (w.status === 'fulfilled') {
      const list = Array.isArray(w.value) ? w.value : w.value?.data?.workers ?? w.value?.data ?? [];
      setWorkers(list);
    } else {
      errs.push('Internal staff stream interrupted.');
    }

    if (u.status === 'fulfilled') {
      setUserList(toArray(u.value));
    } else {
      errs.push('User directory stream interrupted.');
    }

    if (t.status === 'fulfilled') {
      const payload = t.value?.data ?? t.value;
      setExternalTx(Array.isArray(payload?.transactions) ? payload.transactions : toArray(payload));
      if (payload?.financialSummary) {
        setFinSummary(payload.financialSummary);
      }
      if (!L.payouts && Array.isArray(payload?.payouts)) {
        setExternalPayouts(payload.payouts);
      }
    }

    if (L.payouts && pay.status === 'fulfilled') {
      setExternalPayouts(toArray(pay.value));
    }

    setErrors(errs);
    setLastTick(new Date());
    if (isInitial) setInitialLoading(false);
  }, []);

  useEffect(() => {
    syncLive(true);
    const interval = setInterval(() => syncLive(false), 8000);
    return () => clearInterval(interval);
  }, [syncLive]);

  const inRange = useCallback(
    (item) => {
      if (range === 'ALL_TIME') return true;
      const dt = dateOf(item);
      if (!dt) return true;
      const diffDays = (new Date() - dt) / (1000 * 60 * 60 * 24);
      if (range === 'THIS_MONTH') return diffDays <= 30;
      if (range === 'THIS_QUARTER') return diffDays <= 90;
      return true;
    },
    [range]
  );

  const d = useMemo(() => {
    const filteredPartners = partners.filter(inRange);
    const filteredWorkers = workers.filter(inRange);
    const filteredUsers = userList.filter(inRange);

    // Combine embedded User.model.js transactions with external transactions
    const embeddedUserTx = filteredUsers.flatMap((u) =>
      (u.transactions || []).map((tx) => ({
        ...tx,
        id: tx._id || tx.txRef,
        payerName: u.name || u.fullName || 'User',
        name: u.name || u.fullName || tx.title,
        description: `${tx.title} (${tx.category})`,
      }))
    );

    const allTransactions = [...externalTx.filter(inRange), ...embeddedUserTx].sort(
      (a, b) => (dateOf(b)?.getTime() || 0) - (dateOf(a)?.getTime() || 0)
    );

    const byCat = CATS.map((c) => {
      const list = filteredPartners.filter((p) => p.partnerCategory === c.key);
      const needsV = c.key !== 'Agents';
      return {
        ...c,
        total: list.length,
        active: list.filter((p) => p.accountStatus === 'ACTIVE').length,
        verified: needsV ? list.filter((p) => p.isVerified).length : null,
        awaiting: needsV ? list.filter((p) => !p.isVerified).length : 0,
        paid: list.reduce((a, p) => a + num(p.financials?.totalAmountPaid), 0),
        wallet: list.reduce((a, p) => a + num(p.financials?.availableWalletBalance), 0),
        pending: list.reduce((a, p) => a + num(p.financials?.pendingWorkBalance), 0),
      };
    });

    const sum = (k) => byCat.reduce((a, c) => a + c[k], 0);
    const partnerPaid = sum('paid');
    const partnerWallet = sum('wallet');
    const partnerPending = sum('pending');

    const staffActive = filteredWorkers.filter((w) => w.accountStatus === 'ACTIVE').length;
    const staffSuspended = filteredWorkers.length - staffActive;
    const allAccess = filteredWorkers.filter((w) => w.hasAllAccess).length;

    const portalCounts = PORTALS.map((p) => ({
      name: p.label,
      count: filteredWorkers.filter((w) => w.hasAllAccess || w.allowedPortals?.includes(p.id)).length,
    }));

    // Extract Caution Escrows directly from User.model.js (`cautionEscrows`)
    const activeRents = [];
    let cautionHeld = 0;
    let cautionReleased = 0;

    filteredUsers.forEach((u) => {
      (u.cautionEscrows || []).forEach((esc, idx) => {
        const amt = num(esc.cautionAmount);
        if (['Active Tenancy', 'Inspection Pending'].includes(esc.status)) {
          cautionHeld += amt;
          activeRents.push({
            id: esc.bookingId || `ESC-${String(u._id || idx).slice(-4)}`,
            tenant: u.name || u.fullName || 'User',
            property: esc.propertyTitle || 'Managed Property',
            category: esc.category || 'Rental',
            status: esc.status,
            caution: amt,
          });
        } else if (esc.status === 'Refunded') {
          cautionReleased += amt;
        }
      });
    });

    const userWallet = filteredUsers.reduce((a, u) => a + num(u.walletBalance), 0);
    const escrowLocked = cautionHeld;
    const frozenUsers = filteredUsers.filter((u) => u.accountStatus && u.accountStatus !== 'ACTIVE').length;
    const activeUsers = filteredUsers.length - frozenUsers;

    // Count ONLY client deposits / inflows toward Gross revenue (Total in)
    const inflowTx = allTransactions.filter(
      (t) =>
        t.flowDirection === 'INFLOW' ||
        (t.type === 'credit' &&
          ['Completed', 'Successful', 'COMPLETED', 'In Escrow'].includes(t.status))
    );
    const txGrossInflow = inflowTx.reduce((a, t) => a + num(t.amount), 0);

    // Sum AsaMaria's retained service charges & commissions across all transactions
    const txExplicitProfit = allTransactions.reduce((a, t) => a + getTxProfit(t), 0);

    const pendingPayoutRows = externalPayouts.length
      ? externalPayouts
      : filteredPartners
          .filter((p) => num(p.financials?.pendingWorkBalance) > 0)
          .map((p, idx) => ({
            id: `PAY-${String(p.id || p._id || idx + 1).slice(-4).toUpperCase()}`,
            who: p.partnerName,
            cat: p.partnerCategory,
            amt: num(p.financials?.pendingWorkBalance),
            status: p.isVerified ? 'Ready for Payout' : 'Awaiting KYC Verification',
            date: dateOf(p)?.toISOString().slice(0, 10) || '—',
          }));

    const externalPayoutsTotal = externalPayouts.reduce((a, p) => a + num(p.amount ?? p.amt), 0);

    const grossRevenue =
      range === 'ALL_TIME' && finSummary
        ? num(finSummary.totalClientDepositedIn) + userWallet
        : txGrossInflow + userWallet;

    const totalPaidOut =
      range === 'ALL_TIME' && finSummary
        ? Math.max(partnerPaid, num(finSummary.totalPaidOut))
        : partnerPaid;

    const totalUnpaidLiabilities =
      partnerPending + partnerWallet + externalPayoutsTotal + escrowLocked + userWallet;

    // Use the higher of backend summary profit or live summed transaction cuts
    const netPlatformProfit =
      range === 'ALL_TIME' && finSummary
        ? Math.max(num(finSummary.netPlatformProfit), txExplicitProfit)
        : txExplicitProfit;

    // Agent Sign-Up Trend & Status Fallback
    const allAgents = filteredPartners.filter((p) => p.partnerCategory === 'Agents');
    const agentMonths = {};
    allAgents.forEach((p) => {
      const dt = dateOf(p);
      if (!dt) return;
      const key = dt.toISOString().slice(0, 7);
      agentMonths[key] = (agentMonths[key] || 0) + 1;
    });
    const agentTrend = Object.keys(agentMonths)
      .sort()
      .slice(-12)
      .map((k) => ({
        month: new Date(k + '-01').toLocaleDateString('en-NG', { month: 'short', year: '2-digit' }),
        agents: agentMonths[k],
      }));

    const agentStatusBars = [
      { label: 'Active Agents', count: allAgents.filter((a) => a.accountStatus === 'ACTIVE').length },
      { label: 'Inactive / Pending', count: allAgents.filter((a) => a.accountStatus !== 'ACTIVE').length },
      { label: 'With Wallet Balance', count: allAgents.filter((a) => num(a.financials?.availableWalletBalance) > 0).length },
    ];

    // Monthly Money Flow (Inflows vs Outflows vs Platform Profit)
    const txMonths = {};
    allTransactions.forEach((t) => {
      const dt = dateOf(t);
      if (!dt) return;
      const key = dt.toISOString().slice(0, 7);
      if (!txMonths[key]) txMonths[key] = { inflow: 0, payout: 0, profit: 0 };
      const amt = num(t.amount);
      const prof = getTxProfit(t);

      if (t.flowDirection === 'INFLOW' || t.type === 'credit') {
        txMonths[key].inflow += amt;
      } else if (t.flowDirection === 'OUTFLOW' || t.type === 'debit') {
        txMonths[key].payout += amt;
      }
      txMonths[key].profit += prof;
    });
    const capitalFlow = Object.keys(txMonths)
      .sort()
      .slice(-6)
      .map((k) => ({
        month: new Date(k + '-01').toLocaleDateString('en-NG', { month: 'short', year: '2-digit' }),
        inflow: txMonths[k].inflow,
        payout: txMonths[k].payout,
        profit: txMonths[k].profit,
      }));

    // Unified Live Activity Feed
    const liveFeed = [
      ...allTransactions.map((t, idx) => ({
        id: `tx-${t.id ?? t._id ?? idx}`,
        type: 'TRANSACTION',
        badge: t.status || 'Completed',
        badgeColor:
          t.flowDirection === 'OUTFLOW'
            ? 'text-amber-400 border-amber-500/30 bg-amber-500/10'
            : 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
        title: t.payerName || t.name || 'Platform Payment',
        detail: t.description || t.title || 'Transaction recorded',
        amount: short(t.amount),
        time: dateOf(t),
        route: '/superbase/users',
      })),
      ...filteredUsers.map((u, idx) => ({
        id: `usr-${u._id ?? u.id ?? idx}`,
        type: 'USER',
        badge: 'New User',
        badgeColor: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
        title: u.name || u.fullName || 'Registered User',
        detail: `${u.email || ''} · ${u.phone || 'Registered'}`,
        amount: num(u.walletBalance) > 0 ? short(u.walletBalance) : 'Registered',
        time: dateOf(u),
        route: '/superbase/users',
      })),
      ...filteredPartners.map((p, idx) => ({
        id: `ptn-${p._id ?? p.id ?? idx}`,
        type: 'PARTNER',
        badge: p.partnerCategory || 'Partner',
        badgeColor: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
        title: p.partnerName || 'Partner Account',
        detail: `${p.email || ''} · ${p.accountStatus || 'ACTIVE'}`,
        amount: p.partnerCategory === 'Agents' ? 'Agent' : p.isVerified ? 'Verified' : 'Pending KYC',
        time: dateOf(p),
        route: '/superbase/staff-partners',
      })),
    ]
      .sort((a, b) => (b.time?.getTime() || 0) - (a.time?.getTime() || 0))
      .slice(0, 12);

    const operations = [
      {
        name: 'Registered User Directory',
        icon: Users,
        color: '#a78bfa',
        main: `${filteredUsers.length.toLocaleString()} user`,
        sub: `${activeUsers} active · ${frozenUsers} frozen`,
        pct: filteredUsers.length ? Math.round((activeUsers / filteredUsers.length) * 100) : 0,
        route: '/superbase/users',
      },
      {
        name: 'Registered Agents',
        icon: UserCheck,
        color: '#f59e0b',
        main: `${byCat[0].total.toLocaleString()} agents`,
        sub: `${byCat[0].active} active · ${byCat[0].total - byCat[0].active} inactive`,
        pct: byCat[0].total ? Math.round((byCat[0].active / byCat[0].total) * 100) : 0,
        route: '/superbase/staff-partners',
      },
      {
        name: 'Internal Staff (Backend)',
        icon: KeyRound,
        color: '#38bdf8',
        main: `${filteredWorkers.length.toLocaleString()} employed`,
        sub: `${staffActive} active · ${allAccess} full access`,
        pct: filteredWorkers.length ? Math.round((staffActive / filteredWorkers.length) * 100) : 0,
        route: '/superbase/access-control',
      },
      {
        name: 'Legal Partners',
        icon: Scale,
        color: '#3b82f6',
        main: `${byCat[1].total.toLocaleString()} firms`,
        sub: `${byCat[1].verified ?? 0} verified · ${byCat[1].awaiting} awaiting`,
        pct: byCat[1].total ? Math.round(((byCat[1].verified ?? 0) / byCat[1].total) * 100) : 0,
        route: '/superbase/staff-partners',
      },
      {
        name: 'Field Workers',
        icon: MapPinned,
        color: '#10b981',
        main: `${byCat[2].total.toLocaleString()} officers`,
        sub: `${byCat[2].verified ?? 0} verified · ${byCat[2].awaiting} awaiting`,
        pct: byCat[2].total ? Math.round(((byCat[2].verified ?? 0) / byCat[2].total) * 100) : 0,
        route: '/superbase/staff-partners',
      },
      {
        name: 'Construction Partners',
        icon: HardHat,
        color: '#f43f5e',
        main: `${byCat[3].total.toLocaleString()} firms`,
        sub: `${byCat[3].verified ?? 0} verified · ${byCat[3].awaiting} awaiting`,
        pct: byCat[3].total ? Math.round(((byCat[3].verified ?? 0) / byCat[3].total) * 100) : 0,
        route: '/superbase/build-projects',
      },
    ];

    return {
      filteredPartners,
      filteredWorkers,
      filteredUsers,
      allTransactions,
      inflowCount: inflowTx.length,
      byCat,
      grossRevenue,
      netPlatformProfit,
      totalPaidOut,
      totalUnpaidLiabilities,
      paid: partnerPaid,
      wallet: partnerWallet,
      pending: partnerPending,
      agents: byCat[0].total,
      awaiting: sum('awaiting'),
      staffActive,
      staffSuspended,
      allAccess,
      portalCounts,
      agentTrend,
      agentStatusBars,
      capitalFlow,
      userWallet,
      escrowLocked,
      cautionHeld,
      cautionReleased,
      frozenUsers,
      activeUsers,
      activeRents,
      pendingPayoutRows,
      operations,
      liveFeed,
      recentUsers: [...filteredUsers]
        .sort((a, b) => (dateOf(b)?.getTime() || 0) - (dateOf(a)?.getTime() || 0))
        .slice(0, 6),
      recentAgents: allAgents
        .sort((a, b) => (dateOf(b)?.getTime() || 0) - (dateOf(a)?.getTime() || 0))
        .slice(0, 5),
      queue: filteredPartners
        .filter((p) => p.partnerCategory !== 'Agents' && !p.isVerified)
        .slice(0, 5),
    };
  }, [partners, workers, userList, externalTx, externalPayouts, finSummary, inRange, range]);

  const handleExport = () => {
    setExporting(true);
    try {
      downloadAudit({
        range,
        partners: d.filteredPartners,
        workers: d.filteredWorkers,
        userList: d.filteredUsers,
        transactions: d.allTransactions,
        payouts: d.pendingPayoutRows,
        activeRents: d.activeRents,
        totals: {
          'Gross Revenue / Client Deposits In (NGN)': d.grossRevenue,
          'Net Platform Profit (NGN)': d.netPlatformProfit,
          'Total Money Paid Out (NGN)': d.totalPaidOut,
          'Total Unpaid / Pending Liabilities (NGN)': d.totalUnpaidLiabilities,
          'Registered User Count': d.filteredUsers.length,
          'User Wallets Total (NGN)': d.userWallet,
          'Caution Fees Held (NGN)': d.cautionHeld,
          'Total External Partners & Agents': d.filteredPartners.length,
          'Registered Agents': d.agents,
          'Partners Awaiting Verification': d.awaiting,
          'Internal Employed Staff (Access Control)': d.filteredWorkers.length,
        },
      });
    } finally {
      setTimeout(() => setExporting(false), 500);
    }
  };

  const catPie = d.byCat.filter((c) => c.total > 0).map((c) => ({ name: c.label, value: c.total, color: c.color }));
  const staffPie = [
    { name: 'Active', value: d.staffActive, color: '#10b981' },
    { name: 'Suspended', value: d.staffSuspended, color: '#f43f5e' },
  ].filter((s) => s.value > 0);

  const verifyBars = d.byCat
    .filter((c) => c.verified !== null)
    .map((c) => ({ name: c.label, Verified: c.verified, 'Awaiting verification': c.awaiting }));

  const moneyBars = d.byCat.map((c) => ({
    name: c.label,
    Paid: c.paid,
    'In wallet': c.wallet,
    'Pending work': c.pending,
  }));
  const moneyEmpty = d.paid + d.wallet + d.pending === 0;

  const cautionSlices = [
    { name: 'Caution held in escrow', value: d.cautionHeld, color: '#10b981' },
    { name: 'User wallets', value: d.userWallet, color: '#a78bfa' },
    { name: 'Caution refunded', value: d.cautionReleased, color: '#3b82f6' },
  ].filter((s) => s.value > 0);
  const cautionTotal = d.cautionHeld + d.userWallet;

  const financialKpis = [
    {
      label: 'Gross revenue (Total in)',
      value: short(d.grossRevenue),
      raw: naira(d.grossRevenue),
      sub: `${d.inflowCount.toLocaleString()} client deposits recorded`,
      icon: Wallet,
      color: '#f59e0b',
      spark: d.capitalFlow.length ? d.capitalFlow.map((x) => x.inflow) : d.byCat.map((c) => c.paid + c.wallet + c.pending),
      route: '/superbase/dashboard',
    },
    {
      label: 'Net platform profit',
      value: short(d.netPlatformProfit),
      raw: naira(d.netPlatformProfit),
      sub: d.grossRevenue > 0
        ? `${((d.netPlatformProfit / d.grossRevenue) * 100).toFixed(1)}% retained service cuts`
        : 'Platform commissions & fees',
      icon: TrendingUp,
      color: '#10b981',
      spark: d.capitalFlow.length ? d.capitalFlow.map((x) => x.profit) : [d.netPlatformProfit],
      route: '/superbase/dashboard',
    },
    {
      label: 'Total money paid out',
      value: short(d.totalPaidOut),
      raw: naira(d.totalPaidOut),
      sub: `Disbursed across ${d.filteredPartners.length} partners & sites`,
      icon: CreditCard,
      color: '#3b82f6',
      spark: d.byCat.map((c) => c.paid),
      route: '/superbase/staff-partners',
    },
    {
      label: 'Money not yet paid',
      value: short(d.totalUnpaidLiabilities),
      raw: naira(d.totalUnpaidLiabilities),
      sub: `${short(d.pending)} pending work · ${short(d.userWallet)} user wallets`,
      icon: Clock,
      color: '#f97316',
      spark: d.byCat.map((c) => c.pending + c.wallet),
      route: '/superbase/staff-partners',
    },
  ];

  const workforceKpis = [
    {
      label: 'Registered user',
      value: d.filteredUsers.length.toLocaleString(),
      sub: `${d.activeUsers} active · ${d.frozenUsers} frozen`,
      icon: Users,
      color: '#a78bfa',
      route: '/superbase/users',
    },
    {
      label: 'Registered agents',
      value: d.agents.toLocaleString(),
      sub: `${d.byCat[0].active} active · ${d.agents - d.byCat[0].active} inactive`,
      icon: UserCheck,
      color: '#f59e0b',
      route: '/superbase/staff-partners',
    },
    {
      label: 'Employed staff (Backend)',
      value: d.filteredWorkers.length.toLocaleString(),
      sub: `${d.staffActive} active · ${d.allAccess} full portal access`,
      icon: KeyRound,
      color: '#38bdf8',
      route: '/superbase/access-control',
    },
    {
      label: 'External staff partners',
      value: (d.filteredPartners.length - d.agents).toLocaleString(),
      sub: `${d.awaiting} awaiting KYC verification`,
      icon: Briefcase,
      color: '#10b981',
      route: '/superbase/staff-partners',
    },
  ];

  if (initialLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-32 text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
        <p className="text-xs font-mono">Connecting live streams…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16 text-slate-100 antialiased">
      <svg className="absolute h-0 w-0">
        <defs>
          <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fbbf24" />
            <stop offset="1" stopColor="#b45309" stopOpacity=".6" />
          </linearGradient>
          <linearGradient id="gOut" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#60a5fa" />
            <stop offset="1" stopColor="#1d4ed8" stopOpacity=".6" />
          </linearGradient>
          <linearGradient id="gPro" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#34d399" />
            <stop offset="1" stopColor="#047857" stopOpacity=".6" />
          </linearGradient>
          <linearGradient id="gAg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f59e0b" stopOpacity=".5" />
            <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>

      {/* HEADER */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-800/80 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-amber-500/10 blur-[100px]" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
              Real-time live stream active
              {lastTick && ` · synced ${lastTick.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`}
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Executive dashboard</h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
              Autonomous live feed of gross revenue, platform profit, payouts, registered user directory, agents, and employed staff.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="cursor-pointer rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 font-semibold text-slate-300 focus:border-amber-500/60 focus:outline-none"
            >
              <option value="THIS_MONTH">Last 30 days</option>
              <option value="THIS_QUARTER">Last 90 days</option>
              <option value="ALL_TIME">All time</option>
            </select>

            <button
              onClick={handleExport}
              disabled={exporting}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 px-5 py-2.5 font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 transition active:scale-95 disabled:opacity-60"
            >
              {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {exporting ? 'Preparing CSV…' : 'Export audit'}
            </button>
          </div>
        </div>
      </div>

      {errors.length > 0 && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            {errors.map((e) => <p key={e}>{e}</p>)}
            <p className="mt-1 text-rose-400/80">Auto-reconnecting in the background every 8 seconds.</p>
          </div>
        </div>
      )}

      {/* ROW 1: 4 FINANCIAL KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {financialKpis.map((k, idx) => (
          <Card key={k.label} onClick={() => navigate(k.route)} className="overflow-hidden p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">{k.label}</span>
              <k.icon className="h-4 w-4" style={{ color: k.color }} />
            </div>
            <p className="mt-2 text-2xl font-extrabold tabular-nums text-white" title={k.raw}>
              {k.value}
            </p>
            <p className="mt-1 text-xs text-slate-400">{k.sub}</p>
            {k.spark.length > 1 && (
              <div className="-mx-5 -mb-5 mt-3 h-12">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={k.spark.map((v, i) => ({ i, v }))}>
                    <defs>
                      <linearGradient id={`finSp${idx}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor={k.color} stopOpacity=".35" />
                        <stop offset="1" stopColor={k.color} stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="v"
                      stroke={k.color}
                      strokeWidth={2}
                      fill={`url(#finSp${idx})`}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        ))}
      </div>

      {/* ROW 2: HEADCOUNT CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {workforceKpis.map((w) => (
          <Card key={w.label} onClick={() => navigate(w.route)} className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">{w.label}</span>
              <span className="flex items-center gap-1 text-[11px] font-mono text-slate-500">
                <w.icon className="h-4 w-4" style={{ color: w.color }} />
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
              </span>
            </div>
            <p className="mt-1.5 text-xl font-extrabold tabular-nums text-white">{w.value}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">{w.sub}</p>
          </Card>
        ))}
      </div>

      {/* SECTION 1: LIVE ACTIVITY STREAM & NEW REGISTERED USER */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <CardHead
            icon={Radio}
            title="Live platform activity"
            sub="Autonomous stream of new user registrations, agents, and payments"
            right={
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-400">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-400" />
                Live
              </span>
            }
          />
          {d.liveFeed.length ? (
            <ul className="space-y-2 max-h-[24rem] overflow-y-auto pr-1" aria-live="polite">
              {d.liveFeed.map((item, i) => (
                <li key={item.id}>
                  <Link
                    to={item.route}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm transition hover:border-amber-500/40 ${
                      i === 0 ? 'border-amber-500/30 bg-amber-500/5' : 'border-slate-800/70 bg-slate-950/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${item.badgeColor}`}>
                          {item.badge}
                        </span>
                        <p className="truncate font-bold text-white">{item.title}</p>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-400">{item.detail}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-extrabold tabular-nums text-white">{item.amount}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.time ? item.time.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' }) : 'Live'}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="Waiting for incoming user, agent, or payment events." />
          )}
        </Card>

        <Card className="p-6 lg:col-span-5">
          <CardHead
            icon={UserPlus}
            title="New registered user"
            sub={`Live onboarding feed (${d.filteredUsers.length.toLocaleString()} total)`}
            right={
              <Link
                to="/superbase/users"
                className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-bold text-amber-400 transition hover:bg-slate-800"
              >
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {d.recentUsers.length ? (
            <ul className="divide-y divide-slate-800/60">
              {d.recentUsers.map((u, idx) => (
                <li key={u._id ?? u.id ?? idx} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-white">{u.name || u.fullName || 'User'}</p>
                    <p className="truncate text-xs text-slate-400">{u.email || u.phone || 'Verified user'}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        (u.accountStatus || 'ACTIVE') === 'ACTIVE'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                          : 'border-rose-500/30 bg-rose-500/10 text-rose-400'
                      }`}
                    >
                      {u.accountStatus || 'ACTIVE'}
                    </span>
                    <p className="mt-0.5 text-[11px] tabular-nums text-slate-500">
                      Wallet: {short(u.walletBalance)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="No registered user records found in database yet." />
          )}
        </Card>
      </div>

      {/* SECTION 2: MONEY IN, MONEY OUT & PROFIT + USER WALLETS & CAUTION ESCROW */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <CardHead
            icon={Activity}
            title="Money in, money out & profit"
            sub="Monthly gross inflow, payouts, and net platform profit"
          />
          <div className="h-72">
            {d.capitalFlow.length ? (
              <ResponsiveContainer>
                <ComposedChart data={d.capitalFlow} margin={{ left: 0, right: 5, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => short(v).replace('₦', '')}
                  />
                  <Tooltip content={<Tip money />} cursor={{ fill: 'rgba(148,163,184,.06)' }} />
                  <Bar dataKey="inflow" name="Gross inflow" fill="url(#gRev)" radius={[6, 6, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="payout" name="Paid out" fill="url(#gOut)" radius={[6, 6, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="profit" name="Net profit" fill="url(#gPro)" radius={[6, 6, 0, 0]} maxBarSize={22} />
                  <Line
                    type="monotone"
                    dataKey="inflow"
                    name="Inflow trend"
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#020617', stroke: '#38bdf8', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : !moneyEmpty ? (
              <ResponsiveContainer>
                <BarChart data={moneyBars} margin={{ left: 0, right: 5, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" stroke="#cbd5e1" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => short(v).replace('₦', '')}
                  />
                  <Tooltip content={<Tip money />} cursor={{ fill: 'rgba(148,163,184,.06)' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Paid" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="In wallet" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="Pending work" fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty text="Monthly financial chart populates automatically as user & partner transactions occur." />
            )}
          </div>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <CardHead
            icon={Snowflake}
            title="User wallets & caution escrow"
            sub="Calculated from registered user wallets & active caution escrows"
            right={
              <Link to="/superbase/users" className="text-xs font-bold text-amber-400 hover:underline">
                User directory →
              </Link>
            }
          />
          {d.filteredUsers.length ? (
            <>
              {cautionSlices.length > 0 && (
                <div className="relative h-48">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={cautionSlices}
                        dataKey="value"
                        innerRadius={56}
                        outerRadius={80}
                        paddingAngle={4}
                        cornerRadius={7}
                        stroke="none"
                      >
                        {cautionSlices.map((s) => <Cell key={s.name} fill={s.color} />)}
                      </Pie>
                      <Tooltip content={<Tip money />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-extrabold text-white">{short(cautionTotal)}</span>
                    <span className="text-[11px] text-slate-400">user funds held</span>
                  </div>
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                {[
                  ['Registered user', d.filteredUsers.length.toLocaleString()],
                  ['Frozen accounts', d.frozenUsers.toLocaleString()],
                  ['User wallets', short(d.userWallet)],
                  ['Caution held', short(d.cautionHeld)],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-xl border border-slate-800/70 bg-slate-950/50 px-3 py-2">
                    <p className="text-[11px] text-slate-400">{l}</p>
                    <p className="font-bold tabular-nums text-white">{v}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <Empty text="No registered user records found yet." />
          )}
        </Card>
      </div>

      {/* SECTION 3: REGISTERED AGENTS & EXTERNAL PARTNERS */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-5">
          <CardHead
            icon={Users}
            title="Registered agents & partners"
            sub={`${d.filteredPartners.length} external accounts across 4 categories`}
            right={
              <Link to="/superbase/staff-partners" className="text-xs font-bold text-amber-400 hover:underline">
                Manage →
              </Link>
            }
          />
          {catPie.length ? (
            <>
              <div className="relative h-56">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={catPie}
                      dataKey="value"
                      innerRadius={68}
                      outerRadius={98}
                      paddingAngle={4}
                      cornerRadius={7}
                      stroke="none"
                    >
                      {catPie.map((s) => <Cell key={s.name} fill={s.color} />)}
                    </Pie>
                    <Tooltip content={<Tip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-extrabold text-white">{d.filteredPartners.length}</span>
                  <span className="text-xs text-slate-400">total registered</span>
                </div>
              </div>
              <LegendGrid items={d.byCat.map((c) => ({ name: c.label, value: c.total, color: c.color }))} />
            </>
          ) : (
            <Empty text="No agents or external partners registered yet." />
          )}
        </Card>

        <Card className="p-6 lg:col-span-7">
          <CardHead
            icon={UserCheck}
            title="Agent sign-ups & activity"
            sub="Live agent onboarding and active account breakdown"
            right={
              <div className="text-right">
                <p className="text-xl font-extrabold tabular-nums text-white">{d.agents.toLocaleString()}</p>
                <p className="text-xs text-amber-400">{d.byCat[0].active} active agents</p>
              </div>
            }
          />
          <div className="h-64">
            {d.agentTrend.length ? (
              <ResponsiveContainer>
                <AreaChart data={d.agentTrend} margin={{ left: -20, right: 5, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip content={<Tip suffix=" agents" />} />
                  <Area type="monotone" dataKey="agents" name="Agents signed up" stroke="#f59e0b" strokeWidth={2.5} fill="url(#gAg)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : d.agents > 0 ? (
              <ResponsiveContainer>
                <BarChart data={d.agentStatusBars} margin={{ left: -20, right: 5, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="label" stroke="#cbd5e1" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip content={<Tip suffix=" agents" />} cursor={{ fill: 'rgba(148,163,184,.06)' }} />
                  <Bar dataKey="count" name="Agents" radius={[8, 8, 0, 0]} maxBarSize={56}>
                    {d.agentStatusBars.map((b, i) => (
                      <Cell key={b.label} fill={['#10b981', '#f59e0b', '#3b82f6'][i % 3]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty text="No registered agents found yet." />
            )}
          </div>
        </Card>
      </div>

      {/* SECTION 4: EMPLOYED INTERNAL STAFF */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-5">
          <CardHead
            icon={KeyRound}
            title="Employed internal staff"
            sub="Employees granted Access Control to run backend portals"
            right={
              <Link to="/superbase/access-control" className="text-xs font-bold text-amber-400 hover:underline">
                Access Control →
              </Link>
            }
          />
          {d.filteredWorkers.length ? (
            <>
              <div className="relative h-48">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={staffPie}
                      dataKey="value"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      cornerRadius={7}
                      stroke="none"
                    >
                      {staffPie.map((s) => <Cell key={s.name} fill={s.color} />)}
                    </Pie>
                    <Tooltip content={<Tip suffix=" staff" />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-extrabold text-white">{d.filteredWorkers.length}</span>
                  <span className="text-xs text-slate-400">employees</span>
                </div>
              </div>
              <LegendGrid
                items={[
                  { name: 'Active Staff', value: d.staffActive, color: '#10b981' },
                  { name: 'Suspended Staff', value: d.staffSuspended, color: '#f43f5e' },
                ]}
              />
            </>
          ) : (
            <Empty text="No internal staff accounts found in Access Control." />
          )}
        </Card>

        <Card className="p-6 lg:col-span-7">
          <CardHead
            icon={ShieldCheck}
            title="Backend portal access distribution"
            sub={`${d.allAccess} staff members hold unrestricted access across all portals`}
          />
          <div className="h-60">
            {d.filteredWorkers.length ? (
              <ResponsiveContainer>
                <BarChart data={d.portalCounts} margin={{ left: -20, right: 5, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" stroke="#cbd5e1" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip content={<Tip suffix=" staff" />} cursor={{ fill: 'rgba(148,163,184,.06)' }} />
                  <Bar dataKey="count" name="Authorized Staff" radius={[8, 8, 0, 0]} maxBarSize={56}>
                    {d.portalCounts.map((p, i) => (
                      <Cell key={p.name} fill={['#3b82f6', '#10b981', '#f59e0b'][i % 3]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty text="Portal clearance breakdown appears here once staff accounts are created." />
            )}
          </div>
        </Card>
      </div>

      {/* SECTION 5: SERVICE TEAMS & DIRECTORIES */}
      <div>
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-sm font-bold text-white">Service teams & directories</h2>
          <span className="text-xs text-slate-400">Click any card to open its management module</span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {d.operations.map((o) => (
            <Card key={o.name} onClick={() => navigate(o.route)} className="p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl p-2.5" style={{ background: `${o.color}1a`, color: o.color }}>
                    <o.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">{o.name}</p>
                    <p className="text-lg font-extrabold text-white">{o.main}</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-500" />
              </div>
              <p className="mt-3 text-xs text-slate-400">{o.sub}</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${o.pct}%`, background: o.color }} />
                </div>
                <span className="text-xs font-bold tabular-nums text-slate-300">{o.pct}%</span>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* SECTION 6: ALL TRANSACTIONS LEDGER */}
      <Card className="p-6">
        <CardHead
          icon={CreditCard}
          title="Transactions ledger (Live & historical)"
          sub={`Showing ${d.allTransactions.length.toLocaleString()} recorded transactions across users & platform`}
        />
        {d.allTransactions.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500">
                  <th className="px-3 py-3 font-semibold">Reference / Payer</th>
                  <th className="px-3 py-3 font-semibold">Description</th>
                  <th className="px-3 py-3 font-semibold">Amount</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 text-right font-semibold">Date & Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {d.allTransactions.slice(0, 15).map((t, idx) => (
                  <tr key={t.id ?? t._id ?? idx} className="transition hover:bg-slate-950/60">
                    <td className="px-3 py-3">
                      <p className="font-bold text-white">{t.payerName || t.name || 'Transaction'}</p>
                      <p className="font-mono text-[10px] text-slate-500">{t.txRef || t.id || t._id || `#${idx + 1}`}</p>
                    </td>
                    <td className="px-3 py-3 text-slate-300">{t.description || t.title || '—'}</td>
                    <td className="px-3 py-3 font-extrabold tabular-nums text-white">{naira(t.amount)}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          ['Completed', 'Successful', 'COMPLETED'].includes(t.status) || !t.status
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                            : 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                        }`}
                      >
                        {t.status || 'Completed'}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-slate-400">
                      {t.createdAt ? new Date(t.createdAt).toLocaleString('en-NG') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty text="No transactions recorded yet." />
        )}
      </Card>

      {/* SECTION 7: PARTNER KYC & BALANCES */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-5">
          <CardHead
            icon={BadgeCheck}
            title="Partner KYC & license verification"
            sub="Legal, field, and construction partners requiring approval"
          />
          <div className="h-60">
            {verifyBars.some((b) => b.Verified + b['Awaiting verification'] > 0) ? (
              <ResponsiveContainer>
                <BarChart data={verifyBars} margin={{ left: -20, right: 5, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" stroke="#cbd5e1" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip content={<Tip />} cursor={{ fill: 'rgba(148,163,184,.06)' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Verified" stackId="a" fill="#10b981" maxBarSize={44} />
                  <Bar dataKey="Awaiting verification" stackId="a" fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty text="No legal, field, or construction partners registered yet." />
            )}
          </div>
        </Card>

        <Card className="p-6 lg:col-span-7">
          <CardHead
            icon={Wallet}
            title="Partner paid vs. unpaid balances"
            sub="Money paid out, sitting in wallets, and pending work per category"
          />
          <div className="h-60">
            {!moneyEmpty ? (
              <ResponsiveContainer>
                <BarChart data={moneyBars} margin={{ left: 0, right: 5, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" stroke="#cbd5e1" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => short(v).replace('₦', '')}
                  />
                  <Tooltip content={<Tip money />} cursor={{ fill: 'rgba(148,163,184,.06)' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Paid" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={24} />
                  <Bar dataKey="In wallet" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={24} />
                  <Bar dataKey="Pending work" fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty text="No partner payouts or wallet balances recorded yet." />
            )}
          </div>
        </Card>
      </div>

      {/* SECTION 8: REGISTERED AGENTS LIST & VERIFICATION QUEUE */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <CardHead
            icon={UserCheck}
            title="Registered agents list"
            sub="Latest registered & active agents"
            right={
              <Link to="/superbase/staff-partners" className="text-xs font-bold text-amber-400 hover:underline">
                All agents →
              </Link>
            }
          />
          {d.recentAgents.length ? (
            <ul className="divide-y divide-slate-800/60">
              {d.recentAgents.map((p) => (
                <li key={p.id ?? p._id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-white">{p.partnerName}</p>
                    <p className="truncate text-xs text-slate-400">{p.email} · {p.phone || 'No phone'}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
                      p.accountStatus === 'ACTIVE'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                        : 'border-rose-500/30 bg-rose-500/10 text-rose-400'
                    }`}
                  >
                    {p.accountStatus || 'Unknown'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="No registered agents found." />
          )}
        </Card>

        <Card className="p-6">
          <CardHead
            icon={Clock}
            title="Partners awaiting verification"
            sub="External partners needing KYC & license review"
            right={
              <Link to="/superbase/staff-partners" className="text-xs font-bold text-amber-400 hover:underline">
                Review queue →
              </Link>
            }
          />
          {d.queue.length ? (
            <ul className="divide-y divide-slate-800/60">
              {d.queue.map((p) => (
                <li key={p.id ?? p._id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-white">{p.partnerName}</p>
                    <p className="truncate text-xs text-slate-400">
                      {p.partnerCategory} · {p.licenseOrId || p.cacNumber || 'Pending credential review'}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-400">
                    Pending
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="All external partners are verified." />
          )}
        </Card>
      </div>

      {/* SECTION 9: ACTIVE CAUTION ESCROWS & PENDING PAYOUTS */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-6">
          <CardHead icon={Home} title="Active caution escrows" sub="Synced from registered user cautionEscrows" />
          {d.activeRents.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500">
                    <th className="px-2 py-2.5 font-semibold">Tenant / Property</th>
                    <th className="px-2 py-2.5 font-semibold">Status</th>
                    <th className="px-2 py-2.5 text-right font-semibold">Caution held</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {d.activeRents.slice(0, 6).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-950/60">
                      <td className="px-2 py-3">
                        <p className="font-bold text-white">{r.tenant}</p>
                        <p className="text-[11px] text-slate-400 truncate max-w-[200px]">{r.property}</p>
                      </td>
                      <td className="px-2 py-3">
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                          {r.status}
                        </span>
                      </td>
                      <td className="px-2 py-3 text-right font-bold tabular-nums text-white">{naira(r.caution)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty text="No active user caution escrows held right now." />
          )}
        </Card>

        <Card className="p-6 lg:col-span-6">
          <CardHead
            icon={CreditCard}
            title="Pending partner payouts"
            sub="Outstanding work balances & Payment Operations queue"
            right={
              <a
                href="/payment-portal"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-slate-800 px-3 py-1.5 text-xs font-bold text-amber-400 transition hover:bg-slate-700"
              >
                Payment portal <ExternalLink className="h-3.5 w-3.5" />
              </a>
            }
          />
          {d.pendingPayoutRows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500">
                    <th className="px-2 py-2.5 font-semibold">Beneficiary</th>
                    <th className="px-2 py-2.5 font-semibold">Amount</th>
                    <th className="px-2 py-2.5 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {d.pendingPayoutRows.slice(0, 6).map((p) => (
                    <tr key={p.id} className="hover:bg-slate-950/60">
                      <td className="px-2 py-3">
                        <p className="font-bold text-white">{p.who}</p>
                        <p className="text-[11px] text-slate-400">{p.id} · {p.cat}</p>
                      </td>
                      <td className="px-2 py-3 font-extrabold tabular-nums text-white">{naira(p.amt)}</td>
                      <td className="px-2 py-3 text-right">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-amber-400">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty text="No pending partner payouts queued right now." />
          )}
        </Card>
      </div>
    </div>
  );
}