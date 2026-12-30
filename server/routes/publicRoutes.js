import express from 'express';
import pool from '../config/db.js';

const router = express.Router();

// Public: counts only, no personal data.
router.get('/stats', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM users WHERE role = 'donor')    AS "totalDonors",
        (SELECT COUNT(*)::int FROM users WHERE role = 'hospital') AS "totalHospitals",
        (SELECT COUNT(*)::int FROM blood_requests)                AS "totalRequests"
    `);
    res.json(rows[0]);
  } catch (err) {
    console.error('Public stats error:', err);
    res.status(500).json({ error: 'Could not load statistics.' });
  }
});

export default router;