// controller/legalcontroller/legalDirective.controller.js
import mongoose from 'mongoose';
import { Directive } from '../../models/legalmodel/Directive.model.js';
import Activity from '../../models/user/Activity.model.js';
import { LegalCounsel } from '../../models/auth/LegalCounsel.model.js';
import { HttpError } from '../../utils/error.js';
import { computeFeeSplit, MIN_LEGAL_PERCENT } from '../../utils/fees.js';
import { formatDate, formatBytes } from '../../utils/format.js';
import { sendMail } from '../../utils/mailer.js';
import { saveBuffer } from '../../services/storage.js';

const STATUSES = ['PENDING_ACCEPTANCE', 'IN_PROGRESS', 'COMPLETED', 'REJECTED'];
const OUTCOMES = ['PENDING_SEARCH', 'VERIFIED_CLEAN', 'ENCUMBERED'];

const present = (doc) => {
  const o = doc.toObject ? doc.toObject() : doc;
  return {
    ...o,
    attachments: (o.attachments || []).map(({ path, ...rest }) => rest),
    dueDate: formatDate(o.dueDate),
    deliveredAt: formatDate(o.deliveredAt),
  };
};

const findOwn = async (req, status) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid job id.');
  const d = await Directive.findOne({ _id: req.params.id, counsel: req.user._id });
  if (!d) throw new HttpError(404, 'Job not found.');
  if (status && d.status !== status) throw new HttpError(409, `This job is ${d.status.replace(/_/g, ' ').toLowerCase()}.`);
  return d;
};

// GET /legal/directives?status=IN_PROGRESS,COMPLETED&kind=TITLE_SEARCH
export const listDirectives = async (req, res) => {
  const filter = { counsel: req.user._id };
  if (req.query.status) {
    const wanted = String(req.query.status).split(',').map((s) => s.trim()).filter((s) => STATUSES.includes(s));
    if (wanted.length) filter.status = { $in: wanted };
  }
  if (['DIRECTIVE', 'TITLE_SEARCH'].includes(req.query.kind)) filter.kind = req.query.kind;
  const items = await Directive.find(filter).sort({ createdAt: -1 });
  res.json(items.map(present));
};

// PATCH /legal/directives/:id/accept
export const acceptDirective = async (req, res) => {
  const d = await Directive.findOneAndUpdate(
    { _id: req.params.id, counsel: req.user._id, status: 'PENDING_ACCEPTANCE' },
    { $set: { status: 'IN_PROGRESS', acceptedAt: new Date() } },
    { new: true }
  );
  if (!d) throw new HttpError(409, 'This job is no longer waiting for your response.');
  res.json({ message: 'Accepted.', directive: present(d) });
};

// PATCH /legal/directives/:id/reject  { reason }
export const rejectDirective = async (req, res) => {
  // A client can pay the legal fee as soon as the lawyer is assigned. Once money has moved,
  // the job cannot be rejected (it would wipe the paid fee from the activity).
  const pending = await findOwn(req, 'PENDING_ACCEPTANCE');
  const paid = await Activity.exists({ _id: pending.activity, legalFeeStatus: 'Paid' });
  if (paid) throw new HttpError(409, 'The client has already paid the legal fee, so this job can no longer be rejected.');

  const d = await Directive.findOneAndUpdate(
    { _id: pending._id, counsel: req.user._id, status: 'PENDING_ACCEPTANCE' },
    { $set: { status: 'REJECTED', rejectedAt: new Date(), rejectionReason: String(req.body.reason || '').slice(0, 500) } },
    { new: true }
  );
  if (!d) throw new HttpError(409, 'This job is no longer waiting for your response.');

  // Back to the admin's pending queue for reassignment (only if still unpaid).
  await Activity.updateOne(
    { _id: d.activity, legalFeeStatus: { $ne: 'Paid' } },
    {
      $set: {
        assignmentStatus: 'Pending',
        legalFeeStatus: 'Awaiting Lawyer',
        legalFee: 0,
        legalFeePercent: null,
        'negotiation.status': 'not_started',
        'negotiation.agreedRate': null,
        lawyer: { counsel: null, name: '', firm: '', phone: '', email: '' },
        directive: null,
      },
      $unset: { legalAssignedAt: '' },
    }
  );
  res.json({ message: 'Declined. The job will be reassigned.' });
};

// PATCH /legal/directives/:id/fee  { totalPercent }
export const adjustDirectiveFee = async (req, res) => {
  const d = await findOwn(req, 'IN_PROGRESS');
  if (d.feeOffer?.type === 'FLAT') throw new HttpError(400, 'Flat-fee jobs cannot be re-rated.');

  const pct = Number(req.body.totalPercent);
  const current = d.feeOffer.totalPercent;
  const floor = Math.max(d.minRate ?? MIN_LEGAL_PERCENT, MIN_LEGAL_PERCENT);
  if (Number.isNaN(pct) || pct >= current || pct < floor) {
    throw new HttpError(400, `Enter a rate below ${current}% and at least ${floor}%.`);
  }

  const activity = await Activity.findById(d.activity);
  if (activity?.legalFeeStatus === 'Paid') throw new HttpError(409, 'The client has already paid this fee.');

  const split = computeFeeSplit(d.propertyValue, pct);
  d.feeOffer = { type: 'PERCENT', ...split };
  await d.save();

  if (activity) {
    activity.legalFeePercent = pct;
    activity.legalFee = split.totalAmount;
    activity.negotiation = { status: 'agreed', agreedRate: pct };
    await activity.save();
  }
  res.json({ message: 'Rate lowered.', directive: present(d) });
};

// POST /legal/directives/:id/documents
export const uploadDocument = async (req, res) => {
  if (!req.file) throw new HttpError(400, 'No file received.');
  const d = await findOwn(req, 'IN_PROGRESS');
  const saved = await saveBuffer(req.file);
  d.attachments.push({
    name: req.file.originalname,
    size: formatBytes(req.file.size),
    url: saved.url,
    path: saved.path,
    source: 'COUNSEL',
  });
  await d.save();
  res.json({ message: 'Uploaded.', directive: present(d) });
};

// PATCH /legal/directives/:id/findings
export const saveTitleFindings = async (req, res) => {
  const d = await findOwn(req, 'IN_PROGRESS');
  if (d.kind !== 'TITLE_SEARCH') throw new HttpError(400, 'Findings only apply to title searches.');
  const { outcomeStatus, findings = {}, searchNotes = '' } = req.body;
  if (!OUTCOMES.includes(outcomeStatus)) throw new HttpError(400, 'Invalid outcome.');

  for (const key of ['registeredOwner', 'governorConsentStatus', 'encumbrances', 'courtCaveats']) {
    d.findings[key] = String(findings[key] ?? '').slice(0, 2000);
  }
  d.searchNotes = String(searchNotes).slice(0, 5000);
  d.outcomeStatus = outcomeStatus;
  d.riskLevel = outcomeStatus === 'ENCUMBERED' ? 'HIGH' : outcomeStatus === 'VERIFIED_CLEAN' ? 'LOW' : undefined;
  await d.save();
  res.json({ message: 'Saved.', directive: present(d) });
};

// POST /legal/directives/:id/complete
export const completeDirective = async (req, res) => {
  const d = await findOwn(req, 'IN_PROGRESS');
  const { recipientEmail, recipientName, subject, messageBody } = req.body;
  if (!/^\S+@\S+\.\S+$/.test(recipientEmail || '') || !subject || !messageBody) {
    throw new HttpError(400, 'Recipient email, subject and message are required.');
  }
  if (!d.attachments.length) {
    throw new HttpError(400, 'Upload the finished document before sending.');
  }
  if (d.kind === 'TITLE_SEARCH' && (!d.outcomeStatus || d.outcomeStatus === 'PENDING_SEARCH')) {
    throw new HttpError(400, 'Record the title search outcome before sending.');
  }

  const attachments = d.attachments
    .map((a) => ({
      filename: a.name,
      path: a.path || a.url,
    }))
    .filter((a) => a.path);

  if (!attachments.length) {
    throw new HttpError(400, 'Uploaded document is missing a valid file path or URL.');
  }

  const counsel = await LegalCounsel.findById(req.user._id).select('email name');
  try {
    await sendMail({
      to: recipientEmail,
      toName: recipientName,
      subject,
      text: messageBody,
      replyTo: counsel?.email,
      attachments,
    });
  } catch (err) {
    console.error('completion mail failed:', err);
    throw new HttpError(502, `Mail failed to send: ${err.message}. The job is still open.`);
  }

  const done = await Directive.findOneAndUpdate(
    { _id: d._id, status: 'IN_PROGRESS' },
    { $set: { status: 'COMPLETED', deliveredAt: new Date(), deliveredTo: recipientEmail } },
    { new: true }
  );

  if (done) {
    await LegalCounsel.updateOne({ _id: req.user._id }, { $inc: { completedCases: 1 } });
  }

  res.json({ message: 'Sent and completed.', directive: present(done || d) });
};

// DELETE /legal/directives/:id/documents/:docIndex
export const deleteDocument = async (req, res) => {
  const d = await findOwn(req, 'IN_PROGRESS');
  const index = parseInt(req.params.docIndex, 10);
  if (isNaN(index) || index < 0 || index >= d.attachments.length) {
    throw new HttpError(400, 'Invalid document index.');
  }
  
  d.attachments.splice(index, 1);
  await d.save();
  res.json({ message: 'Document removed.', directive: present(d) });
};