// import bcrypt from 'bcryptjs';
// import jwt from 'jsonwebtoken';
// import { SuperBaseWorker } from '../../models/superbaseadmin/SuperBaseWorker.model.js';

// /**
//  * Login Provisioned Staff Member
//  * Endpoint: POST /superbase/access/staff-login
//  */
// export const loginStaffWorker = async (req, res) => {
//   try {
//     const { email, companyEmail, password, portalId } = req.body || {};
//     const targetEmail = (companyEmail || email || '').toLowerCase().trim();

//     console.log('--- Incoming Staff Login Request ---');
//     console.log('Target Email:', targetEmail);
//     console.log('Portal Requested:', portalId);

//     // 1. Validation
//     if (!targetEmail || !password) {
//       return res.status(400).json({ 
//         success: false, 
//         message: 'Company email and password are required.' 
//       });
//     }

//     // 2. Query MongoDB
//     const worker = await SuperBaseWorker.findOne({ companyEmail: targetEmail });
//     if (!worker) {
//       return res.status(400).json({ 
//         success: false, 
//         message: `No provisioned account found for ${targetEmail}. Please check SuperBase Admin.` 
//       });
//     }

//     // 3. Verify Account Status
//     if (worker.accountStatus === 'SUSPENDED') {
//       return res.status(403).json({ 
//         success: false, 
//         message: 'Account suspended. Contact SuperBase Administrator.' 
//       });
//     }

//     // 4. Verify Passcode
//     const isMatch = await bcrypt.compare(password, worker.password);
//     if (!isMatch) {
//       return res.status(400).json({ 
//         success: false, 
//         message: 'Invalid staff credentials.' 
//       });
//     }

//     // 5. Check Portal Access Permission
//     if (portalId && !worker.hasAllAccess) {
//       const isAllowed = worker.allowedPortals && worker.allowedPortals.includes(portalId);
//       if (!isAllowed) {
//         return res.status(403).json({
//           success: false,
//           message: `Access Denied: You are not authorized for the ${portalId} portal.`,
//         });
//       }
//     }

//     // 6. Sign Token
//     const token = jwt.sign(
//       { 
//         id: worker._id, 
//         email: worker.companyEmail, 
//         role: 'STAFF', 
//         allowedPortals: worker.allowedPortals,
//         hasAllAccess: worker.hasAllAccess 
//       },
//       process.env.JWT_SECRET,
//       { expiresIn: '7d' }
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Staff authentication successful.',
//       token,
//       user: {
//         id: worker._id,
//         fullName: worker.fullName,
//         companyEmail: worker.companyEmail,
//         allowedPortals: worker.allowedPortals,
//         hasAllAccess: worker.hasAllAccess,
//         accountStatus: worker.accountStatus,
//         role: 'STAFF',
//       },
//     });
//   } catch (error) {
//     console.error('Staff Login Controller Error:', error);
//     return res.status(500).json({ 
//       success: false, 
//       message: 'Server error during staff authentication.', 
//       error: error.message 
//     });
//   }
// };



import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { SuperBaseWorker } from '../../models/superbaseadmin/SuperBaseWorker.model.js';

/**
 * Login Provisioned Staff Member
 * Endpoint: POST /superbase/access/staff-login
 */
export const loginStaffWorker = async (req, res) => {
  try {
    const { email, companyEmail, password, portalId } = req.body || {};
    const targetEmail = (companyEmail || email || '').toLowerCase().trim();

    if (!targetEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'Company email and password are required.',
      });
    }

    const worker = await SuperBaseWorker.findOne({ companyEmail: targetEmail });
    if (!worker) {
      return res.status(400).json({
        success: false,
        message: 'Invalid staff credentials.',
      });
    }

    if (worker.accountStatus === 'SUSPENDED') {
      return res.status(403).json({
        success: false,
        message: 'Account suspended. Contact SuperBase Administrator.',
      });
    }

    const isMatch = await bcrypt.compare(password, worker.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Invalid staff credentials.',
      });
    }

    if (portalId && !worker.hasAllAccess) {
      const isAllowed = worker.allowedPortals && worker.allowedPortals.includes(portalId);
      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          message: `Access Denied: You are not authorized for the ${portalId} portal.`,
        });
      }
    }

    const token = jwt.sign(
      {
        id: worker._id,
        email: worker.companyEmail,
        role: 'STAFF',
        accountType: 'SUPER_BASE_WORKER',
        allowedPortals: worker.allowedPortals,
        hasAllAccess: worker.hasAllAccess,
      },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    return res.status(200).json({
      success: true,
      message: 'Staff authentication successful.',
      token,
      user: {
        id: worker._id,
        fullName: worker.fullName,
        companyEmail: worker.companyEmail,
        allowedPortals: worker.allowedPortals,
        hasAllAccess: worker.hasAllAccess,
        accountStatus: worker.accountStatus,
        role: 'STAFF',
      },
    });
  } catch (error) {
    console.error('Staff Login Controller Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during staff authentication.',
    });
  }
};