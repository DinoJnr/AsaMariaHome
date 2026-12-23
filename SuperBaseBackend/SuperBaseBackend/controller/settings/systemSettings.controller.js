import bcrypt from 'bcryptjs';
import { BlockList, isIP } from 'node:net';
import { SystemSettings } from '../../models/settings/SystemSettings.model.js';
import { SuperBizAdmin } from '../../models/auth/SuperBizAdmin.model.js'; // check this path

const TIMEOUTS = ['15', '30', '60', '120'];
const FLAGS = ['maintenanceMode', 'blockSubAdminLogins', 'forceMFA'];

const loadSettings = async () =>
  (await SystemSettings.findOne().select('+masterKey')) || SystemSettings.create({});

const publicView = (doc) => {
  const { masterKey, ...rest } = doc.toObject();
  return { ...rest, hasMasterKey: Boolean(masterKey) };
};

const findAdmin = (req) => {
  const id = req.user?._id || req.user?.id;
  return id ? SuperBizAdmin.findById(id).select('role status') : null;
};

const isSuperAdmin = (admin) => admin?.role === 'SUPER_ADMIN' && admin.status === 'ACTIVE';

const clientIp = (req) => String(req.ip || '').replace(/^::ffff:/, '');

// Returns null for an empty list, and throws on a bad entry
function parseIpList(text = '') {
  const lines = String(text).split(/[\n,]/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return null;
  const list = new BlockList();
  for (const line of lines) {
    const [address, prefix, extra] = line.split('/');
    const version = isIP(address);
    const max = version === 4 ? 32 : 128;
    const bits = prefix === undefined ? max : Number(prefix);
    if (!version || extra !== undefined || prefix === '' || !Number.isInteger(bits) || bits < 0 || bits > max) {
      throw new Error(`Invalid IP or CIDR: ${line}`);
    }
    list.addSubnet(address, bits, `ipv${version}`);
  }
  return list;
}

const ipAllowed = (list, ip) => !list || Boolean(isIP(ip) && list.check(ip, `ipv${isIP(ip)}`));

export const getSystemSettings = async (req, res) => {
  try {
    if (!isSuperAdmin(await findAdmin(req))) {
      return res.status(403).json({ message: 'Super Admin access required.' });
    }
    return res.status(200).json(publicView(await loadSettings()));
  } catch (error) {
    console.error('getSystemSettings:', error);
    return res.status(500).json({ message: 'Server error.' });
  }
};

export const updateSystemSettings = async (req, res) => {
  try {
    if (!isSuperAdmin(await findAdmin(req))) {
      return res.status(403).json({ message: 'Super Admin access required.' });
    }

    const body = req.body || {};
    const settings = await loadSettings();

    for (const flag of FLAGS) {
      if (body[flag] === undefined) continue;
      if (typeof body[flag] !== 'boolean') {
        return res.status(400).json({ message: `${flag} must be true or false.` });
      }
      settings[flag] = body[flag];
    }

    if (body.sessionTimeoutMinutes !== undefined) {
      if (!TIMEOUTS.includes(String(body.sessionTimeoutMinutes))) {
        return res.status(400).json({ message: 'Invalid session timeout.' });
      }
      settings.sessionTimeoutMinutes = String(body.sessionTimeoutMinutes);
    }

    if (body.allowedIpList !== undefined) {
      let list;
      try {
        list = parseIpList(body.allowedIpList);
      } catch (e) {
        return res.status(400).json({ message: e.message });
      }
      if (!ipAllowed(list, clientIp(req))) {
        return res.status(400).json({
          message: `Your IP (${clientIp(req)}) is not in this list. Saving it would lock you out.`,
        });
      }
      settings.allowedIpList = String(body.allowedIpList).trim();
    }

    if (body.masterKey) {
      if (String(body.masterKey).length < 10) {
        return res.status(400).json({ message: 'Master key must be at least 10 characters.' });
      }
      settings.masterKey = await bcrypt.hash(String(body.masterKey), 12);
    }

    await settings.save();
    return res.status(200).json({ message: 'Settings saved.', settings: publicView(settings) });
  } catch (error) {
    console.error('updateSystemSettings:', error);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// For the landing gateway screen. 5 tries per IP every 15 minutes.
const attempts = new Map();
export const verifyMasterKey = async (req, res) => {
  try {
    const ip = clientIp(req);
    const now = Date.now();
    let entry = attempts.get(ip);
    if (!entry || now > entry.until) entry = { count: 0, until: now + 15 * 60 * 1000 };
    entry.count += 1;
    attempts.set(ip, entry);
    if (entry.count > 5) {
      return res.status(429).json({ message: 'Too many attempts. Try again later.' });
    }

    const { masterKey: stored } = await loadSettings();
    const key = String(req.body?.masterKey || '');
    const hashed = stored?.startsWith('$2');
    // Plain-text comparison only covers a key saved before this update
    const ok = Boolean(stored && key) && (hashed ? await bcrypt.compare(key, stored) : key === stored);
    if (!ok) return res.status(401).json({ message: 'Invalid master key.' });

    attempts.delete(ip);
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('verifyMasterKey:', error);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// Middleware: place AFTER your auth middleware on protected routes
export const enforceSystemPolicies = async (req, res, next) => {
  try {
    const [settings, admin] = await Promise.all([SystemSettings.findOne().lean(), findAdmin(req)]);
    if (!settings) return next();

    if (admin && !ipAllowed(parseIpList(settings.allowedIpList), clientIp(req))) {
      return res.status(403).json({ message: 'Access from this IP address is not allowed.' });
    }
    if (isSuperAdmin(admin)) return next();
    if (settings.blockSubAdminLogins && admin?.role === 'SUB_ADMIN') {
      return res.status(403).json({ message: 'Sub Admin access is suspended.' });
    }
    if (settings.maintenanceMode) {
      return res.status(503).json({ message: 'The system is under maintenance.' });
    }
    return next();
  } catch (error) {
    console.error('enforceSystemPolicies:', error);
    return res.status(500).json({ message: 'Could not check system policies.' });
  }
};