import pool from '../config/db.js';

// GET DETAILED SYSTEM REPORT & ANALYTICS
export const getSystemReport = async (req, res) => {
  try {
    // 1. Blood group breakdown of emergency requests
    const bloodGroupStats = await pool.query(`
      SELECT blood_group, COUNT(*) as request_count 
      FROM blood_requests 
      GROUP BY blood_group 
      ORDER BY request_count DESC;
    `);

    // 2. Urgency level distribution
    const urgencyStats = await pool.query(`
      SELECT urgency_level, COUNT(*) as count 
      FROM blood_requests 
      GROUP BY urgency_level;
    `);

    // 3. Top responding donors
    const topDonors = await pool.query(`
      SELECT name, email, blood_group, total_donations, reward_points, current_badge 
      FROM users 
      WHERE role = 'donor' 
      ORDER BY total_donations DESC 
      LIMIT 5;
    `);

    // 4. Overall summary counts
    const summary = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM users WHERE role = 'donor') as total_donors,
        (SELECT COUNT(*) FROM users WHERE role = 'hospital') as total_hospitals,
        (SELECT COUNT(*) FROM blood_requests) as total_requests,
        (SELECT COUNT(*) FROM emergency_responses) as total_commitments;
    `);

    res.json({
      summary: summary.rows[0],
      bloodGroupBreakdown: bloodGroupStats.rows,
      urgencyDistribution: urgencyStats.rows,
      topDonors: topDonors.rows,
      generatedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('Error generating report:', err);
    res.status(500).json({ error: 'Failed to generate system report.' });
  }
};