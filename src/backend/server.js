const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { initDB, query } = require('./db');
const { uploadToCloudinary } = require('./cloudinary');
const {
  hashPassword,
  comparePassword,
  generateToken,
  setAuthCookie,
  clearAuthCookie,
  authenticateToken
} = require('./auth');
const { predictImage, predictVideo } = require('./predictor');
const cache = require('./cache');

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true // Crucial for HTTP-only cookies
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(process.env.COOKIE_SECRET));

const os = require('os');

// Note: No static local '/uploads' directory is exposed or used.
// All media payloads are stored directly in PostgreSQL as Base64 Data URIs / Cloudinary.

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, os.tmpdir());
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `thadam_ephemeral_${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg', 'image/png', 'image/webp', 'image/jpg',
    'video/mp4', 'video/avi', 'video/quicktime', 'video/x-matroska', 'video/webm'
  ];
  if (allowedTypes.includes(file.mimetype) || file.originalname.match(/\.(jpg|jpeg|png|webp|mp4|avi|mov|mkv|webm)$/i)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file format. Only images (jpg, png, webp) and videos (mp4, avi, mov, webm) are supported.'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB limit
});

// ----------------------------------------------------
// AUTHENTICATION ENDPOINTS
// ----------------------------------------------------

// POST /api/auth/register - Create account (minimal data: email & password)
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password || password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid email and password (minimum 6 characters).'
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'An account with this email address already exists.'
      });
    }

    const passwordHash = await hashPassword(password);
    const result = await query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, created_at',
      [normalizedEmail, passwordHash]
    );

    const user = result.rows[0];
    const token = generateToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      user: { id: user.id, email: user.email }
    });
  } catch (err) {
    console.error('Registration Error:', err);
    return res.status(500).json({ success: false, error: 'Internal server error during registration.' });
  }
});

// POST /api/auth/login - User login with HTTP-only cookie
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const result = await query('SELECT * FROM users WHERE email = $1', [normalizedEmail]);
    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    const user = result.rows[0];
    const isMatch = await comparePassword(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    const token = generateToken(user);
    setAuthCookie(res, token);

    return res.json({
      success: true,
      message: 'Logged in successfully.',
      user: { id: user.id, email: user.email }
    });
  } catch (err) {
    console.error('Login Error:', err);
    return res.status(500).json({ success: false, error: 'Internal server error during login.' });
  }
});

// POST /api/auth/logout - Clear session cookie
app.post('/api/auth/logout', (req, res) => {
  clearAuthCookie(res);
  return res.json({ success: true, message: 'Logged out successfully.' });
});

// GET /api/auth/me - Verify current user session
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const result = await query('SELECT id, email, created_at FROM users WHERE id = $1', [req.user.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }
    return res.json({ success: true, user: result.rows[0] });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Failed to fetch user state.' });
  }
});

// ----------------------------------------------------
// DEEPFAKE DETECTION & ANALYSIS ENDPOINTS
// ----------------------------------------------------

// POST /api/detect - Secured upload & deepfake analysis endpoint
app.post('/api/detect', authenticateToken, upload.single('file'), async (req, res) => {
  let localFilePath = null;

  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No image or video file uploaded.' });
    }

    localFilePath = req.file.path;
    const isVideo = req.file.mimetype.startsWith('video/') || req.file.originalname.match(/\.(mp4|avi|mov|mkv|webm)$/i);
    const mediaType = isVideo ? 'video' : 'image';

    console.log(`\n🚀 Starting Deepfake Detection for ${mediaType}: "${req.file.originalname}" (User ID: ${req.user.id})`);

    // 1. Run ML Prediction & Explainability pipeline
    const mlResult = isVideo
      ? await predictVideo(localFilePath)
      : await predictImage(localFilePath);

    // 2. Upload Original Media & Annotated Explanation Media to Cloudinary in compressed form
    console.log('☁️ Uploading compressed original media & explanation to Cloudinary...');
    const originalCloudinary = await uploadToCloudinary(localFilePath, 'deepfake_uploads', isVideo ? 'video' : 'image');
    
    // For video explanations or image explanations, upload annotated visualization
    const annotatedCloudinary = await uploadToCloudinary(mlResult.annotated_path, 'deepfake_explanations', 'image');

    // Check if user requested to persist the result in PostgreSQL DB
    const shouldSave = req.body.save_to_db !== 'false' && req.body.save_to_db !== false;
    let savedRecord = null;

    if (shouldSave) {
      console.log('💾 Saving analysis record & explanations into PostgreSQL DB...');
      const dbInsert = await query(
        `INSERT INTO analyses (
          user_id, file_name, media_type, original_cloudinary_url, annotated_cloudinary_url,
          verdict, confidence, fake_prob, real_prob, explanation_text, region_desc, details_json
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *`,
        [
          req.user.id,
          req.file.originalname,
          mediaType,
          originalCloudinary.url,
          annotatedCloudinary.url,
          mlResult.verdict,
          mlResult.confidence,
          mlResult.fake_prob,
          mlResult.real_prob,
          mlResult.explanation_text,
          mlResult.region_desc,
          JSON.stringify(mlResult.details)
        ]
      );
      savedRecord = dbInsert.rows[0];
      cache.del(`history_${req.user.id}`);
    } else {
      console.log('⚡ User opted out of saving to DB. Result will only be displayed in-memory.');
      savedRecord = {
        id: null,
        user_id: req.user.id,
        file_name: req.file.originalname,
        media_type: mediaType,
        original_cloudinary_url: originalCloudinary.url,
        annotated_cloudinary_url: annotatedCloudinary.url,
        verdict: mlResult.verdict,
        confidence: mlResult.confidence,
        fake_prob: mlResult.fake_prob,
        real_prob: mlResult.real_prob,
        explanation_text: mlResult.explanation_text,
        region_desc: mlResult.region_desc,
        details_json: mlResult.details,
        saved_to_db: false,
        created_at: new Date().toISOString()
      };
    }

    // Instantly wipe all temporary local files from local machine disk
    try {
      if (localFilePath && fs.existsSync(localFilePath)) {
        fs.unlinkSync(localFilePath);
      }
      if (mlResult.annotated_path && fs.existsSync(mlResult.annotated_path)) {
        fs.unlinkSync(mlResult.annotated_path);
      }
      // Clean up any temporary video explanation frames
      const outExpDir = path.join(__dirname, '../../out', 'video_explanations');
      if (fs.existsSync(outExpDir)) {
        const files = fs.readdirSync(outExpDir);
        for (const f of files) {
          try { fs.unlinkSync(path.join(outExpDir, f)); } catch (e) {}
        }
      }
      // Also clean up any lingering files in uploads/
      const uploadsDir = path.join(__dirname, 'uploads');
      if (fs.existsSync(uploadsDir)) {
        const upFiles = fs.readdirSync(uploadsDir);
        for (const uf of upFiles) {
          try { fs.unlinkSync(path.join(uploadsDir, uf)); } catch (e) {}
        }
      }
      console.log('🧹 Local machine cleanup complete: Zero media files retained on local disk.');
    } catch (cleanErr) {
      console.warn('Local cleanup notice:', cleanErr.message);
    }

    return res.json({
      success: true,
      message: shouldSave ? 'Analysis completed and stored in PostgreSQL DB.' : 'Analysis completed (in-memory mode).',
      data: savedRecord
    });

  } catch (err) {
    console.error('Detection Endpoint Error:', err);
    // Ensure cleanup even on error
    if (localFilePath && fs.existsSync(localFilePath)) {
      try { fs.unlinkSync(localFilePath); } catch (e) {}
    }
    return res.status(500).json({
      success: false,
      error: err.message || 'An error occurred during deepfake analysis.'
    });
  }
});

// POST /api/analyses/save - Save an unsaved analysis to PostgreSQL on demand
app.post('/api/analyses/save', authenticateToken, async (req, res) => {
  try {
    const {
      file_name,
      media_type,
      original_cloudinary_url,
      annotated_cloudinary_url,
      verdict,
      confidence,
      fake_prob,
      real_prob,
      explanation_text,
      region_desc,
      details_json
    } = req.body;

    const dbInsert = await query(
      `INSERT INTO analyses (
        user_id, file_name, media_type, original_cloudinary_url, annotated_cloudinary_url,
        verdict, confidence, fake_prob, real_prob, explanation_text, region_desc, details_json
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *`,
      [
        req.user.id,
        file_name || 'Uploaded Media',
        media_type || 'image',
        original_cloudinary_url,
        annotated_cloudinary_url,
        verdict,
        confidence,
        fake_prob,
        real_prob,
        explanation_text,
        region_desc,
        typeof details_json === 'object' ? JSON.stringify(details_json) : details_json
      ]
    );

    cache.del(`history_${req.user.id}`);

    return res.json({
      success: true,
      message: 'Analysis record successfully saved to PostgreSQL database.',
      data: dbInsert.rows[0]
    });
  } catch (err) {
    console.error('Save Analysis Error:', err);
    return res.status(500).json({ success: false, error: 'Failed to save analysis record.' });
  }
});

// GET /api/history - Fetch user analysis history with caching
app.get('/api/history', authenticateToken, async (req, res) => {
  try {
    const dataId = req.query.data_id;
    if (dataId) {
      const singleResult = await query(
        'SELECT * FROM analyses WHERE id = $1 AND user_id = $2',
        [dataId, req.user.id]
      );
      if (singleResult.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Analysis record not found.' });
      }
      return res.json({ success: true, data: singleResult.rows[0] });
    }

    const cacheKey = `history_${req.user.id}`;
    const cachedData = cache.get(cacheKey);

    if (cachedData) {
      return res.json({ success: true, data: cachedData, source: 'cache' });
    }

    const result = await query(
      'SELECT * FROM analyses WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );

    cache.set(cacheKey, result.rows, 300); // Cache for 5 minutes

    return res.json({ success: true, data: result.rows, source: 'db' });
  } catch (err) {
    console.error('Fetch History Error:', err);
    return res.status(500).json({ success: false, error: 'Failed to retrieve analysis history.' });
  }
});

// GET /api/history/:id - Fetch single analysis record by ID
app.get('/api/history/:id', authenticateToken, async (req, res) => {
  try {
    const analysisId = req.params.id;
    const result = await query(
      'SELECT * FROM analyses WHERE id = $1 AND user_id = $2',
      [analysisId, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Forensic record not found or access denied.' });
    }
    return res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    console.error('Fetch Single History Record Error:', err);
    return res.status(500).json({ success: false, error: 'Failed to fetch record.' });
  }
});

// GET /api/history/user/:userId - Fetch history for specific user ID or specific data_id
app.get('/api/history/user/:userId', authenticateToken, async (req, res) => {
  try {
    const targetUserId = parseInt(req.params.userId, 10);
    // Security check: only allow own user data
    if (req.user.id !== targetUserId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to view another user audit trail.' });
    }

    const dataId = req.query.data_id;
    if (dataId) {
      const singleResult = await query(
        'SELECT * FROM analyses WHERE id = $1 AND user_id = $2',
        [dataId, targetUserId]
      );
      if (singleResult.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Analysis record not found.' });
      }
      return res.json({ success: true, data: singleResult.rows[0] });
    }

    const result = await query(
      'SELECT * FROM analyses WHERE user_id = $1 ORDER BY created_at DESC',
      [targetUserId]
    );
    return res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Fetch User History Error:', err);
    return res.status(500).json({ success: false, error: 'Failed to retrieve user history.' });
  }
});

// DELETE /api/history/:id - Delete an analysis record
app.delete('/api/history/:id', authenticateToken, async (req, res) => {
  try {
    const analysisId = req.params.id;
    await query('DELETE FROM analyses WHERE id = $1 AND user_id = $2', [analysisId, req.user.id]);
    cache.del(`history_${req.user.id}`);
    return res.json({ success: true, message: 'Analysis entry deleted.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Failed to delete record.' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Global Error Handler:', err);
  res.status(500).json({ success: false, error: err.message || 'Internal Server Error' });
});

// Start Server and Initialize DB Schema
app.listen(PORT, async () => {
  try {
    await initDB();
    console.log(`\n======================================================`);
    console.log(`🔥 Deepfake Detection Express Backend is running on port ${PORT}`);
    console.log(`🔑 PostgreSQL connected & Cloudinary configured (bljzru4e)`);
    console.log(`======================================================\n`);
  } catch (err) {
    console.error('Failed to start backend server:', err);
  }
});
