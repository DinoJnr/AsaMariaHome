import { Property } from "../../models/agent/Property.model.js";

// Helper: verify the logged-in user owns the property containing this inspection
const isPropertyOwner = (property, userId) => {
  return String(property.agent) === String(userId);
};

// 1. USER: Push an inspection request directly into property.inspections
export const requestInspection = async (req, res) => {
  try {
    const { propertyId, inquiryType, message } = req.body;
    const clientId = req.user._id;

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ success: false, message: "Property not found." });
    }

    const newInspection = {
      client: clientId,
      inquiryType: inquiryType || "Physical Inspection",
      message: message || "",
    };

    property.inspections.push(newInspection);
    property.leads = property.inspections.length;
    await property.save();

    return res.status(201).json({
      success: true,
      message: "Inspection request submitted successfully.",
      data: property.inspections[property.inspections.length - 1],
    });
  } catch (error) {
    console.error("Request Inspection Error:", error);
    return res.status(500).json({ success: false, message: "Failed to submit inspection request." });
  }
};

// 2. AGENT: Retrieve and flatten inspections across all agent properties
export const getAgentInspections = async (req, res) => {
  try {
    const agentId = req.user._id;

    const properties = await Property.find({ agent: agentId })
      .populate("inspections.client", "name email phone avatar")
      .select("title price location images image formattedPrice inspections");

    const allLeads = [];
    properties.forEach((prop) => {
      prop.inspections.forEach((insp) => {
        allLeads.push({
          _id: insp._id,
          inspectionId: insp.inspectionId || `INSP-${insp._id.toString().slice(-4)}`,
          client: insp.client,
          inquiryType: insp.inquiryType,
          message: insp.message,
          status: insp.status,
          createdAt: insp.createdAt,
          property: {
            _id: prop._id,
            title: prop.title,
            price: prop.price,
            images: prop.images,
          },
        });
      });
    });

    allLeads.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res.status(200).json({
      success: true,
      data: allLeads,
    });
  } catch (error) {
    console.error("Get Agent Inspections Error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch inspection requests." });
  }
};

// 3. AGENT: Update subdocument status (owner-only)
export const updateInspectionStatus = async (req, res) => {
  try {
    const { inspectionId } = req.params;
    const { status, notes } = req.body;

    const property = await Property.findOne({ "inspections._id": inspectionId });
    if (!property) {
      return res.status(404).json({ success: false, message: "Inspection not found." });
    }

    if (!isPropertyOwner(property, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you can only update inspections for your own properties.",
      });
    }

    const inspection = property.inspections.id(inspectionId);
    if (status) inspection.status = status;
    if (notes !== undefined) inspection.notes = notes;

    await property.save();

    return res.status(200).json({
      success: true,
      message: "Status updated.",
      data: inspection,
    });
  } catch (error) {
    console.error("Update Inspection Error:", error);
    return res.status(500).json({ success: false, message: "Failed to update status." });
  }
};

// 4. AGENT: Reply to subdocument inspection (owner-only)
export const replyToInspection = async (req, res) => {
  try {
    const { inspectionId } = req.params;
    const { message } = req.body;

    const property = await Property.findOne({ "inspections._id": inspectionId });
    if (!property) {
      return res.status(404).json({ success: false, message: "Inspection not found." });
    }

    if (!isPropertyOwner(property, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you can only reply to inspections for your own properties.",
      });
    }

    const inspection = property.inspections.id(inspectionId);
    inspection.replies.push({
      sender: req.user._id,
      message,
    });

    if (inspection.status === "New") {
      inspection.status = "In Progress";
    }

    await property.save();

    return res.status(200).json({
      success: true,
      message: "Reply sent.",
      data: inspection,
    });
  } catch (error) {
    console.error("Reply Inspection Error:", error);
    return res.status(500).json({ success: false, message: "Failed to send reply." });
  }
};