import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { sendOTPEmail } from '../config/mailer.js';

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

// LOGIN USER OR HOSPITAL
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password.' });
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
        hospital_name: user.hospital_name
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login.' });
  }
};

// 1. REQUEST PASSWORD RESET OTP
export const requestPasswordResetOTP = async (req, res) => {
  try {
    const { email } = req.body;

    const userCheck = await pool.query('SELECT id, name FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'No user account found with this email address.' });
    }

    // Generate 6-digit random OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiryTime = new Date(Date.now() + 10 * 60 * 1000); // Valid for 10 minutes

    // Store OTP in database
    await pool.query(
      'UPDATE users SET reset_otp = $1, otp_expiry = $2 WHERE email = $3',
      [otpCode, expiryTime, email]
    );

    // Send via email with isolated exception handling
    try {
      const sent = await sendOTPEmail(email, otpCode);
      if (!sent) {
        console.error('Mailer returned false for email:', email);
        return res.status(500).json({ error: 'Failed to send OTP email. Please check SMTP configuration.' });
      }
    } catch (mailErr) {
      console.error('Fatal Mailer Exception:', mailErr);
      return res.status(500).json({ error: `SMTP Exception: ${mailErr.message}` });
    }

    res.json({ message: 'OTP verification code successfully sent to your email!' });
  } catch (err) {
    console.error('Request OTP outer catch error:', err);
    res.status(500).json({ error: 'Failed to process password reset request.' });
  }
};

// 2. VERIFY OTP & SET NEW PASSWORD
export const verifyOTPAndResetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const userCheck = await pool.query('SELECT id, reset_otp, otp_expiry FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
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

    // Update password and clear OTP tokens
    await pool.query(
      'UPDATE users SET password_hash = $1, reset_otp = NULL, otp_expiry = NULL WHERE email = $2',
      [hashedPassword, email]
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