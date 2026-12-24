import bcrypt from 'bcryptjs';
import { Workforce } from '../../models/auth/Workforce.model.js';
import { PartnerFinanceWallet } from '../../models/finance/FinanceLedger.model.js';

/**
 * PATCH /maintenance-profile/pin
 * Set or change the artisan's 4-digit transaction PIN.
 */
export const updateWorkforcePin = async (req, res, next) => {
  try {
    const workerId = req.user._id;
    const { pin, currentPin } = req.body;

    if (!pin || !/^\d{4}$/.test(String(pin))) {
      return res.status(400).json({
        success: false,
        message: 'PIN must be exactly 4 digits.',
      });
    }

    const worker = await Workforce.findById(workerId).select('+transactionPin');
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Artisan not found.' });
    }

    if (worker.transactionPin) {
      if (!currentPin) {
        return res.status(400).json({
          success: false,
          message: 'Current transaction PIN is required.',
        });
      }
      const isMatch = await bcrypt.compare(String(currentPin), worker.transactionPin);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Current transaction PIN is incorrect.',
        });
      }
    }

    const salt = await bcrypt.genSalt(10);
    worker.transactionPin = await bcrypt.hash(String(pin), salt);
    await worker.save();

    return res.status(200).json({
      success: true,
      message: 'Transaction PIN updated successfully.',
      hasPin: true,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /maintenance-profile/bank-accounts
 * Add a settlement bank account (protected by Transaction PIN).
 */
export const addWorkforceBankAccount = async (req, res, next) => {
  try {
    const workerId = req.user._id;
    const { bankName, accountNumber, accountName, pin } = req.body;

    if (!bankName || !accountNumber || !accountName) {
      return res.status(400).json({
        success: false,
        message: 'Bank name, account number, and account name are required.',
      });
    }

    const worker = await Workforce.findById(workerId).select('+transactionPin');
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Artisan not found.' });
    }

    if (!worker.transactionPin) {
      return res.status(400).json({
        success: false,
        message: 'Please set your transaction PIN first.',
      });
    }

    if (!pin) {
      return res.status(400).json({
        success: false,
        message: 'Transaction PIN is required.',
      });
    }

    const isMatch = await bcrypt.compare(String(pin), worker.transactionPin);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect transaction PIN.',
      });
    }

    const isFirst = !worker.bankAccounts || worker.bankAccounts.length === 0;
    worker.bankAccounts.push({
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      accountName: accountName.trim(),
      isPrimary: isFirst,
    });

    if (isFirst) {
      worker.bankName = bankName.trim();
      worker.accountNumber = accountNumber.trim();
      worker.accountName = accountName.trim();

      await PartnerFinanceWallet.findOneAndUpdate(
        { partnerId: worker._id },
        {
          $set: {
            bankName: bankName.trim(),
            accountNumber: accountNumber.trim(),
            accountName: accountName.trim(),
          },
        }
      );
    }

    await worker.save();

    return res.status(201).json({
      success: true,
      message: 'Settlement bank account added.',
      data: worker.bankAccounts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /maintenance-profile/bank-accounts/:bankId
 * Remove a settlement bank account.
 */
export const removeWorkforceBankAccount = async (req, res, next) => {
  try {
    const workerId = req.user._id;
    const { bankId } = req.params;

    const worker = await Workforce.findById(workerId);
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Artisan not found.' });
    }

    worker.bankAccounts = (worker.bankAccounts || []).filter(
      (acc) => acc._id.toString() !== bankId
    );

    if (worker.bankAccounts.length > 0) {
      const primary = worker.bankAccounts.find((a) => a.isPrimary) || worker.bankAccounts[0];
      primary.isPrimary = true;
      worker.bankName = primary.bankName;
      worker.accountNumber = primary.accountNumber;
      worker.accountName = primary.accountName;
    } else {
      worker.bankName = '';
      worker.accountNumber = '';
      worker.accountName = '';
    }

    await worker.save();

    return res.status(200).json({
      success: true,
      message: 'Settlement bank account removed.',
      data: worker.bankAccounts,
    });
  } catch (error) {
    next(error);
  }
};