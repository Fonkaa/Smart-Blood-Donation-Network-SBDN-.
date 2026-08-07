import pool from '../config/db.js';
import { sendEmergencyAlertEmail } from '../utils/emailService.js';
import { io } from '../server.js';

// Helper function to calculate distance using Haversine Formula (Returns distance in kilometers)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
};

// GET ACTIVE EMERGENCY REQUESTS (Filtered strictly by donor's exact blood type)
export const getActiveRequests = async (req, res) => {
  try {
    const donorId = req.user.id;

    // 1. Fetch the donor's blood group
    const donorRes = await pool.query('SELECT blood_group FROM users WHERE id = $1', [donorId]);
    const donorBloodGroup = donorRes.rows[0]?.blood_group;

    if (!donorBloodGroup) {
      return res.json([]); // If donor has no blood group set, show no requests
    }

    // 2. Fetch only active requests that match the donor's exact blood group
    const query = `
      SELECT br.*, u.hospital_name, u.latitude, u.longitude 
      FROM blood_requests br
      JOIN users u ON br.hospital_id = u.id
      WHERE br.status = 'Active'
      AND UPPER(TRIM(br.blood_group)) = UPPER(TRIM($1))
      ORDER BY br.created_at DESC;
    `;
    const result = await pool.query(query, [donorBloodGroup]);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching emergency requests:', err);
    res.status(500).json({ error: 'Failed to fetch emergency requests.' });
  }
};

// CREATE EMERGENCY REQUEST (With 10km Proximity Geo-Fencing, Phone Inclusion & Broadcast)
export const createRequest = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const { blood_group, units_needed, urgency_level, location, latitude, longitude } = req.body;

    // 1. Check if hospital is verified
    const hospitalCheck = await pool.query('SELECT is_verified, hospital_name, name, latitude, longitude FROM users WHERE id = $1', [hospitalId]);
    const hospitalRecord = hospitalCheck.rows[0];

    if (hospitalRecord && hospitalRecord.is_verified === false) {
      return res.status(403).json({ error: '⚠️ Your hospital license is pending verification by an administrator. You cannot broadcast emergencies yet.' });
    }

    const hospitalName = hospitalRecord?.hospital_name || hospitalRecord?.name || 'Network Hospital';
    
    // Use hospital's registered coordinates if not provided in request body
    const reqLat = latitude || hospitalRecord?.latitude || 9.0300;
    const reqLon = longitude || hospitalRecord?.longitude || 38.7400;

    // 2. Insert emergency request into database
    const query = `
      INSERT INTO blood_requests (hospital_id, blood_group, units_needed, urgency_level, location, status, latitude, longitude)
      VALUES ($1, $2, $3, $4, $5, 'Active', $6, $7)
      RETURNING *;
    `;
    const result = await pool.query(query, [hospitalId, blood_group, units_needed, urgency_level, location, reqLat, reqLon]);
    const newRequest = result.rows[0];

    // 3. Find exact matching available donors (including phone numbers)
    const matchingDonors = await pool.query(
      `SELECT id, name, email, phone, blood_group, latitude, longitude 
       FROM users 
       WHERE role = 'donor' 
       AND is_available = TRUE 
       AND UPPER(TRIM(blood_group)) = UPPER(TRIM($1))`,
      [blood_group]
    );

    // 4. Filter donors within a 10 km radius using Haversine formula
    const RADIUS_LIMIT_KM = 10;
    const nearbyDonors = matchingDonors.rows.filter(donor => {
      if (!donor.latitude || !donor.longitude) return false;
      const distance = calculateDistance(reqLat, reqLon, donor.latitude, donor.longitude);
      return distance <= RADIUS_LIMIT_KM;
    });

    // 5. Dispatch notifications & WebSockets ONLY to nearby exact-match donors
    for (const donor of nearbyDonors) {
      try {
        sendEmergencyAlertEmail(donor.email, donor.name, hospitalName, blood_group, units_needed, location);
      } catch (emailErr) {
        console.error(`Failed to send email to ${donor.email}:`, emailErr);
      }

      const alertTitle = `🚨 URGENT: ${blood_group} Needed Nearby!`;
      const alertMsg = `${hospitalName} needs ${units_needed} unit(s) at ${location}. You are within 10km! Tap to respond.`;

      await pool.query(
        `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
        [donor.id, alertTitle, alertMsg]
      );

      // Real-time WebSocket room emission to specific nearby donor
      io.to(`user_${donor.id}`).emit('emergency_alert', {
        request: newRequest,
        title: alertTitle,
        message: alertMsg,
      });
    }

    // 6. Notify System Administrators (INCLUDING NEARBY DONORS' NAMES & PHONE NUMBERS)
    const donorListDetails = nearbyDonors.length > 0 
      ? nearbyDonors.map(d => `${d.name} (${d.blood_group}) - 📞 ${d.phone || 'No phone'}`).join(', ')
      : 'No nearby donors found within 10km.';

    const adminUsers = await pool.query("SELECT id FROM users WHERE role = 'admin'");
    for (const admin of adminUsers.rows) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
        [
          admin.id,
          `🚨 Emergency Broadcast (${blood_group})`,
          `${hospitalName} requested ${units_needed} unit(s). Notified ${nearbyDonors.length} donor(s) within 10km. Nearby Donors: ${donorListDetails}`
        ]
      );
    }

    // Global emit for live map/ticker updates
    io.emit('new_emergency_broadcast', newRequest);

    res.status(201).json({ 
      message: `Emergency request broadcasted successfully! Notified ${nearbyDonors.length} nearby exact-match donor(s) within 10km.`, 
      request: newRequest,
      notifiedCount: nearbyDonors.length
    });
  } catch (err) {
    console.error('Error creating blood request:', err);
    res.status(500).json({ error: 'Failed to create emergency request.' });
  }
};

// GET HOSPITAL'S OWN REQUESTS & THEIR RESPONDERS WITH APPOINTMENT IDS
export const getHospitalRequests = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    
    const query = `
      SELECT br.*, 
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', u.id, 
                   'name', u.name, 
                   'blood_group', u.blood_group, 
                   'phone', u.phone,
                   'appointment_id', da.id,
                   'appointment_status', da.status,
                   'appointment_date', da.appointment_date
                 )
               ) FILTER (WHERE u.id IS NOT NULL), '[]'
             ) as responses
      FROM blood_requests br
      LEFT JOIN emergency_responses er ON br.id = er.request_id
      LEFT JOIN users u ON er.donor_id = u.id
      LEFT JOIN donation_appointments da ON da.request_id = br.id AND da.donor_id = u.id
      WHERE br.hospital_id = $1
      GROUP BY br.id
      ORDER BY br.created_at DESC;
    `;
    const result = await pool.query(query, [hospitalId]);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching hospital requests:', err);
    res.status(500).json({ error: 'Failed to fetch hospital requests.' });
  }
};

// RESPOND TO EMERGENCY REQUEST (For Donors + Hospital Notification + Reward System)
export const respondToEmergency = async (req, res) => {
  try {
    const donorId = req.user.id;
    const { requestId } = req.params;

    // 1. Insert response record
    await pool.query(
      'INSERT INTO emergency_responses (request_id, donor_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [requestId, donorId]
    );

    // 2. Fetch donor info & hospital id to notify the hospital (Including Phone)
    const donorRes = await pool.query('SELECT name, blood_group, phone FROM users WHERE id = $1', [donorId]);
    const donor = donorRes.rows[0];

    const reqRes = await pool.query('SELECT hospital_id, blood_group FROM blood_requests WHERE id = $1', [requestId]);
    const bloodRequest = reqRes.rows[0];

    if (bloodRequest) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
        [
          bloodRequest.hospital_id, 
          `❤️ Donor Accepted Request!`, 
          `Donor ${donor?.name || 'A hero'} (${donor?.blood_group || ''}) [Phone: ${donor?.phone || 'N/A'}] has committed to your ${bloodRequest.blood_group} request.`
        ]
      );
    }

    // 3. Award points and update milestone badges
    const updateQuery = `
      UPDATE users 
      SET reward_points = COALESCE(reward_points, 0) + 50,
          total_donations = COALESCE(total_donations, 0) + 1,
          current_badge = CASE 
            WHEN COALESCE(total_donations, 0) + 1 >= 10 THEN 'Lifesaver Elite'
            WHEN COALESCE(total_donations, 0) + 1 >= 5 THEN 'Hero Donor'
            WHEN COALESCE(total_donations, 0) + 1 >= 1 THEN 'Active Contributor'
            ELSE 'Newcomer'
          END
      WHERE id = $1
      RETURNING reward_points, total_donations, current_badge;
    `;
    const updatedUser = await pool.query(updateQuery, [donorId]);

    // Emit real-time response update
    io.emit('donor_responded', { requestId, donorId, bloodGroup: bloodRequest?.blood_group });

    res.json({ 
      message: 'Successfully responded to emergency!', 
      rewards: updatedUser.rows[0] 
    });
  } catch (err) {
    console.error('Response error:', err);
    res.status(500).json({ error: 'Failed to process response.' });
  }
};

// SMART SEARCH DONORS BY BLOOD GROUP & AVAILABILITY
export const searchDonors = async (req, res) => {
  try {
    const { blood_group, is_available } = req.query;

    let query = `
      SELECT id, name, email, phone, blood_group, is_available, latitude, longitude, address, total_donations, current_badge
      FROM users 
      WHERE role = 'donor'
    `;
    const values = [];

    if (blood_group) {
      values.push(blood_group);
      query += ` AND UPPER(TRIM(blood_group)) = UPPER(TRIM($${values.length}))`;
    }

    if (is_available !== undefined && is_available !== '') {
      values.push(is_available === 'true');
      query += ` AND is_available = $${values.length}`;
    }

    query += ` ORDER BY is_available DESC, total_donations DESC`;

    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    console.error('Error searching donors:', err);
    res.status(500).json({ error: 'Failed to search donors.' });
  }
};