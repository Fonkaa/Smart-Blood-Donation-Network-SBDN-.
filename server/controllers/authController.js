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

    const existingEmail = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    if (existingEmail.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    const phoneVariants = extractEthPhoneVariants(phone);
    const normalizedPhone = phoneVariants ? phoneVariants.international : String(phone || '').trim();

    if (phoneVariants) {
      const existingPhone = await pool.query(
        'SELECT id FROM users WHERE phone = $1 OR phone = $2',
        [phoneVariants.local, phoneVariants.international]
      );
      if (existingPhone.rows.length > 0) {
        return res.status(400).json({ error: 'Phone number already registered.' });
      }
    }

    const normalizedLicense =
      role === 'hospital' && license_number ? String(license_number).trim().toUpperCase() : null;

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
      name,
      email,
      hashedPassword,
      normalizedPhone,
      blood_group || null,
      date_of_birth || null,
      weight_kg || null,
      gender || null,
      address || null,
      hospital_name || null,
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
          `ðŸ‘¤ New ${role.charAt(0).toUpperCase() + role.slice(1)} Registered`,
          `${name} (${email}) has joined the SBDN network.`,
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
        phone: user.phone,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login.' });
  }
};