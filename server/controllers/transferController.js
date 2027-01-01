import pool from '../config/db.js';
import { io } from '../server.js';

// GET ALL HOSPITAL INVENTORIES IN THE NETWORK (Excluding self)
export const getNetworkInventory = async (req, res) => {
  try {
    const hospitalId = req.user.id;
    const query = `
      SELECT bi.*, u.hospital_name, u.phone, u.email, u.address, u.latitude, u.longitude
      FROM blood_inventory bi
      JOIN users u ON bi.hospital_id = u.id
      WHERE bi.hospital_id != $1
        AND bi.units_available > 0
        AND u.is_verified = TRUE
        AND (bi.expiry_date IS NULL OR bi.expiry_date >= CURRENT_DATE)
      ORDER BY bi.expiry_date ASC NULLS LAST, bi.units_available DESC;
    `;
    const result = await pool.query(query, [hospitalId]);
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch network inventory error:', err);
    res.status(500).json({ error: 'Failed to fetch network inventory.' });
  }
};

// CREATE INTER-HOSPITAL STOCK REQUEST
export const requestStockTransfer = async (req, res) => {
  try {
    const requesterId = req.user.id;
    const { provider_hospital_id, blood_group, units_requested } = req.body;
    const units = parseInt(units_requested, 10);

    if (!provider_hospital_id || Number(provider_hospital_id) === Number(requesterId)) {
      return res.status(400).json({ error: 'Please select a different partner hospital.' });
    }
    if (Number.isNaN(units) || units <= 0) {
      return res.status(400).json({ error: 'Units requested must be at least 1.' });
    }

    // 1. Fetch requester name
    const reqRes = await pool.query('SELECT hospital_name, name FROM users WHERE id = $1', [requesterId]);
    const requesterName = reqRes.rows[0]?.hospital_name || reqRes.rows[0]?.name || 'Hospital';

    // 2. Insert transfer request
    const query = `
      INSERT INTO inter_hospital_transfers (requester_hospital_id, provider_hospital_id, blood_group, units_requested, status)
      VALUES ($1, $2, $3, $4, 'Pending')
      RETURNING *;
    `;
    const result = await pool.query(query, [requesterId, provider_hospital_id, blood_group, units]);
    const transferReq = result.rows[0];

    // 3. Notify provider hospital
    await pool.query(
      `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
      [
        provider_hospital_id,
        `🏥 Inter-Hospital Stock Request`,
        `${requesterName} has requested ${units_requested} unit(s) of ${blood_group}. Please check your transfers tab to review.`
      ]
    );

    // 👉 Emit WebSocket event for real-time sync
    io.emit('transfer_requested', { provider_hospital_id, requesterId });

    res.status(201).json({ message: 'Stock transfer request sent successfully!', transfer: transferReq });
  } catch (err) {
    console.error('Request stock transfer error:', err);
    res.status(500).json({ error: 'Failed to send transfer request.' });
  }
};

// GET INCOMING & OUTGOING TRANSFERS FOR A HOSPITAL
export const getHospitalTransfers = async (req, res) => {
  try {
    const hospitalId = req.user.id;

    const query = `
      SELECT t.*, 
             req_u.hospital_name as requester_name, 
             prov_u.hospital_name as provider_name
      FROM inter_hospital_transfers t
      JOIN users req_u ON t.requester_hospital_id = req_u.id
      JOIN users prov_u ON t.provider_hospital_id = prov_u.id
      WHERE t.requester_hospital_id = $1 OR t.provider_hospital_id = $1
      ORDER BY t.created_at DESC;
    `;
    const result = await pool.query(query, [hospitalId]);
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch transfers error:', err);
    res.status(500).json({ error: 'Failed to fetch transfers.' });
  }
};

// UPDATE TRANSFER STATUS (Approve & Deduct Stock from Provider, Add to Requester)
export const updateTransferStatus = async (req, res) => {
  try {
    const { transferId } = req.params;
    const { status } = req.body; // 'Approved', 'Rejected'
    const hospitalId = req.user.id;

    const transferCheck = await pool.query('SELECT * FROM inter_hospital_transfers WHERE id = $1', [transferId]);
    if (transferCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Transfer request not found.' });
    }
    const transfer = transferCheck.rows[0];

    if (transfer.provider_hospital_id !== hospitalId) {
      return res.status(403).json({ error: 'Unauthorized to modify this transfer request.' });
    }

    if (status === 'Approved') {
      // Check if provider has enough units
      const stockCheck = await pool.query(
        `SELECT id, units_available FROM blood_inventory 
         WHERE hospital_id = $1 AND UPPER(TRIM(blood_group)) = UPPER(TRIM($2))`,
        [hospitalId, transfer.blood_group]
      );

      if (stockCheck.rows.length === 0 || stockCheck.rows[0].units_available < transfer.units_requested) {
        return res.status(400).json({ error: 'Insufficient stock available to fulfill this transfer.' });
      }

      // Deduct stock from provider
      await pool.query(
        `UPDATE blood_inventory SET units_available = units_available - $1 WHERE id = $2`,
        [transfer.units_requested, stockCheck.rows[0].id]
      );

      // Add stock to requester (Upsert)
      const reqStockCheck = await pool.query(
        `SELECT id FROM blood_inventory 
         WHERE hospital_id = $1 AND UPPER(TRIM(blood_group)) = UPPER(TRIM($2))`,
        [transfer.requester_hospital_id, transfer.blood_group]
      );

      if (reqStockCheck.rows.length > 0) {
        await pool.query(
          `UPDATE blood_inventory SET units_available = units_available + $1 WHERE id = $2`,
          [transfer.units_requested, reqStockCheck.rows[0].id]
        );
      } else {
        await pool.query(
          `INSERT INTO blood_inventory (hospital_id, blood_group, component_type, units_available) VALUES ($1, $2, 'Whole Blood', $3)`,
          [transfer.requester_hospital_id, transfer.blood_group, transfer.units_requested]
        );
      }
    }

    // Update transfer status
    const updateRes = await pool.query(
      `UPDATE inter_hospital_transfers SET status = $1 WHERE id = $2 RETURNING *;`,
      [status, transferId]
    );

    // Notify requester
    await pool.query(
      `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
      [
        transfer.requester_hospital_id,
        `🏥 Stock Transfer ${status}`,
        `Your request for ${transfer.units_requested} unit(s) of ${transfer.blood_group} has been ${status.toLowerCase()} by the provider hospital.`
      ]
    );

    io.emit('transfer_updated');

    res.json({ message: `Transfer request ${status.toLowerCase()} successfully!`, transfer: updateRes.rows[0] });
  } catch (err) {
    console.error('Update transfer status error:', err);
    res.status(500).json({ error: 'Failed to update transfer status.' });
  }
};