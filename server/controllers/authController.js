import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { sendOTPEmail } from '../config/mailer.js';
import { sendSMS } from '../services/smsService.js';

// REGISTER USER OR HOSPITAL + NOTIFY ADMINS
export const register = async (req, res) => {
  try {
    const {
      role, name, email, password, phone,
      blood_group, date_of_birth, weight_kg, gender, address,
      hospital_name, license_number, latitude, longitude
    } = req.body;

    const existingUser = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const query = `
      INSERT INTO users (role, name, email, password_hash, phone, blood_group, date_of_birth, weight_kg, gender, address, hospital_name, license_number, latitude, longitude)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING id, name, email, role;
    `;
    
    const values = [
      role, name, email, hashedPassword, phone, 
      blood_group || null, date_of_birth || null, weight_kg || null, gender || null, address || null, 
      hospital_name || null, license_number || null, latitude || 9.0300, longitude || 38.7400
    ];

    const newUser = await pool.query(query, values);
    const createdUser = newUser.rows[0];

    const adminUsers = await pool.query("SELECT id FROM users WHERE role = 'admin'");
    for (const admin of adminUsers.rows) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`,
        [
          admin.id,
          `👤 New ${role.charAt(0).toUpperCase() + role.slice(1)} Registered`,
          `${name} (${email}) has joined the SBDN network.`
        ]
      );
    }

    res.status(201).json({ message: 'Registration successful!', user: createdUser });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Server error during registration.' });
  }
};

// LOGIN USER OR HOSPITAL (Supports Email or 10-digit Phone starting with 07/09)
// LOGIN USER OR HOSPITAL (Supports Email or Phone with/without +251 country code)
export const login = async (req, res) => {
  try {
    const { email, phone, identifier, password } = req.body;
    
    const loginKey = (identifier || email || phone || '').trim();

    if (!loginKey || !password) {
      return res.status(400).json({ error: 'Please provide email/phone and password.' });
    }

    let searchPhoneLocal = loginKey;
    let searchPhoneInternational = loginKey;

    // Handle Ethiopian phone number formats (07/09 vs +2517/+2519)
    const isPhone = /^\d+$/.test(loginKey);
    if (isPhone) {
      const ethPhoneRegex = /^(07|09)\d{8}$/;
      if (!ethPhoneRegex.test(loginKey)) {
        return res.status(400).json({ error: 'Phone number must be 10 digits and start with 07 or 09.' });
      }
      searchPhoneLocal = loginKey; // e.g., 0901072272
      searchPhoneInternational = `+251${loginKey.substring(1)}`; // e.g., +251901072272
    }

    // Query user by email, local phone, or international phone format ($1, $2, $3)
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1 OR phone = $2 OR phone = $3', 
      [loginKey, searchPhoneLocal, searchPhoneInternational]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email/phone or account not found.' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email/phone or password.' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role }, 
      process.env.JWT_SECRET || 'super_secret_jwt_key', 
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        blood_group: user.blood_group,
        hospital_name: user.hospital_name,
        email: user.email,
        phone: user.phone
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login.' });
  }
};



// 2. VERIFY OTP & SET NEW PASSWORD
// 2. VERIFY OTP & SET NEW PASSWORD (Supports Email or Phone identifiers)
export const verifyOTPAndResetPassword = async (req, res) => {
  try {
    const { email, phone, identifier, otp, newPassword } = req.body;
    const searchKey = (identifier || email || phone || '').trim();

    if (!searchKey || !otp || !newPassword) {
      return res.status(400).json({ error: 'Please provide identifier, OTP code, and new password.' });
    }

    let searchPhoneLocal = searchKey;
    let searchPhoneInternational = searchKey;

    const isPhone = /^\d+$/.test(searchKey);
    if (isPhone) {
      searchPhoneLocal = searchKey;
      searchPhoneInternational = `+251${searchKey.substring(1)}`;
    }

    // Query user matching email, local phone, or international phone format ($1, $2, $3)
    const userCheck = await pool.query(
      'SELECT id, reset_otp, otp_expiry FROM users WHERE email = $1 OR phone = $2 OR phone = $3', 
      [searchKey, searchPhoneLocal, searchPhoneInternational]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'ተጠቃሚ አልተገኘም። (User not found)' });
    }

    const user = userCheck.rows[0];

    if (!user.reset_otp || user.reset_otp !== otp.trim()) {
      return res.status(400).json({ error: 'Invalid OTP verification code.' });
    }

    if (new Date() > new Date(user.otp_expiry)) {
      return res.status(400).json({ error: 'OTP code has expired. Please request a new one.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password and clear OTP tokens using user ID
    await pool.query(
      'UPDATE users SET password_hash = $1, reset_otp = NULL, otp_expiry = NULL WHERE id = $2',
      [hashedPassword, user.id]
    );

    res.json({ message: 'Password successfully reset! You can now log in with your new credentials.' });
  } catch (err) {
    console.error('Verify OTP error:', err);
    res.status(500).json({ error: 'Failed to reset password using OTP.' });
  }
};

// Update donor availability status
export const updateAvailability = async (req, res) => {
  try {
    const donorId = req.user.id;
    const { is_available } = req.body;

    const query = `
      UPDATE users 
      SET is_available = $1 
      WHERE id = $2 AND role = 'donor'
      RETURNING id, name, is_available;
    `;
    const result = await pool.query(query, [is_available, donorId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Donor not found.' });
    }

    res.json({ message: 'Availability status updated successfully!', user: result.rows[0] });
  } catch (err) {
    console.error('Update availability error:', err);
    res.status(500).json({ error: 'Failed to update availability.' });
  }
};
// 1. REQUEST PASSWORD RESET OTP (Supports Email or Phone)
export const requestPasswordResetOTP = async (req, res) => {
  try {
    const { email, phone, identifier } = req.body;
    const searchKey = (identifier || email || phone || '').trim();

    if (!searchKey) {
      return res.status(400).json({ error: 'Please provide your registered email or phone number.' });
    }

    let searchPhoneLocal = searchKey;
    let searchPhoneInternational = searchKey;

    const isPhone = /^\d+$/.test(searchKey);
    if (isPhone) {
      const ethPhoneRegex = /^(07|09)\d{8}$/;
      if (!ethPhoneRegex.test(searchKey)) {
        return res.status(400).json({ error: 'Phone number must be 10 digits and start with 07 or 09.' });
      }
      searchPhoneLocal = searchKey;
      searchPhoneInternational = `+251${searchKey.substring(1)}`;
    }

    const userCheck = await pool.query(
      'SELECT id, name, email, phone FROM users WHERE email = $1 OR phone = $2 OR phone = $3', 
      [searchKey, searchPhoneLocal, searchPhoneInternational]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'No user account found with this email or phone number.' });
    }

    const user = userCheck.rows[0];
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiryTime = new Date(Date.now() + 10 * 60 * 1000);

    await pool.query(
      'UPDATE users SET reset_otp = $1, otp_expiry = $2 WHERE id = $3',
      [otpCode, expiryTime, user.id]
    );

    const emailPromise = user.email ? sendOTPEmail(user.email, otpCode).catch(() => {}) : Promise.resolve();
    const smsPromise = user.phone ? sendSMS(user.phone, `[SBDN Security] Your password reset code is: ${otpCode}. Valid for 10 minutes.`).catch(() => {}) : Promise.resolve();

    await Promise.allSettled([emailPromise, smsPromise]);

    res.json({ message: 'OTP verification code successfully sent to your registered email and phone!' });
  } catch (err) {
    console.error('Request OTP error:', err);
    res.status(500).json({ error: 'Failed to process password reset request.' });
  }
};