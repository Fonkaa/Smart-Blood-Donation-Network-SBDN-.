import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { sendOTPEmail } from '../config/mailer.js';
import { sendSMS } from '../services/smsService.js';

const ETH_PHONE_VARIANTS_REGEX = /^(?:\+251[79]\d{8}|0[79]\d{8})$/;

function extractEthPhoneVariants(rawInput) {
  const cleaned = String(rawInput || '').replace(/[\s()-]/g, '').trim();
  if (!ETH_PHONE_VARIANTS_REGEX.test(cleaned)) {
    return null;
  }

  const subscriber9 = cleaned.startsWith('+251')
    ? cleaned.slice(4) // 9 digits starting with 7 or 9
    : cleaned.slice(1); // 9 digits starting with 7 or 9

  return {
    local: `0${subscriber9}`,
    international: `+251${subscriber9}`,
  };
}

// Password reset limits (persisted in PostgreSQL on users table)
const OTP_RESEND_WAIT_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

// REGISTER USER OR HOSPITAL + NOTIFY ADMINS
export const register = async (req, res) => {
  try {
    const {
      role,
      name,
      email,
      password,
      phone,
      blood_group,
      date_of_birth,
      weight_kg,
      gender,
      address,
      hospital_name,
      license_number,
      latitude,
      longitude,
    } = req.body;

    // Admin accounts must never be created from the public sign-up form.
    if (!['donor', 'hospital'].includes(role)) {
      return res.status(400).json({ error: 'Invalid account type.' });
    }

    const trimmedName = String(name || '').trim();
    const trimmedEmail = String(email || '').trim().toLowerCase();
    const trimmedAddress = address ? String(address).trim() : null;
    const trimmedHospitalName = hospital_name ? String(hospital_name).trim() : null;

    if (!trimmedName) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    // Donors must be 18 or older and weigh at least 50 kg. Checked here too because the form can be bypassed.
    if (role === 'donor') {
      const birth = new Date(date_of_birth);
      const latestAllowed = new Date();
      latestAllowed.setFullYear(latestAllowed.getFullYear() - 18);
      if (!date_of_birth || Number.isNaN(birth.getTime()) || birth > latestAllowed) {
        return res.status(400).json({ error: 'Donors must be at least 18 years old.' });
      }
      const weight = parseFloat(weight_kg);
      if (Number.isNaN(weight) || weight < 50) {
        return res.status(400).json({ error: 'Donor weight must be at least 50 kg.' });
      }
    }

    if (role === 'hospital' && !trimmedHospitalName) {
      return res.status(400).json({ error: 'Hospital name is required.' });
    }

    const existingEmail = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [trimmedEmail]);
    if (existingEmail.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    const phoneVariants = extractEthPhoneVariants(phone);
    if (!phoneVariants) {
      return res.status(400).json({
        error: 'Phone number must be 9 digits after +251 (starting with 7 or 9) or 10 digits starting with 07 or 09.',
      });
    }
    const normalizedPhone = phoneVariants.international;

    const existingPhone = await pool.query(
      'SELECT id FROM users WHERE phone = $1 OR phone = $2',
      [phoneVariants.local, phoneVariants.international]
    );
    if (existingPhone.rows.length > 0) {
      return res.status(400).json({ error: 'Phone number already registered.' });
    }

    const normalizedLicense =
      role === 'hospital' && license_number ? String(license_number).trim().toUpperCase() : null;

    if (role === 'hospital' && !normalizedLicense) {
      return res.status(400).json({ error: 'Hospital license number is required.' });
    }

    if (normalizedLicense) {
      const existingLicense = await pool.query(
        'SELECT id FROM users WHERE UPPER(license_number) = $1',
        [normalizedLicense]
      );
      if (existingLicense.rows.length > 0) {
        return res.status(400).json({ error: 'License number already registered.' });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const query = `
      INSERT INTO users (
        role, name, email, password_hash, phone,
        blood_group, date_of_birth, weight_kg, gender, address,
        hospital_name, license_number, latitude, longitude
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING id, name, email, phone, role;
    `;

    const values = [
      role,
      trimmedName,
      trimmedEmail,
      hashedPassword,
      normalizedPhone,
      blood_group || null,
      date_of_birth || null,
      weight_kg || null,
      gender || null,
      trimmedAddress,
      trimmedHospitalName,
      normalizedLicense,
      latitude || 9.03,
      longitude || 38.74,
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
          `${trimmedName} (${trimmedEmail}) has joined the SBDN network.`,
        ]
      );
    }

    res.status(201).json({ message: 'Registration successful!', user: createdUser });
  } catch (err) {
    console.error('Registration error:', err);
    if (err.code === '23505') {
      const detail = String(err.detail || '').toLowerCase();
      if (detail.includes('phone')) {
        return res.status(400).json({ error: 'Phone number already registered.' });
      }
      if (detail.includes('license')) {
        return res.status(400).json({ error: 'License number already registered.' });
      }
      if (detail.includes('email')) {
        return res.status(400).json({ error: 'Email already registered.' });
      }
    }
    res.status(500).json({ error: 'Server error during registration.' });
  }
};

// LOGIN USER OR HOSPITAL (Supports Email or Phone with/without +251 country code)
export const login = async (req, res) => {
  try {
    const { email, phone, identifier, password } = req.body;

    const loginKey = (identifier || email || phone || '').trim();

    if (!loginKey || !password) {
      return res.status(400).json({ error: 'Please provide email/phone and password.' });
    }

    const phoneVariants = extractEthPhoneVariants(loginKey);
    const isEmail = loginKey.includes('@');

    if (!isEmail && !phoneVariants) {
      return res.status(400).json({
        error: 'Phone number must be 9 digits after +251 (starting with 7 or 9) or 10 digits starting with 07 or 09.',
      });
    }

    const searchPhoneLocal = phoneVariants ? phoneVariants.local : loginKey;
    const searchPhoneInternational = phoneVariants ? phoneVariants.international : loginKey;

    const result = await pool.query(
      'SELECT * FROM users WHERE LOWER(email) = LOWER($1) OR phone = $2 OR phone = $3',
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
      process.env.JWT_SECRET,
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
        phone: user.phone,
        is_verified: Boolean(user.is_verified),
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login.' });
  }
};

// 1. REQUEST PASSWORD RESET OTP (Supports Email or Phone with/without +251)
export const requestPasswordResetOTP = async (req, res) => {
  try {
    const { email, phone, identifier } = req.body;
    const searchKey = (identifier || email || phone || '').trim();

    if (!searchKey) {
      return res.status(400).json({ error: 'Please provide your registered email or phone number.' });
    }

    const phoneVariants = extractEthPhoneVariants(searchKey);
    const isEmail = searchKey.includes('@');

    if (!isEmail && !phoneVariants) {
      return res.status(400).json({
        error: 'Phone number must be 9 digits after +251 (starting with 7 or 9) or 10 digits starting with 07 or 09.',
      });
    }

    const searchPhoneLocal = phoneVariants ? phoneVariants.local : searchKey;
    const searchPhoneInternational = phoneVariants ? phoneVariants.international : searchKey;

    const userCheck = await pool.query(
      'SELECT id, name, email, phone, otp_last_sent_at FROM users WHERE LOWER(email) = LOWER($1) OR phone = $2 OR phone = $3',
      [searchKey, searchPhoneLocal, searchPhoneInternational]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'No user account found with this email or phone number.' });
    }

    const user = userCheck.rows[0];

    if (user.otp_last_sent_at && Date.now() - new Date(user.otp_last_sent_at).getTime() < OTP_RESEND_WAIT_MS) {
      return res.status(429).json({ error: 'Please wait one minute before requesting another code.' });
    }

    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const expiryTime = new Date(Date.now() + 10 * 60 * 1000);

    await pool.query(
      'UPDATE users SET reset_otp = $1, otp_expiry = $2, otp_failed_attempts = 0 WHERE id = $3',
      [otpCode, expiryTime, user.id]
    );

    // Send to both email and phone. It is enough for one of them to get through.
    const sends = [];
    if (user.email) sends.push((async () => sendOTPEmail(user.email, otpCode))());
    if (user.phone) {
      sends.push(sendSMS(user.phone, `[SBDN Security] Your password reset code is: ${otpCode}. Valid for 10 minutes.`));
    }

    const results = await Promise.allSettled(sends);
    const delivered = results.some(
      (r) => r.status === 'fulfilled' && r.value !== false && r.value?.success !== false
    );
    if (!delivered) {
      console.error('OTP delivery failed on every channel for user', user.id);
      return res.status(502).json({ error: 'We could not send the code. Please try again shortly.' });
    }
    await pool.query('UPDATE users SET otp_last_sent_at = NOW() WHERE id = $1', [user.id]);

    res.json({ message: 'OTP verification code successfully sent to your registered email and phone!' });
  } catch (err) {
    console.error('Request OTP error:', err);
    res.status(500).json({ error: 'Failed to process password reset request.' });
  }
};

// 2. VERIFY OTP & SET NEW PASSWORD (Supports Email or Phone with/without +251)
export const verifyOTPAndResetPassword = async (req, res) => {
  try {
    const { email, phone, identifier, otp, newPassword } = req.body;
    const searchKey = (identifier || email || phone || '').trim();

    if (!searchKey || !otp || !newPassword) {
      return res.status(400).json({ error: 'Please provide identifier, OTP code, and new password.' });
    }

    const phoneVariants = extractEthPhoneVariants(searchKey);
    const searchPhoneLocal = phoneVariants ? phoneVariants.local : searchKey;
    const searchPhoneInternational = phoneVariants ? phoneVariants.international : searchKey;

    const userCheck = await pool.query(
      'SELECT id, reset_otp, otp_expiry, otp_failed_attempts FROM users WHERE LOWER(email) = LOWER($1) OR phone = $2 OR phone = $3',
      [searchKey, searchPhoneLocal, searchPhoneInternational]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'ተጠቃሚ አልተገኘም። (User not found)' });
    }

    const user = userCheck.rows[0];

    if (!user.reset_otp || user.reset_otp !== String(otp).trim()) {
      const failures = Number(user.otp_failed_attempts || 0) + 1;
      if (user.reset_otp && failures >= OTP_MAX_ATTEMPTS) {
        await pool.query(
          'UPDATE users SET reset_otp = NULL, otp_expiry = NULL, otp_failed_attempts = 0 WHERE id = $1',
          [user.id]
        );
        return res.status(429).json({ error: 'Too many wrong attempts. Please request a new code.' });
      }
      await pool.query('UPDATE users SET otp_failed_attempts = $1 WHERE id = $2', [failures, user.id]);
      return res.status(400).json({ error: 'Invalid OTP verification code.' });
    }

    if (new Date() > new Date(user.otp_expiry)) {
      return res.status(400).json({ error: 'OTP code has expired. Please request a new one.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await pool.query(
      `UPDATE users
       SET password_hash = $1,
           reset_otp = NULL,
           otp_expiry = NULL,
           otp_failed_attempts = 0,
           otp_last_sent_at = NULL
       WHERE id = $2`,
      [hashedPassword, user.id]
    );

    res.json({ message: 'Password successfully reset! You can now log in with your new credentials.' });
  } catch (err) {
    console.error('Verify OTP error:', err);
    res.status(500).json({ error: 'Failed to reset password using OTP.' });
  }
};

// GET CURRENT AUTHENTICATED USER (keeps verification/profile state fresh)
export const getCurrentUser = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, phone, role, blood_group, hospital_name, license_number,
              is_verified, is_available, address, latitude, longitude, next_eligible_date
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get current user error:', err);
    res.status(500).json({ error: 'Failed to load account profile.' });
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