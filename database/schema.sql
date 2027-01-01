-- ============================================================================
-- Smart Blood Donation Network (SBDN) - PostgreSQL Schema
-- Exported from the live Neon PostgreSQL schema (neondb)
-- Run on a fresh PostgreSQL database: psql "$DATABASE_URL" -f database/schema.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL,
  phone VARCHAR(50),
  is_verified BOOLEAN DEFAULT false,
  blood_group VARCHAR(10),
  date_of_birth DATE,
  weight_kg NUMERIC(5, 2),
  gender VARCHAR(20),
  address TEXT,
  hospital_name VARCHAR(255),
  license_number VARCHAR(100),
  latitude NUMERIC(10, 8),
  longitude NUMERIC(11, 8),
  is_available BOOLEAN DEFAULT true,
  reward_points INTEGER DEFAULT 0,
  total_donations INTEGER DEFAULT 0,
  current_badge VARCHAR(100) DEFAULT 'Newcomer'::character varying,
  next_eligible_date TIMESTAMP,
  reset_otp VARCHAR(10),
  otp_expiry TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  otp_last_sent_at TIMESTAMP,
  otp_failed_attempts INTEGER DEFAULT 0,
  CONSTRAINT users_email_key UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS blood_inventory (
  id SERIAL PRIMARY KEY,
  hospital_id INTEGER,
  blood_group VARCHAR(10) NOT NULL,
  component_type VARCHAR(100) DEFAULT 'Whole Blood'::character varying,
  units_available INTEGER DEFAULT 0,
  batch_number VARCHAR(100),
  collected_at DATE,
  expiry_date DATE,
  low_stock_threshold INTEGER DEFAULT 2,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT blood_inventory_hospital_id_fkey FOREIGN KEY (hospital_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS blood_requests (
  id SERIAL PRIMARY KEY,
  hospital_id INTEGER,
  blood_group VARCHAR(10) NOT NULL,
  units_needed INTEGER NOT NULL,
  urgency_level VARCHAR(50),
  location VARCHAR(255),
  status VARCHAR(50) DEFAULT 'Active'::character varying,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  latitude NUMERIC(10, 6),
  longitude NUMERIC(10, 6),
  CONSTRAINT blood_requests_hospital_id_fkey FOREIGN KEY (hospital_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS emergency_responses (
  id SERIAL PRIMARY KEY,
  request_id INTEGER,
  donor_id INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT emergency_responses_donor_id_fkey FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT emergency_responses_request_id_fkey FOREIGN KEY (request_id) REFERENCES blood_requests(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS donation_appointments (
  id SERIAL PRIMARY KEY,
  request_id INTEGER,
  hospital_id INTEGER,
  donor_id INTEGER,
  appointment_date TIMESTAMP NOT NULL,
  status VARCHAR(50) DEFAULT 'Scheduled'::character varying,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT donation_appointments_donor_id_fkey FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT donation_appointments_hospital_id_fkey FOREIGN KEY (hospital_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT donation_appointments_request_id_fkey FOREIGN KEY (request_id) REFERENCES blood_requests(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS donations (
  id SERIAL PRIMARY KEY,
  donor_id INTEGER,
  hospital_id INTEGER,
  blood_request_id INTEGER,
  units_donated INTEGER DEFAULT 1,
  donation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT donations_blood_request_id_fkey FOREIGN KEY (blood_request_id) REFERENCES blood_requests(id) ON DELETE SET NULL,
  CONSTRAINT donations_donor_id_fkey FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT donations_hospital_id_fkey FOREIGN KEY (hospital_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS inter_hospital_transfers (
  id SERIAL PRIMARY KEY,
  requester_hospital_id INTEGER,
  provider_hospital_id INTEGER,
  blood_group VARCHAR(10) NOT NULL,
  units_requested INTEGER NOT NULL,
  status VARCHAR(50) DEFAULT 'Pending'::character varying,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT inter_hospital_transfers_provider_hospital_id_fkey FOREIGN KEY (provider_hospital_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT inter_hospital_transfers_requester_hospital_id_fkey FOREIGN KEY (requester_hospital_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rewards_badges (
  id SERIAL PRIMARY KEY,
  donor_id INTEGER,
  badge_name VARCHAR(100) NOT NULL,
  description TEXT,
  earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT rewards_badges_donor_id_fkey FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================================
-- Indexes & Uniqueness Guards
-- ============================================================================

-- Enforce unique hospital license numbers (case-insensitive, trimmed)
CREATE UNIQUE INDEX IF NOT EXISTS users_license_number_unique_idx
  ON users (UPPER(TRIM(license_number)))
  WHERE license_number IS NOT NULL AND TRIM(license_number) <> '';

-- Optional: enable after deduplicating any existing duplicate phone numbers
-- CREATE UNIQUE INDEX IF NOT EXISTS users_phone_unique_idx
--   ON users (phone)
--   WHERE phone IS NOT NULL AND TRIM(phone) <> '';

-- Prevent duplicate donor responses to the same emergency request
-- (Verify no duplicates exist before enabling on an existing database)
-- CREATE UNIQUE INDEX IF NOT EXISTS emergency_responses_request_donor_uidx
--   ON emergency_responses (request_id, donor_id);

-- Helpful lookup indexes for common queries
CREATE INDEX IF NOT EXISTS idx_users_role_blood_available
  ON users (role, blood_group, is_available);
CREATE INDEX IF NOT EXISTS idx_blood_requests_status_group
  ON blood_requests (status, blood_group, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON notifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_appointments_request_donor
  ON donation_appointments (request_id, donor_id);
CREATE INDEX IF NOT EXISTS idx_blood_inventory_hospital
  ON blood_inventory (hospital_id, blood_group);
CREATE INDEX IF NOT EXISTS idx_blood_inventory_expiry
  ON blood_inventory (hospital_id, expiry_date);
CREATE INDEX IF NOT EXISTS idx_transfers_hospitals
  ON inter_hospital_transfers (requester_hospital_id, provider_hospital_id);
