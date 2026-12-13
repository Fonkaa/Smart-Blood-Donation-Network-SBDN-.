import pool from '../config/db.js';

export const getDonorProfileStats = async (req, res) => {
  try {
    const donorId = req.user.id;

    // Fetch donor stats including next_eligible_date
    // test commit
    const userResult = await pool.query(
      `SELECT name, email, blood_group, reward_points, total_donations, current_badge, is_available, next_eligible_date 
       FROM users WHERE id = $1`,
      [donorId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Donor not found.' });
    }

    // Fetch donation history commitments
    const historyResult = await pool.query(
      `SELECT er.created_at, br.blood_group, br.urgency_level, br.location 
       FROM emergency_responses er
       JOIN blood_requests br ON er.request_id = br.id
       WHERE er.donor_id = $1
       ORDER BY er.created_at DESC`,
      [donorId]
    );

    res.json({
      profile: userResult.rows[0],
      donationHistory: historyResult.rows
    });
  } catch (err) {
    console.error('Error fetching donor profile stats:', err);
    res.status(500).json({ error: 'Failed to fetch donor analytics.' });
  }
};

// GET DONOR LEADERBOARD WITH RANKINGS & INITIATIVE COMMENTS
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