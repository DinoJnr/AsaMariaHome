import { Property } from '../../models/agent/Property.model.js';

// Public-safe agent fields only. Never add email, phone, or password here.
const AGENT_PUBLIC_FIELDS = 'name avatar agencyName rating reviewCount';

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Get all public marketplace properties (filtered & sorted)
 * @route   GET /user/properties
 * @access  Public
 */
export const getPublicProperties = async (req, res) => {
  try {
    const { category, q, state, city, sortBy } = req.query;

    const filter = { isListed: { $ne: false } };

    // Filter by Category
    if (category && category !== 'all') {
      filter.category = String(category);
    }

    // Filter by Location parameters (escaped regex)
    const locationParts = [city, state]
      .filter((val) => typeof val === 'string' && val.trim().length > 0)
      .map((val) => escapeRegex(val.trim()));

    if (locationParts.length > 0) {
      filter.location = new RegExp(locationParts.join('|'), 'i');
    }

    // Search by Title, Description, or Location (escaped regex)
    if (typeof q === 'string' && q.trim().length > 0) {
      const safeQ = escapeRegex(q.trim());
      filter.$or = [
        { title: { $regex: safeQ, $options: 'i' } },
        { description: { $regex: safeQ, $options: 'i' } },
        { location: { $regex: safeQ, $options: 'i' } },
      ];
    }

    // Determine Sort Order
    let sortOptions = { createdAt: -1 };
    if (sortBy === 'price-low') {
      sortOptions = { price: 1 };
    } else if (sortBy === 'price-high') {
      sortOptions = { price: -1 };
    } else if (sortBy === 'featured') {
      sortOptions = { createdAt: -1 };
    }

    const properties = await Property.find(filter)
      .sort(sortOptions)
      .populate('agent', AGENT_PUBLIC_FIELDS);

    return res.status(200).json({
      success: true,
      count: properties.length,
      data: properties,
    });
  } catch (error) {
    console.error('Error fetching public properties:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching marketplace properties',
    });
  }
};

/**
 * @desc    Get a single property by ID
 * @route   GET /user/properties/:id
 * @access  Public
 */
export const getPublicPropertyById = async (req, res) => {
  try {
    const { id } = req.params;
    const property = await Property.findById(id).populate('agent', AGENT_PUBLIC_FIELDS);

    if (!property || property.isListed === false) {
      return res.status(404).json({
        success: false,
        message: 'Property not found or unavailable',
      });
    }

    return res.status(200).json({
      success: true,
      data: property,
    });
  } catch (error) {
    console.error('Error fetching single property:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching property details',
    });
  }
};

export const getPopularLocations = async (req, res) => {
  try {
    const locations = await Property.aggregate([
      { $match: { isListed: { $ne: false } } },
      {
        $group: {
          _id: '$location',
          count: { $sum: 1 },
          sampleDoc: { $first: '$$ROOT' },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]);

    return res.status(200).json({ success: true, data: locations });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error fetching popular locations' });
  }
};

// Get Popular/Featured Properties
export const getPopularProperties = async (req, res) => {
  try {
    const properties = await Property.find({ isListed: { $ne: false } })
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('agent', AGENT_PUBLIC_FIELDS);

    return res.status(200).json({ success: true, data: properties });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error fetching featured properties' });
  }
};