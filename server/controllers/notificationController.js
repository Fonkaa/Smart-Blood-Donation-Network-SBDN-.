import pool from '../config/db.js';
import { io } from '../server.js';
import { calculateDistance, getCompatibleDonorGroups } from '../services/matchingService.js';

// GET USER NOTIFICATIONS
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await pool.query(
      'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20',
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch notifications error:', err);
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
};

// MARK NOTIFICATION AS READ
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    res.json({ message: 'Notification marked as read.' });
  } catch (err) {
    console.error('Mark notification error:', err);
    res.status(500).json({ error: 'Failed to update notification.' });
  }
};

// BROADCAST 100m (or custom radiusMeters) EMERGENCY ALERT TO COMPATIBLE NEARBY DONORS
export const broadcast100mAlert = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const { requestId, blood_group, units_needed, location, radiusMeters, title, message } = req.body;

    const hospitalRes = await pool.query(
      'SELECT hospital_name, name, is_verified, latitude, longitude FROM users WHERE id = $1',
      [hospitalId]
    );
    const hospital = hospitalRes.rows[0];
    if (!hospital) {
      return res.status(404).json({ error: 'Hospital account not found.' });
    }
    if (hospital.is_verified === false) {
      return res.status(403).json({
        error: 'Your hospital license is pending verification by an administrator.',
      });
    }

    let reqLat = Number(hospital.latitude ?? 9.03);
    let reqLon = Number(hospital.longitude ?? 38.74);
    let targetBloodGroup = blood_group;
    let targetUnits = units_needed || 1;
    let targetLocation = location || 'Hospital';

    if (requestId) {
      const reqCheck = await pool.query(
        'SELECT * FROM blood_requests WHERE id = $1 AND hospital_id = $2',
        [requestId, hospitalId]
      );
      if (reqCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Blood request not found or unauthorized.' });
      }
      const reqRow = reqCheck.rows[0];
      targetBloodGroup = targetBloodGroup || reqRow.blood_group;
      targetUnits = targetUnits || reqRow.units_needed;
      targetLocation = targetLocation || reqRow.location;
      if (reqRow.latitude !== null && reqRow.latitude !== undefined) reqLat = Number(reqRow.latitude);
      if (reqRow.longitude !== null && reqRow.longitude !== undefined) reqLon = Number(reqRow.longitude);
    }

    const compatibleGroups = getCompatibleDonorGroups(targetBloodGroup);
    if (compatibleGroups.length === 0) {
      return res.status(400).json({ error: 'Please specify a valid blood group.' });
    }

    const radiusKm = Math.max(0.05, (Number(radiusMeters) || 100) / 1000);
    const donorsRes = await pool.query(
      `SELECT id, blood_group, latitude, longitude
       FROM users
       WHERE role = 'donor'
         AND is_available = TRUE
         AND UPPER(TRIM(blood_group)) = ANY($1::text[])
         AND (next_eligible_date IS NULL OR next_eligible_date <= NOW())`,
      [compatibleGroups]
    );

    const nearbyDonors = donorsRes.rows.filter(
      (donor) => calculateDistance(reqLat, reqLon, donor.latitude, donor.longitude) <= radiusKm
    );

    const hospName = hospital.hospital_name || hospital.name || 'Network Hospital';
    const alertTitle = title || `URGENT: ${targetBloodGroup} Needed Nearby`;
    const alertMessage =
      message ||
      `${hospName} needs ${targetUnits} unit(s) of ${targetBloodGroup} at ${targetLocation}. Tap to respond.`;

    for (const donor of nearbyDonors) {
      await pool.query(
        'INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
        [donor.id, alertTitle, alertMessage]
      );
      io.to(`user_${donor.id}`).emit('emergency_alert', {
        requestId: requestId || null,
        blood_group: targetBloodGroup,
        title: alertTitle,
        message: alertMessage,
      });
    }

    res.json({
      message: `Broadcasted alert to ${nearbyDonors.length} compatible donor(s) within ${Math.round(radiusKm * 1000)}m.`,
      notifiedCount: nearbyDonors.length,
      compatibleBloodGroups: compatibleGroups,
    });
  } catch (err) {
    console.error('Broadcast 100m alert error:', err);
    res.status(500).json({ error: 'Failed to broadcast nearby alert.' });
  }
};