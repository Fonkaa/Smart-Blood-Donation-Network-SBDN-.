import pool from '../config/db.js';
import { io } from '../server.js';

// GET HOSPITAL INVENTORY
export const getInventory = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const result = await pool.query('SELECT * FROM blood_inventory WHERE hospital_id = $1 ORDER BY blood_group', [hospitalId]);
    res.json(result.rows);
  } catch (err) {
    console.error('Inventory fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch inventory.' });
  }
};

// UPDATE OR ADD INVENTORY STOCK + AUTO LOW-STOCK ALERT
export const updateInventory = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const { blood_group, component_type, units_available } = req.body;
    const compType = component_type || 'Whole Blood';
    const units = parseInt(units_available, 10) || 0;

    const checkRow = await pool.query(
      `SELECT id FROM blood_inventory 
       WHERE hospital_id = $1 AND UPPER(TRIM(blood_group)) = UPPER(TRIM($2)) AND UPPER(TRIM(component_type)) = UPPER(TRIM($3))`,
      [hospitalId, blood_group, compType]
    );

    let result;
    if (checkRow.rows.length > 0) {
      result = await pool.query(
        `UPDATE blood_inventory 
         SET units_available = $1, updated_at = CURRENT_TIMESTAMP 
         WHERE hospital_id = $2 AND UPPER(TRIM(blood_group)) = UPPER(TRIM($3)) AND UPPER(TRIM(component_type)) = UPPER(TRIM($4))
         RETURNING *;`,
        [units, hospitalId, blood_group, compType]
      );
    } else {
      result = await pool.query(
        `INSERT INTO blood_inventory (hospital_id, blood_group, component_type, units_available, updated_at)
         VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
         RETURNING *;`,
        [hospitalId, blood_group, compType, units]
      );
    }

    const updatedItem = result.rows[0];

    if (units <= 2) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
        [
          hospitalId,
          `⚠️ Low Blood Stock Warning (${blood_group})`,
          `Your inventory for ${blood_group} (${compType}) is critically low at ${units} unit(s). Please restock or broadcast!`
        ]
      );
    }

    io.emit('inventory_updated', { hospitalId, bloodGroup: blood_group, units });

    res.json({ message: 'Inventory updated successfully!', item: updatedItem });
  } catch (err) {
    console.error('Inventory update error:', err);
    res.status(500).json({ error: 'Failed to update inventory.' });
  }
};

// SCHEDULE APPOINTMENT + NOTIFY DONOR
export const scheduleAppointment = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const { request_id, donor_id, appointment_date } = req.body;

    const query = `
      INSERT INTO donation_appointments (request_id, hospital_id, donor_id, appointment_date, status)
      VALUES ($1, $2, $3, $4, 'Scheduled')
      RETURNING *;
    `;
    const result = await pool.query(query, [request_id, hospitalId, donor_id, appointment_date]);
    const appt = result.rows[0];

    const hospitalRes = await pool.query('SELECT hospital_name, name FROM users WHERE id = $1', [hospitalId]);
    const hospitalName = hospitalRes.rows[0]?.hospital_name || hospitalRes.rows[0]?.name || 'Hospital';

    await pool.query(
      `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
      [
        donor_id,
        `📅 New Donation Appointment Scheduled`,
        `${hospitalName} has scheduled your blood donation drop-off for ${new Date(appointment_date).toLocaleString()}. Please check your appointments tab to accept or decline.`
      ]
    );

    res.status(201).json({ message: 'Appointment successfully scheduled!', appointment: appt });
  } catch (err) {
    console.error('Appointment scheduling error:', err);
    res.status(500).json({ error: 'Failed to schedule appointment.' });
  }
};

// GET APPOINTMENTS
export const getAppointments = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    let query = '';
    if (role === 'hospital') {
      query = `
        SELECT da.*, u.name as donor_name, u.email as donor_email, u.phone as donor_phone, u.blood_group, u.latitude, u.longitude
        FROM donation_appointments da
        JOIN users u ON da.donor_id = u.id
        WHERE da.hospital_id = $1
        ORDER BY da.appointment_date DESC;
      `;
    } else if (role === 'donor') {
      query = `
        SELECT da.*, h.hospital_name, h.address as hospital_address, h.phone as hospital_phone, h.latitude, h.longitude
        FROM donation_appointments da
        JOIN users h ON da.hospital_id = h.id
        WHERE da.donor_id = $1
        ORDER BY da.appointment_date DESC;
      `;
    }

    const result = await pool.query(query, [userId]);
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch appointments error:', err);
    res.status(500).json({ error: 'Failed to fetch appointments.' });
  }
};

// UPDATE APPOINTMENT STATUS
export const updateAppointmentStatus = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { status } = req.body; 

    const apptCheck = await pool.query('SELECT * FROM donation_appointments WHERE id = $1', [appointmentId]);
    if (apptCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }
    const appt = apptCheck.rows[0];

    const query = `
      UPDATE donation_appointments 
      SET status = $1 
      WHERE id = $2 
      RETURNING *;
    `;
    const result = await pool.query(query, [status, appointmentId]);
    const updatedAppt = result.rows[0];

    const donorRes = await pool.query('SELECT name FROM users WHERE id = $1', [appt.donor_id]);
    const donorName = donorRes.rows[0]?.name || 'A donor';

    if (status === 'Confirmed') {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
        [
          appt.hospital_id,
          `✅ Appointment Accepted`,
          `${donorName} has accepted the scheduled drop-off time for ${new Date(appt.appointment_date).toLocaleString()}.`
        ]
      );
    } else if (status === 'Cancelled') {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
        [
          appt.hospital_id,
          `❌ Appointment Declined`,
          `${donorName} has declined the scheduled appointment for ${new Date(appt.appointment_date).toLocaleString()}.`
        ]
      );
    }

    res.json({ message: `Appointment status updated to ${status}!`, appointment: updatedAppt });
  } catch (err) {
    console.error('Update appointment status error:', err);
    res.status(500).json({ error: 'Failed to update appointment.' });
  }
};

// MARK DONATION COMPLETED (Restocks Inventory + Triggers 56-Day Cooldown)
export const completeDonation = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const hospitalId = req.user.id;

    const apptCheck = await pool.query(
      `SELECT da.*, br.blood_group, br.units_needed, br.id as req_id 
       FROM donation_appointments da
       JOIN blood_requests br ON da.request_id = br.id
       WHERE da.id = $1 AND da.hospital_id = $2`,
      [appointmentId, hospitalId]
    );

    if (apptCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Appointment not found or unauthorized.' });
    }

    const appt = apptCheck.rows[0];
    const targetBloodGroup = appt.blood_group.trim();

    // 1. Mark appointment as Completed
    await pool.query(
      `UPDATE donation_appointments SET status = 'Completed' WHERE id = $1`,
      [appointmentId]
    );

    // 2. Restock Inventory
    const stockCheck = await pool.query(
      `SELECT id, units_available, blood_group, component_type FROM blood_inventory 
       WHERE hospital_id = $1 AND UPPER(TRIM(blood_group)) = UPPER(TRIM($2))`,
      [hospitalId, targetBloodGroup]
    );

    if (stockCheck.rows.length > 0) {
      const stockId = stockCheck.rows[0].id;
      await pool.query(
        `UPDATE blood_inventory 
         SET units_available = units_available + 1, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $1`,
        [stockId]
      );
    } else {
      await pool.query(
        `INSERT INTO blood_inventory (hospital_id, blood_group, component_type, units_available, updated_at)
         VALUES ($1, $2, 'Whole Blood', 1, CURRENT_TIMESTAMP)`,
        [hospitalId, targetBloodGroup]
      );
    }

    // 3. Mark request as Fulfilled
    await pool.query(
      `UPDATE blood_requests SET status = 'Fulfilled' WHERE id = $1`,
      [appt.req_id]
    );

    // 4. 👉 TRIGGER 56-DAY HEALTH RECOVERY COOLDOWN & SET AVAILABILITY TO FALSE
    await pool.query(
      `UPDATE users 
       SET is_available = FALSE,
           next_eligible_date = CURRENT_TIMESTAMP + INTERVAL '56 days'
       WHERE id = $1`,
      [appt.donor_id]
    );

    // 5. Notify donor
    await pool.query(
      `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
      [
        appt.donor_id,
        `🩺 Health Recovery Cooldown Activated`,
        `Thank you for your life-saving donation! A 56-day physiological recovery window has been activated. Your availability status is now resting.`
      ]
    );

    io.emit('inventory_updated', { hospitalId, bloodGroup: targetBloodGroup });
    io.emit('leaderboard_updated');

    res.json({ message: 'Donation successfully completed! Inventory restocked and 56-day recovery cooldown applied to donor.' });
  } catch (err) {
    console.error('Complete donation error:', err);
    res.status(500).json({ error: 'Failed to complete donation record.' });
  }
};