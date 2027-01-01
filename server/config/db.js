import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pkg;

if (!process.env.DATABASE_URL) {
  console.warn('Warning: DATABASE_URL is not set in environment variables.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false, // Required for Neon SSL connections
  },
  max: 10,
  idleTimeoutMillis: 20000, // Recycle idle clients every 20s before serverless/proxy drops them
  connectionTimeoutMillis: 30000, // Allow enough time for Neon serverless cold starts
  keepAlive: true,
});

// Prevent unhandled 'error' events on idle clients from crashing the server
pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err.message);
});

export default pool;