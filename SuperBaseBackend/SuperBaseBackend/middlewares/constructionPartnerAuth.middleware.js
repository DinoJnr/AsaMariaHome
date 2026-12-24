import jwt from 'jsonwebtoken';
import { ConstructionPartner } from '../models/construction/ConstructionPartner.model.js';

export const protectConstructionPartner = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No partner authorization token provided.',
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    let partner = null;
    if (decoded.id) {
      partner = await ConstructionPartner.findById(decoded.id).select('-password');
    }
    if (!partner && decoded.email) {
      partner = await ConstructionPartner.findOne({ email: decoded.email.toLowerCase().trim() }).select('-password');
    }

    if (!partner) {
      return res.status(401).json({
        success: false,
        message: 'Construction partner account not found.',
      });
    }

    if (partner.status === 'SUSPENDED') {
      return res.status(403).json({
        success: false,
        message: 'Partner firm account is suspended.',
      });
    }

    req.user = partner;
    req.partner = partner;
    next();
  } catch (error) {
    const isExpired = error?.name === 'TokenExpiredError';
    return res.status(401).json({
      success: false,
      code: isExpired ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID',
      message: isExpired
        ? 'Partner session expired. Please sign in again.'
        : 'Invalid or expired partner token.',
    });
  }
};