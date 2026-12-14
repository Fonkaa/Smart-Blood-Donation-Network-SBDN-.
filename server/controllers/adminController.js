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