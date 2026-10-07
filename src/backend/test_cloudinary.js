const cloudinary = require('cloudinary').v2;

// Candidate cloud names to check
const candidates = [
  'janagokulg',
  'janagokul',
  'jana',
  'deepfake',
  'deepfake-detection',
  'ml-lab',
  'dvw0pxqzx',
  'dvy0pxqzx',
  'df-cloud',
  'jana-gokul'
];

async function checkCloudinary() {
  const apiKey = '217235196235416';
  const apiSecret = 'Ao6ft-VTy7VkMRDywS3GYE0WqVs';

  console.log('Testing Cloudinary credentials...');

  for (const name of candidates) {
    cloudinary.config({
      cloud_name: name,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true
    });

    try {
      const res = await cloudinary.api.ping();
      console.log(`✅ MATCH FOUND! cloud_name: "${name}" ->`, res);
      return name;
    } catch (err) {
      if (err && err.message && err.message.includes('cloud_name mismatch')) {
        // keep trying
      } else {
        console.log(`Cloud name "${name}" response:`, err.message || err);
      }
    }
  }

  console.log('⚠️ Could not match cloud_name automatically among list of common candidates.');
  console.log('You can set CLOUDINARY_CLOUD_NAME in .env file!');
  return null;
}

checkCloudinary();
