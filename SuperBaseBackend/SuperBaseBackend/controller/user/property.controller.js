import { Property } from '../../models/agent/Property.model.js'; // ✅ Fixed to named import

// Public-safe agent fields only. Never add email, phone, or password here.
const AGENT_PUBLIC_FIELDS = 'name avatar agencyName rating reviewCount';

/**
 * @desc    Get all public marketplace properties (filtered & sorted)
 * @route   GET /user/properties
 * @access  Public
 */
export const getPublicProperties = async (req, res) => {
  try {
    const { category, q, state, city, price, sortBy } = req.query;

    // Build dynamic query filter
    // Check for properties where isListed is true OR isListed field isn't set yet
    const filter = { isListed: { $ne: false } };

    // Filter by Category
    if (category && category !== 'all') {
      filter.category = category;
    }

    // Filter by Location parameters (matches against location string)
    if (state || city) {
      const locationRegex = new RegExp(`${city || ''}|${state || ''}`, 'i');
      filter.location = locationRegex;
    }

    // Search by Title, Description, or Location
    if (q) {
      filter.$or = [
        { title: { $regex: q,$options: 'i' } },
        { description: { $regex: q,$options: 'i' } },
        { location: { $regex: q,$options: 'i' } },
      ];
    }

    // Determine Sort Order
    let sortOptions = { createdAt: -1 }; // Default: newest first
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
      error: error.message,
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
      error: error.message,
    });
  }
};


export const getPopularLocations = async (req, res) => {
  try {
    const locations = await Property.aggregate([
      { $match: { isListed: { $ne: false } } },
      {
        $group: {
          _id: "$location",
          count: { $sum: 1 },
          sampleDoc: { $first: "$$ROOT" }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 6 }
    ]);

    return res.status(200).json({ success: true, data: locations });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Get Popular/Featured Properties
export const getPopularProperties = async (req, res) => {
  try {
    const properties = await Property.find({ isListed: { $ne: false } })
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('agent', AGENT_PUBLIC_FIELDS);

    return res.status(200).json({ success: true, data: properties });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};