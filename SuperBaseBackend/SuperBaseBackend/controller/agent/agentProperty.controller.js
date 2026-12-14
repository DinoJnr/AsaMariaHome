import { Property } from '../../models/agent/Property.model.js';
import cloudinary from "../../config/db.js";
import streamifier from "streamifier";

const uploadToCloudinary = (fileBuffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "properties" },
      (error, result) => {
        if (result) resolve(result.secure_url);
        else reject(error);
      }
    );
    streamifier.createReadStream(fileBuffer).pipe(stream);
  });
};

/**
 * @desc    Create a new property listing
 * @route   POST /agent/properties
 * @access  Private (Agent)
 */
export const createProperty = async (req, res) => {
  try {
    const {
      title,
      category,
      listingType,
      location,
      state,
      city,
      price,
      agencyFeePercentage,
      commissionRate,
      description,
      bedrooms,
      bathrooms,
      furnishing,
      spaceSqFt,
      floors,
      parkingSpaces,
      plotSize,
      titleDocument,
      features,
    } = req.body;

    if (!req.user?._id) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, missing agent identity',
      });
    }

    let parsedFeatures = [];
    if (features) {
      try {
        parsedFeatures = typeof features === 'string' ? JSON.parse(features) : features;
      } catch (err) {
        parsedFeatures = Array.isArray(features) ? features : [];
      }
    }

    let imageUrls = [];
    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map((file) => uploadToCloudinary(file.buffer));
      imageUrls = await Promise.all(uploadPromises);
    }

    // Capture incoming rate from either field name
    const rawInput = agencyFeePercentage ?? commissionRate;
    const rateToSave = rawInput !== undefined && rawInput !== "" ? Math.min(Math.max(Number(rawInput), 0), 9) : 9;

    const property = await Property.create({
      agent: req.user._id,
      title,
      category,
      listingType: listingType || "Sale",
      location,
      state,
      city,
      price: Number(price),
      agencyFeePercentage: rateToSave, // Saved explicitly
      description,
      bedrooms: bedrooms ? Number(bedrooms) : 3,
      bathrooms: bathrooms ? Number(bathrooms) : 3,
      furnishing,
      spaceSqFt: spaceSqFt ? Number(spaceSqFt) : undefined,
      floors: floors ? Number(floors) : undefined,
      parkingSpaces: parkingSpaces ? Number(parkingSpaces) : undefined,
      plotSize,
      titleDocument,
      features: parsedFeatures,
      images: imageUrls,
    });

    return res.status(201).json({
      success: true,
      message: 'Property created successfully',
      data: property,
    });
  } catch (error) {
    console.error('CREATE PROPERTY ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error creating property',
    });
  }
};
/**
 * @desc    Get all properties created by logged-in agent
 * @route   GET /agent/properties
 * @access  Private (Agent)
 */
export const getAgentProperties = async (req, res) => {
  try {
    const properties = await Property.find({ agent: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, count: properties.length, data: properties });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

/**
 * @desc    Get single property details
 * @route   GET /agent/properties/:id
 * @access  Private (Agent)
 */
export const getAgentPropertyById = async (req, res) => {
  try {
    const property = await Property.findOne({
      _id: req.params.id,
      agent: req.user._id,
    });

    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    return res.status(200).json({ success: true, data: property });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * @desc    Update a property
 * @route   PUT /agent/properties/:id
 * @access  Private (Agent)
 */
export const updateProperty = async (req, res) => {
  try {
    const ALLOWED_FIELDS = [
      'title',
      'category',
      'listingType',
      'location',
      'state',
      'city',
      'price',
      'agencyFeePercentage',
      'commissionRate',
      'description',
      'bedrooms',
      'bathrooms',
      'furnishing',
      'spaceSqFt',
      'floors',
      'parkingSpaces',
      'plotSize',
      'titleDocument',
      'features',
      'images',
      'isAvailable',
    ];

    const updatePayload = {};
    for (const key of ALLOWED_FIELDS) {
      if (req.body[key] !== undefined) {
        updatePayload[key] = req.body[key];
      }
    }

    if (updatePayload.agencyFeePercentage !== undefined || updatePayload.commissionRate !== undefined) {
      const incomingRate = updatePayload.agencyFeePercentage ?? updatePayload.commissionRate;
      updatePayload.agencyFeePercentage = Math.min(Math.max(Number(incomingRate), 0), 9);
      delete updatePayload.commissionRate;
    }

    if (updatePayload.price !== undefined) updatePayload.price = Number(updatePayload.price);
    if (updatePayload.bedrooms !== undefined) updatePayload.bedrooms = Number(updatePayload.bedrooms);
    if (updatePayload.bathrooms !== undefined) updatePayload.bathrooms = Number(updatePayload.bathrooms);
    if (updatePayload.spaceSqFt !== undefined) updatePayload.spaceSqFt = Number(updatePayload.spaceSqFt);
    if (updatePayload.floors !== undefined) updatePayload.floors = Number(updatePayload.floors);
    if (updatePayload.parkingSpaces !== undefined) updatePayload.parkingSpaces = Number(updatePayload.parkingSpaces);

    const property = await Property.findOneAndUpdate(
      { _id: req.params.id, agent: req.user._id },
      { $set: updatePayload },
      { new: true, runValidators: true }
    );

    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Property updated successfully',
      data: property,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
/**
 * @desc    Delete a property
 * @route   DELETE /agent/properties/:id
 * @access  Private (Agent)
 */
export const deleteProperty = async (req, res) => {
  try {
    const property = await Property.findOneAndDelete({
      _id: req.params.id,
      agent: req.user._id,
    });

    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Property deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};