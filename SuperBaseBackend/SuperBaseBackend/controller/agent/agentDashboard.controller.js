// controller/agent/agentDashboard.controller.js
import mongoose from 'mongoose';
import { Property } from '../../models/agent/Property.model.js';
import Agent from '../../models/auth/Agent.model.js';
import Activity from '../../models/user/Activity.model.js';

const COMMISSION_CATEGORIES = ['Sale Commission', 'Rental Lease Fee'];
const OPEN_INSPECTION = ['New', 'In Progress', 'Scheduled'];

// Adjust if your agent auth middleware stores the agent somewhere else
const getAgentId = (req) => req.agent?._id || req.agent?.id || req.user?._id || req.user?.id;

const sumAmount = (list) => list.reduce((t, x) => t + (Number(x.amount) || 0), 0);
const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

const INSPECTION_STATUS_LABEL = {
  New: 'Action Required',
  'In Progress': 'Pending Reply',
  Scheduled: 'Confirmed',
};

/** @route GET /agentDashboard/overview */
export const getAgentDashboard = async (req, res) => {
  try {
    const agentId = getAgentId(req);
    if (!mongoose.isValidObjectId(agentId)) {
      return res.status(401).json({ success: false, message: 'Not authorised' });
    }

    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [properties, agent] = await Promise.all([
      Property.find({ agent: agentId })
        .select('title location price listingType status isListed views leads images inspections createdAt')
        .populate('inspections.client', 'name')
        .sort({ createdAt: -1 })
        .lean(),
      Agent.findById(agentId).select('transactions').lean(),
    ]);

    // ---- Listings ----
    const activeListings = properties.filter((p) => p.status === 'Active' && p.isListed !== false).length;
    const listedThisMonth = properties.filter((p) => new Date(p.createdAt) >= startOfMonth).length;

    // ---- Leads (inspection requests) ----
    let newLeads = 0;
    let inProgressLeads = 0;
    const upcoming = [];
    for (const p of properties) {
      for (const insp of p.inspections || []) {
        if (insp.status === 'New') newLeads += 1;
        if (insp.status === 'In Progress') inProgressLeads += 1;
        if (OPEN_INSPECTION.includes(insp.status)) {
          const hasDate = insp.preferredDate && insp.preferredDate !== 'Flexible';
          upcoming.push({
            id: String(insp._id || insp.inspectionId),
            client: insp.client?.name || 'Client',
            type: insp.inquiryType || 'Physical Inspection',
            property: p.title,
            time: hasDate ? insp.preferredDate : `Requested ${fmtDate(insp.createdAt)}`,
            status: INSPECTION_STATUS_LABEL[insp.status] || 'Pending Reply',
            createdAt: insp.createdAt,
          });
        }
      }
    }
    upcoming.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // ---- Active escrows (deals paid but not completed) ----
    const propertyIds = properties.map((p) => p._id);
    const openDeals = propertyIds.length
      ? await Activity.find({ property: { $in: propertyIds }, status: { $in: ['In Escrow', 'Active'] } }).select('propertyPrice').lean()
      : [];
    const escrowAmount = openDeals.reduce((t, d) => t + (Number(d.propertyPrice) || 0), 0);

    // ---- Commission earnings ----
    const commissions = (agent?.transactions || []).filter(
      (t) => t.type === 'credit' && t.status === 'Completed' && COMMISSION_CATEGORIES.includes(t.category)
    );
    const commissionYtd = sumAmount(commissions.filter((t) => new Date(t.createdAt) >= startOfYear));

    const trend = [];
    for (let i = 5; i >= 0; i -= 1) {
      const from = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const to = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      trend.push({
        label: from.toLocaleString('en-US', { month: 'short' }),
        total: sumAmount(commissions.filter((t) => new Date(t.createdAt) >= from && new Date(t.createdAt) < to)),
      });
    }
    const thisMonth = trend[5].total;
    const lastMonth = trend[4].total;
    let commissionNote;
    if (lastMonth > 0) {
      const pct = Math.round(((thisMonth - lastMonth) / lastMonth) * 100);
      commissionNote = `${pct >= 0 ? '+' : ''}${pct}% vs last month`;
    } else {
      commissionNote = thisMonth > 0 ? 'First earnings this month' : 'No earnings this month';
    }

    return res.status(200).json({
      success: true,
      data: {
        stats: [
          { key: 'activeListings', name: 'Active Listings', value: activeListings, isMoney: false, note: `+${listedThisMonth} this month` },
          { key: 'pendingLeads', name: 'Pending Leads', value: newLeads + inProgressLeads, isMoney: false, note: newLeads > 0 ? `${newLeads} new` : 'All caught up' },
          { key: 'activeEscrows', name: 'Active Escrows', value: escrowAmount, isMoney: true, note: `${openDeals.length} ${openDeals.length === 1 ? 'deal' : 'deals'} in progress` },
          { key: 'commissionYtd', name: 'Commission YTD', value: commissionYtd, isMoney: true, note: commissionNote },
        ],
        recentProperties: properties.slice(0, 3).map((p) => ({
          id: String(p._id),
          title: p.title,
          location: p.location,
          price: p.price,
          listingType: p.listingType,
          status: p.status,
          views: p.views || 0,
          inquiries: Math.max(p.leads || 0, (p.inspections || []).length),
          image: p.images?.[0] || '',
        })),
        upcomingActivities: upcoming.slice(0, 5).map(({ createdAt, ...rest }) => rest),
        pendingActivityCount: upcoming.length,
        earningsTrend: trend,
      },
    });
  } catch (error) {
    console.error('getAgentDashboard error:', error);
    return res.status(500).json({ success: false, message: 'Could not load dashboard data' });
  }
};
