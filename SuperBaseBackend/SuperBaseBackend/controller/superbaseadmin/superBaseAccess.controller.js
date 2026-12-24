import bcrypt from 'bcryptjs';
import { SuperBaseWorker } from '../../models/superbaseadmin/SuperBaseWorker.model.js';

// Get All Provisioned Staff
export const getAllWorkers = async (req, res) => {
  try {
    const workers = await SuperBaseWorker.find()
      .select('-password +transactionPin')
      .sort({ createdAt: -1 });

    const formatted = workers.map((w) => {
      const obj = w.toObject();
      obj.hasPin = Boolean(obj.transactionPin);
      delete obj.transactionPin;
      return obj;
    });

    return res.status(200).json(formatted);
  } catch (error) {
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

// Provision New Staff Account
export const registerWorker = async (req, res) => {
  try {
    const {
      fullName,
      companyEmail,
      password,
      transactionPin,
      allowedPortals,
      hasAllAccess,
    } = req.body;

    if (!fullName || !companyEmail || !password) {
      return res
        .status(400)
        .json({ message: 'Full name, company email, and password are required.' });
    }

    if (!allowedPortals || allowedPortals.length === 0) {
      return res.status(400).json({ message: 'Please assign access to at least one portal.' });
    }

    if (transactionPin && !/^\d{4}$/.test(String(transactionPin))) {
      return res.status(400).json({ message: 'Transaction PIN must be exactly 4 digits.' });
    }

    const existingWorker = await SuperBaseWorker.findOne({ companyEmail });
    if (existingWorker) {
      return res
        .status(400)
        .json({ message: 'An account with this company email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const hashedPin = transactionPin
      ? await bcrypt.hash(String(transactionPin), salt)
      : null;

    const newWorker = await SuperBaseWorker.create({
      fullName,
      companyEmail,
      password: hashedPassword,
      transactionPin: hashedPin,
      allowedPortals,
      hasAllAccess: !!hasAllAccess,
      accountStatus: 'ACTIVE',
    });

    return res.status(201).json({
      message: 'Staff account provisioned successfully.',
      worker: {
        id: newWorker._id,
        fullName: newWorker.fullName,
        companyEmail: newWorker.companyEmail,
        allowedPortals: newWorker.allowedPortals,
        hasAllAccess: newWorker.hasAllAccess,
        accountStatus: newWorker.accountStatus,
        hasPin: Boolean(hashedPin),
        createdAt: newWorker.createdAt,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

// Update Existing Staff Access Permissions & Optional Transaction PIN
export const updateWorkerAccess = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      fullName,
      companyEmail,
      password,
      transactionPin,
      allowedPortals,
      hasAllAccess,
    } = req.body;

    const worker = await SuperBaseWorker.findById(id).select('+transactionPin');
    if (!worker) {
      return res.status(404).json({ message: 'Staff account not found.' });
    }

    if (fullName) worker.fullName = fullName;
    if (companyEmail) worker.companyEmail = companyEmail;
    if (allowedPortals) worker.allowedPortals = allowedPortals;
    if (hasAllAccess !== undefined) worker.hasAllAccess = hasAllAccess;

    if (password && password.trim() !== '') {
      const salt = await bcrypt.genSalt(10);
      worker.password = await bcrypt.hash(password, salt);
    }

    if (transactionPin && String(transactionPin).trim() !== '') {
      if (!/^\d{4}$/.test(String(transactionPin))) {
        return res.status(400).json({ message: 'Transaction PIN must be exactly 4 digits.' });
      }
      const salt = await bcrypt.genSalt(10);
      worker.transactionPin = await bcrypt.hash(String(transactionPin), salt);
    }

    await worker.save();

    const workerObj = worker.toObject();
    workerObj.hasPin = Boolean(worker.transactionPin);
    delete workerObj.password;
    delete workerObj.transactionPin;

    return res.status(200).json({
      message: 'Staff account access updated successfully.',
      worker: workerObj,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

// Toggle Suspend / Reactivate Status
export const toggleWorkerStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const worker = await SuperBaseWorker.findById(id);

    if (!worker) {
      return res.status(404).json({ message: 'Staff account not found.' });
    }

    worker.accountStatus = worker.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    await worker.save();

    return res.status(200).json({
      message: `Account status updated to ${worker.accountStatus}`,
      worker,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

// Delete Staff Account Permanently
export const deleteWorker = async (req, res) => {
  try {
    const { id } = req.params;
    const worker = await SuperBaseWorker.findByIdAndDelete(id);

    if (!worker) {
      return res.status(404).json({ message: 'Staff account not found.' });
    }

    return res.status(200).json({ message: 'Staff account deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};
