import pool from '../config/db.js';
import { sendEmergencyAlertEmail } from '../utils/emailService.js';
import { io } from '../server.js';
import { sendSMS } from '../services/smsService.js';

const PROXIMITY_RADIUS_KM = 0.1; // 100 meters
const REWARD_POINTS_PER_DONATION = 50;
const COOLDOWN_DAYS = 56;

// Helper function to calculate distance using Haversine Formula (Returns distance in kilometers)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// GET ACTIVE EMERGENCY REQUESTS (Returns all requests for admin analytics; filtered strictly by donor's exact blood type for donors)
export const getActiveRequests = async (req, res) => {
  try {
    if (req.user?.role === 'admin') {
      const adminQuery = `
        SELECT br.*,
               u.hospital_name,
               u.latitude,
               u.longitude
        FROM blood_requests br
        LEFT JOIN users u ON br.hospital_id = u.id
        ORDER BY br.created_at DESC;
      `;
      const adminResult = await pool.query(adminQuery);
      return res.json(adminResult.rows);
    }

    const donorId = req.user.id;

    const donorRes = await pool.query(
      'SELECT blood_group, created_at FROM users WHERE id = $1',
      [donorId]
    );
    const donor = donorRes.rows[0];
    const donorBloodGroup = donor?.blood_group;
    const donorCreatedAt = donor?.created_at || null;

    if (!donorBloodGroup) {
      return res.json([]);
    }

    const query = `
      SELECT br.*,
             u.hospital_name,
             u.latitude,
             u.longitude,
             EXISTS (
               SELECT 1
               FROM emergency_responses er
               WHERE er.request_id = br.id
                 AND er.donor_id = $3
             ) AS has_responded
      FROM blood_requests br
      JOIN users u ON br.hospital_id = u.id
      WHERE UPPER(TRIM(br.status)) = 'ACTIVE'
        AND UPPER(TRIM(br.blood_group)) = UPPER(TRIM($1))
        AND ($2::timestamptz IS NULL OR br.created_at >= $2::timestamptz)
        -- keep the request until every unit is donated (1 donor = 1 unit)
        AND (
          SELECT COUNT(DISTINCT da.donor_id)
          FROM donation_appointments da
          WHERE da.request_id = br.id
            AND UPPER(TRIM(da.status)) = 'COMPLETED'
        ) < GREATEST(COALESCE(br.units_needed, 1), 1)
        -- hide it from a donor who has already donated to it
        AND NOT EXISTS (
          SELECT 1
          FROM donation_appointments mine
          WHERE mine.request_id = br.id
            AND mine.donor_id = $3
            AND UPPER(TRIM(mine.status)) = 'COMPLETED'
        )
      ORDER BY br.created_at DESC;
    `;
    const result = await pool.query(query, [donorBloodGroup, donorCreatedAt, donorId]);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching emergency requests:', err);
    res.status(500).json({ error: 'Failed to fetch emergency requests.' });
  }
};
// CREATE EMERGENCY REQUEST (Notifies all matching blood group donors + 100m proximity context)
export const createRequest = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const { blood_group, units_needed, urgency_level, location, latitude, longitude } = req.body;

    const hospitalCheck = await pool.query(
      'SELECT is_verified, hospital_name, name, latitude, longitude FROM users WHERE id = $1',
      [hospitalId]
    );
    const hospitalRecord = hospitalCheck.rows[0];

    if (hospitalRecord && hospitalRecord.is_verified === false) {
      return res.status(403).json({
        error: 'Your hospital license is pending verification by an administrator. You cannot broadcast emergencies yet.',
      });
    }

    const hospitalName = hospitalRecord?.hospital_name || hospitalRecord?.name || 'Network Hospital';
    const reqLat = parseFloat(latitude ?? hospitalRecord?.latitude ?? 9.03);
    const reqLon = parseFloat(longitude ?? hospitalRecord?.longitude ?? 38.74);

    const query = `
      INSERT INTO blood_requests (hospital_id, blood_group, units_needed, urgency_level, location, status, latitude, longitude)
      VALUES ($1, $2, $3, $4, $5, 'Active', $6, $7)
      RETURNING *;
    `;
    const result = await pool.query(query, [
      hospitalId,
      blood_group,
      units_needed,
      urgency_level,
      location,
      reqLat,
      reqLon,
    ]);
    const newRequest = result.rows[0];

    const matchingDonors = await pool.query(
      `SELECT id, name, email, phone, blood_group, latitude, longitude
       FROM users
       WHERE role = 'donor'
         AND is_available = TRUE
         AND UPPER(TRIM(blood_group)) = UPPER(TRIM($1))`,
      [blood_group]
    );

    const isWithinRadius = (donor) => {
      if (
        donor.latitude === null ||
        donor.longitude === null ||
        donor.latitude === undefined ||
        donor.longitude === undefined
      ) {
        return false;
      }
      const dLat = parseFloat(donor.latitude);
      const dLon = parseFloat(donor.longitude);
      if (Number.isNaN(dLat) || Number.isNaN(dLon)) return false;
      return calculateDistance(reqLat, reqLon, dLat, dLon) <= PROXIMITY_RADIUS_KM;
    };

    const nearbyDonors = matchingDonors.rows.filter(isWithinRadius);

    // 1) In-app alerts first. 2) Email and SMS are sent after the hospital gets its reply.
    const outbound = [];

    for (const donor of matchingDonors.rows) {
      const isNear = isWithinRadius(donor);
      const proximityLabel = isNear ? 'within 100m' : 'matching blood group';

      const alertTitle = isNear
        ? `URGENT: ${blood_group} Needed Within 100m`
        : `URGENT: ${blood_group} Blood Needed`;
      const alertMsg = `${hospitalName} needs ${units_needed} unit(s) of ${blood_group} at ${location} (${proximityLabel}). Tap to respond.`;

      await pool.query(
        `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
        [donor.id, alertTitle, alertMsg]
      );

      io.to(`user_${donor.id}`).emit('emergency_alert', {
        request: newRequest,
        title: alertTitle,
        message: alertMsg,
      });

      outbound.push({ donor, proximityLabel });
    }

    const adminUsers = await pool.query("SELECT id FROM users WHERE role = 'admin'");
    for (const admin of adminUsers.rows) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
        [
          admin.id,
          `Emergency Broadcast (${blood_group})`,
          `${hospitalName} requested ${units_needed} unit(s). Notified ${matchingDonors.rows.length} matching ${blood_group} donor(s) (${nearbyDonors.length} within 100m) via App, Email, and SMS.`,
        ]
      );
    }

    io.emit('new_emergency_broadcast', newRequest);

    res.status(201).json({
      message: `Emergency request broadcasted! Notified ${matchingDonors.rows.length} matching ${blood_group} donor(s) (${nearbyDonors.length} within 100m).`,
      request: newRequest,
      notifiedCount: matchingDonors.rows.length,
      nearbyCount: nearbyDonors.length,
    });

    // Every donor gets both channels. One failure never stops the others.
    const sends = outbound.flatMap(({ donor, proximityLabel }) => {
      const tasks = [];
      if (donor.email) {
        tasks.push(
          (async () =>
            sendEmergencyAlertEmail(donor.email, donor.name, hospitalName, blood_group, units_needed, location))()
        );
      }
      if (donor.phone) {
        const smsAlertText = `SBDN EMERGENCY! ${hospitalName} urgently needs ${units_needed} unit(s) of ${blood_group} at ${location} (${proximityLabel}). Please log in to respond.`;
        tasks.push(sendSMS(donor.phone, smsAlertText));
      }
      return tasks;
    });

    Promise.allSettled(sends).then((results) => {
      const failed = results.filter((r) => r.status === 'rejected' || r.value?.success === false).length;
      if (failed) console.error(`Emergency alerts: ${failed} of ${results.length} email/SMS sends failed.`);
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

// RESPOND TO EMERGENCY REQUEST (Records commitment only; +50 points are awarded on completion/certificate)
export const respondToEmergency = async (req, res) => {
  try {
    const donorId = req.user.id;
    const { requestId } = req.params;

    const reqCheck = await pool.query('SELECT id, hospital_id, blood_group, status FROM blood_requests WHERE id = $1', [
      requestId,
    ]);
    const bloodRequest = reqCheck.rows[0];

    if (!bloodRequest || String(bloodRequest.status).toLowerCase() !== 'active') {
      return res.status(400).json({ error: 'This emergency request is no longer active or has already been fulfilled.' });
    }

    await pool.query(
      'INSERT INTO emergency_responses (request_id, donor_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [requestId, donorId]
    );

    const donorRes = await pool.query('SELECT name, blood_group, phone FROM users WHERE id = $1', [donorId]);
    const donor = donorRes.rows[0];

    await pool.query(
      `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
      [
        bloodRequest.hospital_id,
        'Donor Accepted Request',
        `Donor ${donor?.name || 'A hero'} (${donor?.blood_group || ''}) [Phone: ${donor?.phone || 'N/A'}] has committed to your ${bloodRequest.blood_group} request.`,
      ]
    );

    io.emit('donor_responded', { requestId, donorId, bloodGroup: bloodRequest.blood_group });

    res.json({
      message: 'Commitment recorded! +50 reward points will be awarded once the hospital marks the donation complete.',
    });
  } catch (err) {
    console.error('Response error:', err);
    res.status(500).json({ error: 'Failed to process response.' });
  }
};

// COMPLETE DONATION & AWARD +50 POINTS STRICTLY TO THE DONATING USER (Marks appointment Completed; marks request Fulfilled only when all requested units are donated)
export const completeDonation = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    // Only the hospital that owns the request may complete the appointment.
    const apptRes = await pool.query(
      `SELECT da.id, da.request_id, da.donor_id, da.status
       FROM donation_appointments da
       JOIN blood_requests br ON br.id = da.request_id
       WHERE da.id = $1 AND br.hospital_id = $2`,
      [appointmentId, req.user.id]
    );
    const appt = apptRes.rows[0];

    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }

    const wasAlreadyCompleted = String(appt.status).toLowerCase() === 'completed';

    await pool.query(
      `UPDATE donation_appointments
       SET status = 'Completed'
       WHERE id = $1`,
      [appointmentId]
    );

    let fulfilledBloodGroup = null;
    let requestClosed = false;
    if (appt.request_id) {
      // Close the request only when completed donations reach units_needed.
      const reqUpdated = await pool.query(
        `UPDATE blood_requests br
         SET status = 'Fulfilled'
         WHERE br.id = $1
           AND (
             SELECT COUNT(DISTINCT da.donor_id)
             FROM donation_appointments da
             WHERE da.request_id = br.id
               AND UPPER(TRIM(da.status)) = 'COMPLETED'
           ) >= GREATEST(COALESCE(br.units_needed, 1), 1)
         RETURNING br.id`,
        [appt.request_id]
      );
      requestClosed = reqUpdated.rows.length > 0;

      const groupRes = await pool.query('SELECT blood_group FROM blood_requests WHERE id = $1', [appt.request_id]);
      fulfilledBloodGroup = groupRes.rows[0]?.blood_group || null;
    }

    let updatedDonor = null;
    if (!wasAlreadyCompleted && appt.donor_id) {
      const donorUpdate = await pool.query(
        `UPDATE users
         SET reward_points = COALESCE(reward_points, 0) + $2,
             total_donations = COALESCE(total_donations, 0) + 1,
             is_available = FALSE,
             next_eligible_date = NOW() + ($3 || ' days')::interval,
             current_badge = CASE
               WHEN COALESCE(total_donations, 0) + 1 >= 10 THEN 'Lifesaver Elite'
               WHEN COALESCE(total_donations, 0) + 1 >= 5 THEN 'Hero Donor'
               WHEN COALESCE(total_donations, 0) + 1 >= 1 THEN 'Active Contributor'
               ELSE 'Newcomer'
             END
         WHERE id = $1
         RETURNING id, reward_points, total_donations, current_badge, is_available, next_eligible_date`,
        [appt.donor_id, REWARD_POINTS_PER_DONATION, COOLDOWN_DAYS]
      );
      updatedDonor = donorUpdate.rows[0] || null;
    }

    // Donor dashboards remove a request when they receive its id, so send it only once it is closed.
    const closedRequestId = requestClosed ? appt.request_id : null;

    if (requestClosed) {
      io.emit('request_fulfilled', {
        requestId: closedRequestId,
        bloodGroup: fulfilledBloodGroup,
        status: 'Fulfilled',
        hideFromOtherDonors: true,
      });
    }
    io.emit('donation_completed', {
      requestId: closedRequestId,
      donorId: appt.donor_id,
      bloodGroup: fulfilledBloodGroup,
      pointsAwarded: wasAlreadyCompleted ? 0 : REWARD_POINTS_PER_DONATION,
      donor: updatedDonor,
    });
    io.emit('leaderboard_updated');

    res.json({
      message: 'Donation is successful',
      donorId: appt.donor_id,
      donor: updatedDonor,
      requestId: appt.request_id,
      bloodGroup: fulfilledBloodGroup,
      requestClosed,
    });
  } catch (err) {
    console.error('Error completing donation:', err);
    res.status(500).json({ error: 'Failed to complete donation.' });
  }
};

// MARK A HOSPITAL'S OWN BLOOD REQUEST AS FULFILLED
export const fulfillRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const hospitalId = req.user.id;

    const updated = await pool.query(
      `UPDATE blood_requests
       SET status = 'Fulfilled'
       WHERE id = $1 AND hospital_id = $2
       RETURNING *;`,
      [requestId, hospitalId]
    );

    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Blood request not found or unauthorized.' });
    }

    const requestRow = updated.rows[0];

    io.emit('request_fulfilled', {
      requestId: requestRow.id,
      bloodGroup: requestRow.blood_group,
      status: 'Fulfilled',
      hideFromOtherDonors: true,
    });

    res.json({
      message: 'Blood request marked as fulfilled.',
      request: requestRow,
    });
  } catch (err) {
    console.error('Error fulfilling blood request:', err);
    res.status(500).json({ error: 'Failed to fulfill blood request.' });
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