import pool from '../config/db.js';

// GET ADMIN STATISTICS (For Dashboard Cards)
export const getAdminStats = async (req, res) => {
  try {
    const statsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM users WHERE role = 'donor') as "totalDonors",
        (SELECT COUNT(*) FROM users WHERE role = 'hospital') as "totalHospitals",
        (SELECT COUNT(*) FROM blood_requests) as "totalRequests",
        (SELECT COUNT(*) FROM blood_requests WHERE status = 'Active') as "activeRequests",
        (SELECT COALESCE(SUM(total_donations), 0) FROM users WHERE role = 'donor') as "totalDonationsCompleted"
    `;
    const result = await pool.query(statsQuery);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to fetch admin stats.' });
  }
};

// GET ALL USERS (For Admin Directory Table)
export const getAllUsers = async (req, res) => {
  try {
    const query = `
      SELECT id, name, email, role, blood_group, phone, license_number, hospital_name, is_verified, created_at 
      FROM users 
      ORDER BY created_at DESC;
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch users error:', err);
    res.status(500).json({ error: 'Failed to fetch users directory.' });
  }
};

// DELETE USER
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM users WHERE id = $1', [id]);
    res.json({ message: 'User deleted successfully.' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: 'Failed to delete user.' });
  }
};

// VERIFY OR REVOKE HOSPITAL LICENSE
export const updateHospitalVerification = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_verified } = req.body;

    const query = `
      UPDATE users 
      SET is_verified = $1 
      WHERE id = $2 AND role = 'hospital' 
      RETURNING id, hospital_name, name, email, is_verified;
    `;
    const result = await pool.query(query, [is_verified, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Hospital not found.' });
    }

    const hospital = result.rows[0];

    // Notify hospital
    await pool.query(
      `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
      [
        id,
        is_verified ? `🎉 Hospital License Verified!` : `⚠️ License Verification Update`,
        is_verified 
          ? `Your hospital medical license has been verified by the administrator. You can now broadcast emergency requests.`
          : `Your hospital account verification status has been updated. Please contact admin support.`
      ]
    );

    res.json({ message: `Hospital successfully ${is_verified ? 'verified' : 'unverified'}!`, hospital });
  } catch (err) {
    console.error('Verification update error:', err);
    res.status(500).json({ error: 'Failed to update hospital verification status.' });
  }
};

// GET DONOR LEADERBOARD WITH RANKINGS & INITIATIVE COMMENTS (For Admin & Donors)
export const getDonorLeaderboard = async (req, res) => {
  try {
    const query = `
      SELECT id, name, email, blood_group, total_donations, reward_points, current_badge
      FROM users
      WHERE role = 'donor'
      ORDER BY reward_points DESC, total_donations DESC
      LIMIT 50;
    `;
    const result = await pool.query(query);

    const rankedDonors = result.rows.map((donor, index) => {
      const rank = index + 1;
      let statusTitle = 'Community Member';
      let motivationalComment = 'Every drop counts! Ready to make your first life-saving contribution?';

      if (donor.reward_points >= 500 || donor.total_donations >= 10) {
        statusTitle = '🌟 Elite Lifesaver';
        motivationalComment = 'Incredible dedication! You are a pillar of our network and a true hero.';
      } else if (donor.reward_points >= 200 || donor.total_donations >= 5) {
        statusTitle = '🔥 Gold Contributor';
        motivationalComment = 'Amazing momentum! Your consistent support is saving lives every week.';
      } else if (donor.reward_points >= 50 || donor.total_donations >= 1) {
        statusTitle = '⭐ Active Hero';
        motivationalComment = 'Great start! You stepped up when it mattered most. Keep climbing!';
      }

      return {
        rank,
        ...donor,
        statusTitle,
        motivationalComment
      };
    });

    res.json(rankedDonors);
  } catch (err) {
    console.error('Leaderboard error:', err);
    res.status(500).json({ error: 'Failed to fetch donor leaderboard.' });
  }
};

// 👉 GET SYSTEM AUDIT & ANALYTICS REPORT DATA (For Admin PDF Export)
export const getSystemAuditReport = async (req, res) => {
  try {
    const donorsCount = await pool.query("SELECT COUNT(*) FROM users WHERE role = 'donor'");
    const hospitalsCount = await pool.query("SELECT COUNT(*) FROM users WHERE role = 'hospital'");
    const requestsCount = await pool.query("SELECT COUNT(*) FROM blood_requests");
    const commitmentsCount = await pool.query("SELECT COUNT(*) FROM emergency_responses");

    const bloodGroupQuery = `
      SELECT blood_group, COUNT(*) as request_count 
      FROM blood_requests 
      GROUP BY blood_group 
      ORDER BY request_count DESC;
    `;
    const bloodGroupResult = await pool.query(bloodGroupQuery);

    const topDonorsQuery = `
      SELECT name, blood_group, COALESCE(total_donations, 0) as total_donations, COALESCE(current_badge, 'Newcomer') as current_badge
      FROM users
      WHERE role = 'donor'
      ORDER BY total_donations DESC
      LIMIT 5;
    `;
    const topDonorsResult = await pool.query(topDonorsQuery);

    res.json({
      generatedAt: new Date(),
      summary: {
        total_donors: parseInt(donorsCount.rows[0].count, 10),
        total_hospitals: parseInt(hospitalsCount.rows[0].count, 10),
        total_requests: parseInt(requestsCount.rows[0].count, 10),
        total_commitments: parseInt(commitmentsCount.rows[0].count, 10),
      },
      bloodGroupBreakdown: bloodGroupResult.rows,
      topDonors: topDonorsResult.rows,
    });
  } catch (err) {
    console.error('Failed to generate system audit report:', err);
    res.status(500).json({ error: 'Failed to generate audit report.' });
  }
};