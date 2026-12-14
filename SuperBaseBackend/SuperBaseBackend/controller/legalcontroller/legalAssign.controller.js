// ADMIN side: Assign Legal Agents page.
import mongoose from "mongoose";
import Activity from "../../models/user/Activity.model.js";
import { Directive } from "../../models/legalmodel/Directive.model.js";
import { LegalCounsel } from "../../models/auth/LegalCounsel.model.js";
import { HttpError } from "../../utils/error.js";
import { computeFeeSplit } from "../../utils/fees.js";
import { makeDirectiveId } from "../../utils/format.js";
import { sendMail } from "../../utils/mailer.js";

const OPEN_STATUSES = ["PENDING_ACCEPTANCE", "IN_PROGRESS"];
const isId = (v) => mongoose.isValidObjectId(v);

const orderCategory = (a) =>
  a.kind === "Short-Let" ? "Short-Let" : a.kind === "Purchase" ? "Buy" : "Rent";

// Activity -> the "order" shape the Assign page renders.
const toOrder = (a) => ({
  id: String(a._id),
  activityId: a.activityId,
  clientName: a.user?.name || "",
  clientPhone: a.user?.phone || "",
  propertyTitle: a.title,
  propertyLocation: a.location || "",
  category: orderCategory(a),
  amountPaid: a.totalPaid || a.propertyPrice || 0,
  datePaid: a.createdAt,
  status: a.assignmentStatus === "Assigned" ? "assigned" : "pending",
  assignedPractitionerId: a.lawyer?.counsel ? String(a.lawyer.counsel) : null,
  assignedDate: a.legalAssignedAt
    ? new Date(a.legalAssignedAt).toISOString().split("T")[0]
    : null,
  negotiation: {
    status: a.negotiation?.status || "not_started",
    agreedRate: a.negotiation?.agreedRate ?? null,
  },
});

// GET /legal-assign/requests?status=Pending|Assigned
export const getLegalRequests = async (req, res) => {
  const { status } = req.query;
  const filter = { assignmentStatus: { $in: ["Pending", "Assigned"] } };
  if (["Pending", "Assigned"].includes(status))
    filter.assignmentStatus = status;
  const activities = await Activity.find(filter)
    .populate("user", "name phone email")
    .sort({ updatedAt: -1 })
    .lean();
  res.json(activities.map(toOrder));
};

// GET /legal-assign/counsels  (Active + verified, with live activeCases)
export const getLegalCounsels = async (_req, res) => {
  const [counsels, loads] = await Promise.all([
    LegalCounsel.find({ status: "Active", isVerified: true })
      .select("-password")
      .lean(),
    Directive.aggregate([
      { $match: { status: { $in: OPEN_STATUSES } } },
      { $group: { _id: "$counsel", n: { $sum: 1 } } },
    ]),
  ]);
  const loadMap = Object.fromEntries(loads.map((l) => [String(l._id), l.n]));
  res.json(
    counsels.map((c) => ({
      ...c,
      id: String(c._id),
      activeCases: loadMap[String(c._id)] || 0,
    })),
  );
};

// POST /legal-assign/assign
export const assignLegalCounsel = async (req, res) => {
  const {
    activityId,
    counselId,
    totalPercent,
    note = "",
    kind = "DIRECTIVE",
    flatAmount,
    dueDate,
    priority,
    docType,
    titleNumber,
    titleType,
    registryLocation,
  } = req.body;
  if (!isId(activityId) || !isId(counselId))
    throw new HttpError(400, "Invalid activity or counsel.");
  if (!["DIRECTIVE", "TITLE_SEARCH"].includes(kind))
    throw new HttpError(400, "Invalid job type.");

  if (kind === "TITLE_SEARCH" && !(Number(flatAmount) > 0))
    throw new HttpError(400, "A title search needs a flat fee amount.");
  const due = dueDate ? new Date(dueDate) : undefined;
  if (due && Number.isNaN(due.getTime()))
    throw new HttpError(400, "Invalid due date.");

  const counsel = await LegalCounsel.findById(counselId);
  if (!counsel || counsel.status !== "Active" || !counsel.isVerified)
    throw new HttpError(404, "That legal practitioner is not available.");
  if (counsel.availability === "unavailable")
    throw new HttpError(409, "This practitioner is currently unavailable.");
  const activeCases = await Directive.countDocuments({
    counsel: counsel._id,
    status: { $in: OPEN_STATUSES },
  });
  if (activeCases >= counsel.maxCases)
    throw new HttpError(409, "This practitioner is at full capacity.");

  const flat = kind === "TITLE_SEARCH" && Number(flatAmount) > 0;
  const percent = Number(totalPercent ?? counsel.standardRate);
  if (
    !flat &&
    (Number.isNaN(percent) ||
      percent < counsel.minRate ||
      percent > counsel.standardRate)
  ) {
    throw new HttpError(
      400,
      `Rate must be between ${counsel.minRate}% and ${counsel.standardRate}% for this practitioner.`,
    );
  }

  // FIXED: Updated findOneAndUpdate to use returnDocument: 'after'
  const activity = await Activity.findOneAndUpdate(
    { _id: activityId, assignmentStatus: "Pending" },
    {
      $set: {
        assignmentStatus: "Assigned",
        legalAssignedAt: new Date(),
        lawyer: {
          counsel: counsel._id,
          name: counsel.name,
          firm: counsel.firmName,
          phone: counsel.phone,
          email: counsel.email,
        },
        "negotiation.status": "in_progress",
        "negotiation.agreedRate": null,
      },
    },
    { returnDocument: "after" },
  ).populate("user", "name email phone");

  if (!activity)
    throw new HttpError(
      409,
      "This request is no longer waiting for assignment.",
    );

  const propertyValue = activity.propertyPrice || activity.totalPaid || 0;
  const feeOffer = flat
    ? { type: "FLAT", flatAmount: Number(flatAmount) }
    : { type: "PERCENT", ...computeFeeSplit(propertyValue, percent) };

  try {
    let directive;
    for (let attempt = 0; attempt < 3 && !directive; attempt++) {
      try {
        // Inside Directive.create inside assignLegalCounsel:
        directive = await Directive.create({
          directiveId: makeDirectiveId(kind),
          deedNumber: `DEED-${new Date().getFullYear()}-SM-${Math.floor(1000 + Math.random() * 9000)}`,
          surveyPlanNo:
            titleNumber ||
            `SP/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
          kind,
          activity: activity._id,
          counsel: counsel._id,
          assignedBy: req.user?._id || counsel._id,
          title:
            kind === "TITLE_SEARCH"
              ? `Title Search — ${activity.title}`
              : `Legal documentation — ${activity.title}`,
          docType:
            docType ||
            (kind === "TITLE_SEARCH"
              ? "Title Search"
              : activity.kind === "Purchase"
                ? "Deed of Assignment"
                : "Tenancy / Lease Agreement"),
          propertyRef: [activity.title, activity.location]
            .filter(Boolean)
            .join(", "),
          propertyValue,
          clientName: activity.user?.name,
          clientEmail: activity.user?.email,
          clientPhone: activity.user?.phone,
          priority: ["NORMAL", "HIGH", "URGENT"].includes(priority)
            ? priority
            : "NORMAL",
          dueDate: due,
          instructionNote:
            note ||
            "Please prepare the legal documentation for this transaction.",
          minRate: counsel.minRate,
          feeOffer,
          ...(kind === "TITLE_SEARCH"
            ? {
                titleNumber,
                titleType,
                registryLocation,
                outcomeStatus: "PENDING_SEARCH",
              }
            : {}),
        });
      } catch (err) {
        if (err.code !== 11000) throw err; // retry only on directiveId collision
      }
    }
    if (!directive) throw new Error("Could not generate a directive id.");

    activity.directive = directive._id;
    activity.legalFeePercent = flat ? null : percent;
    activity.legalFee = flat ? Number(flatAmount) : feeOffer.totalAmount;
    activity.legalFeeStatus = "Unpaid";
    await activity.save();

    sendMail({
      to: counsel.email,
      toName: counsel.name,
      subject: `New assignment ${directive.directiveId}`,
      text: `You have a new ${kind === "TITLE_SEARCH" ? "title search" : "legal directive"} waiting in your Assigned Directives inbox.\n\n${directive.title}\nFee: ${flat ? `₦${feeOffer.flatAmount.toLocaleString()} flat` : `${percent}% (your share ₦${feeOffer.firmAmount.toLocaleString()})`}`,
    }).catch((e) => console.error("assign mail failed", e.message));

    res.status(201).json({ message: "Counsel assigned.", directive });
  } catch (err) {
    // Roll the activity back so it returns to the pending queue.
    await Activity.updateOne(
      { _id: activity._id },
      {
        $set: {
          assignmentStatus: "Pending",
          legalFeeStatus: "Awaiting Lawyer",
          legalFee: 0,
          legalFeePercent: null,
          "negotiation.status": "not_started",
          lawyer: { counsel: null, name: "", firm: "", phone: "", email: "" },
          directive: null,
        },
        $unset: { legalAssignedAt: "" },
      },
    );
    throw err;
  }
};

// POST /legal-assign/negotiation
export const recordAgreedRate = async (req, res) => {
  const { orderId, status, agreedRate } = req.body;
  if (!isId(orderId)) throw new HttpError(400, "Invalid order.");
  if (status !== "agreed")
    throw new HttpError(400, 'Only status "agreed" is supported.');
  const rate = Number(agreedRate);
  if (Number.isNaN(rate)) throw new HttpError(400, "Enter a valid rate.");

  const activity = await Activity.findById(orderId);
  if (!activity || activity.assignmentStatus !== "Assigned")
    throw new HttpError(404, "No assigned order found.");
  if (activity.legalFeeStatus === "Paid")
    throw new HttpError(409, "The legal fee has already been paid.");

  const directive = await Directive.findOne({
    activity: activity._id,
    status: { $in: OPEN_STATUSES },
  });
  if (!directive) throw new HttpError(404, "No open directive for this order.");
  if (directive.feeOffer?.type === "FLAT")
    throw new HttpError(400, "Flat-fee jobs have no negotiable rate.");

  const counsel = await LegalCounsel.findById(directive.counsel);
  if (!counsel) throw new HttpError(404, "Counsel not found.");
  if (rate < counsel.minRate || rate > counsel.standardRate) {
    throw new HttpError(
      400,
      `Rate must be between ${counsel.minRate}% and ${counsel.standardRate}%.`,
    );
  }

  const split = computeFeeSplit(directive.propertyValue, rate);
  directive.feeOffer = { type: "PERCENT", ...split };
  await directive.save();

  activity.legalFeePercent = rate;
  activity.legalFee = split.totalAmount;
  activity.negotiation = { status: "agreed", agreedRate: rate };
  await activity.save();

  res.json({
    message: "Agreed rate recorded.",
    negotiation: activity.negotiation,
    feeOffer: directive.feeOffer,
  });
};
