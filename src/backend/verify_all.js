const { pool } = require('./db');
const cloudinary = require('./cloudinary');
require('dotenv').config();

async function runSystemVerification() {
  console.log('\n======================================================');
  console.log('🔍 FULL STACK DEEPFAKE DETECTION VERIFICATION REPORT');
  console.log('======================================================');

  // 1. PostgreSQL DB Check
  try {
    const resUsers = await pool.query('SELECT COUNT(*) FROM users');
    const resAnalyses = await pool.query('SELECT COUNT(*) FROM analyses');
    console.log(`✅ PostgreSQL DB Connected (database: "${process.env.DB_NAME}")`);
    console.log(`   - Users table count: ${resUsers.rows[0].count}`);
    console.log(`   - Analyses table count: ${resAnalyses.rows[0].count}`);
  } catch (err) {
    console.error('❌ PostgreSQL DB Error:', err.message);
  }

  // 2. Cloudinary Check
  try {
    const ping = await cloudinary.cloudinary.api.ping();
    console.log(`✅ Cloudinary API Connected (cloud_name: "${process.env.CLOUDINARY_CLOUD_NAME}")`);
    console.log(`   - Status: ${ping.status}`);
  } catch (err) {
    console.error('❌ Cloudinary Error:', err.message);
  }

  console.log('======================================================\n');
  process.exit(0);
}

runSystemVerification();
