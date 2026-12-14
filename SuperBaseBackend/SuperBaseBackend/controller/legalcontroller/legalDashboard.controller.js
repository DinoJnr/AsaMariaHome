import { Directive } from '../../models/legalmodel/Directive.model.js';
import { LegalWithdrawal } from '../../models/legalmodel/LegalWithdrawal.model.js';
import { wrap } from '../../utils/error.js';

// GET /legal/dashboard/overview
export const getLegalDashboardOverview = wrap(async (req, res) => {
  const counselId = req.user._id;

  // Fetch all directives assigned to logged-in legal counsel
  const directives = await Directive.find({ counsel: counselId }).sort({ createdAt: -1 }).lean();

  // 1. Calculate Earned Fees (Completed Directives)
  const completedDirectives = directives.filter((d) => d.status === 'COMPLETED');
  let totalEarnedFees = 0;
  completedDirectives.forEach((d) => {
    if (d.feeOffer?.type === 'FLAT') {
      totalEarnedFees += Number(d.feeOffer.flatAmount || 0);
    } else if (d.feeOffer?.firmAmount) {
      totalEarnedFees += Number(d.feeOffer.firmAmount || 0);
    }
  });

  // Subtract payouts already disbursed
  const withdrawals = await LegalWithdrawal.find({ counsel: counselId, status: 'APPROVED_PAID' }).lean();
  const totalWithdrawn = withdrawals.reduce((acc, w) => acc + Number(w.amount || 0), 0);
  const netEarnedFees = Math.max(0, totalEarnedFees - totalWithdrawn);

  // 2. Escrow Under Supervision (Active directives where property or transaction amount applies)
  const activeDirectives = directives.filter((d) => d.status === 'IN_PROGRESS' || d.status === 'PENDING_ACCEPTANCE');
  let escrowUnderSupervision = 0;
  directives.forEach((d) => {
    if (d.agreedPrice) {
      escrowUnderSupervision += Number(d.agreedPrice || 0);
    }
  });

  // 3. Deeds Pending Approval
  const pendingSignOffs = directives.filter(
    (d) => d.status === 'PENDING_ACCEPTANCE' || d.status === 'IN_PROGRESS'
  ).length;

  // 4. Verified Conveyances (Completed)
  const completedCasesCount = completedDirectives.length;

  // 5. Transform Briefs Queue
  const briefs = directives.map((d) => {
    let badgeClass = 'bg-amber-500/10 text-amber-300 border-amber-500/30';
    let statusText = 'Pending Acceptance';

    if (d.status === 'IN_PROGRESS') {
      badgeClass = 'bg-teal-500/10 text-teal-300 border-teal-500/30';
      statusText = 'In Progress';
    } else if (d.status === 'COMPLETED') {
      badgeClass = 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30';
      statusText = 'Verified & Cleared';
    } else if (d.status === 'REJECTED') {
      badgeClass = 'bg-rose-500/10 text-rose-300 border-rose-500/30';
      statusText = 'Declined';
    }

    let feeText = '₦ 0';
    if (d.feeOffer?.type === 'FLAT') feeText = `₦ ${Number(d.feeOffer.flatAmount || 0).toLocaleString('en-NG')}`;
    else if (d.feeOffer?.firmAmount) feeText = `₦ ${Number(d.feeOffer.firmAmount || 0).toLocaleString('en-NG')}`;

    return {
      id: d.directiveId || d._id,
      mongoId: d._id,
      property: d.title || 'Subject Property',
      client: d.clientName || 'Platform Client',
      type: d.kind === 'VERIFICATION' ? 'Registry Title Search' : 'Conveyancing & Closing',
      legalFee: feeText,
      escrowAmount: d.agreedPrice ? `₦ ${Number(d.agreedPrice).toLocaleString('en-NG')}` : '₦ 0',
      status: d.status,
      badgeClass,
      statusText,
    };
  });

  res.json({
    success: true,
    data: {
      metrics: {
        earnedLegalFees: `₦ ${netEarnedFees.toLocaleString('en-NG')}`,
        escrowUnderSupervision: `₦ ${escrowUnderSupervision.toLocaleString('en-NG')}`,
        pendingSignOffs,
        completedCasesCount,
      },
      briefs,
    },
  });
});