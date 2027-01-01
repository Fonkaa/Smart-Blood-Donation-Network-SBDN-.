import pool from '../config/db.js';

// Shared role-based authorization middleware (use after verifyToken).
export const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied. You are not allowed to perform this action.' });
  }
  next();
};

// Ensures a hospital account has been verified by an administrator before
// broadcasting emergency requests or executing inter-hospital stock transfers.
export const requireVerifiedHospital = async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT is_verified FROM users WHERE id = $1 AND role = $2',
      [req.user.id, 'hospital']
    );
    const hospital = result.rows[0];
    if (!hospital) {
      return res.status(404).json({ error: 'Hospital account not found.' });
    }
    if (hospital.is_verified !== true) {
      return res.status(403).json({
        error: 'Your hospital license is pending administrator verification. Please wait for approval before performing this action.',
      });
    }
    next();
  } catch (err) {
    console.error('Hospital verification guard error:', err);
    res.status(500).json({ error: 'Failed to verify hospital status.' });
  }
};
