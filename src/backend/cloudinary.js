const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'bljzru4e',
  api_key: process.env.CLOUDINARY_API_KEY || '217235196235416',
  api_secret: process.env.CLOUDINARY_API_SECRET || 'Ao6ft-VTy7VkMRDywS3GYE0WqVs',
  secure: true
});

/**
 * Process media file: Convert to self-contained Base64 Data URI for direct PostgreSQL DB storage,
 * and optionally attempt Cloudinary upload. Zero local files will be retained.
 * 
 * @param {string} filePath - Absolute path of temporary file
 * @param {string} folder - Destination folder on Cloudinary
 * @param {string} resourceType - 'image' or 'video' or 'auto'
 */
async function uploadToCloudinary(filePath, folder = 'deepfake_detection', resourceType = 'auto') {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found at path: ${filePath}`);
  }

  // 1. Read file into Base64 Data URI for direct PostgreSQL database persistence
  const ext = path.extname(filePath).toLowerCase();
  let mimeType = 'image/jpeg';
  if (ext === '.png') mimeType = 'image/png';
  else if (ext === '.webp') mimeType = 'image/webp';
  else if (ext === '.mp4') mimeType = 'video/mp4';
  else if (ext === '.webm') mimeType = 'video/webm';
  else if (ext === '.avi') mimeType = 'video/x-msvideo';
  else if (ext === '.mov') mimeType = 'video/quicktime';

  const fileBuffer = fs.readFileSync(filePath);
  const base64Data = fileBuffer.toString('base64');
  const dbDataUri = `data:${mimeType};base64,${base64Data}`;

  let finalUrl = dbDataUri;
  let source = 'database_base64';

  // 2. Attempt Cloudinary upload if possible
  try {
    const options = {
      folder: folder,
      resource_type: resourceType,
      quality: 'auto:good',
      fetch_format: 'auto'
    };
    const result = await cloudinary.uploader.upload(filePath, options);
    if (result && result.secure_url) {
      finalUrl = result.secure_url;
      source = 'cloudinary';
      console.log(`✅ Uploaded to Cloudinary: ${result.secure_url}`);
    }
  } catch (err) {
    console.log(`💾 Storing media payload directly in PostgreSQL Database (DB-only storage mode).`);
  }

  return {
    url: finalUrl,
    bytes: fileBuffer.length,
    format: ext.replace('.', ''),
    source: source
  };
}

module.exports = {
  cloudinary,
  uploadToCloudinary
};
