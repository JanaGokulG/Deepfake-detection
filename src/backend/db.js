const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'jana',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'deepfake_db',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

async function initDB() {
  const client = await pool.connect();
  try {
    console.log('📦 Initializing PostgreSQL Database Schema...');

    // 1. Users table (strictly minimal data collection: id, email, password_hash, created_at)
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Analyses table (stores media URLs, verdict, probability scores, explanations)
    await client.query(`
      CREATE TABLE IF NOT EXISTS analyses (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        file_name VARCHAR(255) NOT NULL,
        media_type VARCHAR(50) NOT NULL,
        original_cloudinary_url TEXT,
        annotated_cloudinary_url TEXT,
        verdict VARCHAR(50) NOT NULL,
        confidence NUMERIC(5, 2) NOT NULL,
        fake_prob NUMERIC(5, 2) NOT NULL,
        real_prob NUMERIC(5, 2) NOT NULL,
        explanation_text TEXT NOT NULL,
        region_desc TEXT,
        details_json JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('✅ PostgreSQL Database Schema initialized successfully!');
  } catch (err) {
    console.error('❌ Error initializing database schema:', err);
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  initDB
};
