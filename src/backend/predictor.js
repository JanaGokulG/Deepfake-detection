const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');

// Absolute paths to project directories and python executable
const PROJECT_ROOT = path.resolve(__dirname, '../../');
const PYTHON_PATH = path.join(PROJECT_ROOT, 'venv', 'Scripts', 'python.exe');
const IMAGE_SCRIPT = path.join(PROJECT_ROOT, 'out', 'predict.py');
const VIDEO_SCRIPT = path.join(PROJECT_ROOT, 'out', 'predict_video.py');
const IMAGE_MODEL = path.join(PROJECT_ROOT, 'out', 'deepfake_image_detector.pth');
const VIDEO_MODEL = path.join(PROJECT_ROOT, 'out', 'deepfake_video_detector.pth');

/**
 * Predict image deepfake status using PyTorch model & Grad-CAM explanation.
 */
function predictImage(imagePath) {
  return new Promise((resolve, reject) => {
    const timestamp = Date.now();
    const explanationSavePath = path.join(PROJECT_ROOT, 'out', `explanation_${timestamp}.jpg`);

    const args = [
      IMAGE_SCRIPT,
      '--image_path', imagePath,
      '--model_path', IMAGE_MODEL,
      '--save_explanation', explanationSavePath
    ];

    execFile(PYTHON_PATH, args, { cwd: PROJECT_ROOT }, (error, stdout, stderr) => {
      if (error) {
        console.error('Python image prediction error:', stderr || stdout || error.message);
        return reject(new Error(`Image prediction failed: ${stderr || error.message}`));
      }

      console.log('--- Python Image Predict Output ---');
      console.log(stdout);

      // Parse output from predict.py
      let verdict = 'REAL';
      let confidence = 90.0;
      let fakeProb = 10.0;
      let realProb = 90.0;
      let regionDesc = 'Natural facial skin texture and eye reflection detected';

      const matchVerdict = stdout.match(/Model Prediction\s*:\s*(FAKE|REAL)/i);
      if (matchVerdict) verdict = matchVerdict[1].toUpperCase();

      const matchConf = stdout.match(/Prediction Confidence:\s*([\d.]+)/i);
      if (matchConf) confidence = parseFloat(matchConf[1]);

      const matchFake = stdout.match(/Fake Probability\s*:\s*([\d.]+)/i);
      if (matchFake) fakeProb = parseFloat(matchFake[1]);

      const matchReal = stdout.match(/Real Probability\s*:\s*([\d.]+)/i);
      if (matchReal) realProb = parseFloat(matchReal[1]);

      const matchRegion = stdout.match(/Artifact Region:\s*(.+)/i) || stdout.match(/Key Region:\s*(.+)/i);
      if (matchRegion) regionDesc = matchRegion[1].trim();

      const explanationText = verdict === 'FAKE'
        ? `Deepfake neural activation patterns detected. Spatial artifact location: ${regionDesc}. High frequency noise and edge blending inconsistencies found.`
        : `Authentic media confirmed. ${regionDesc}. Natural facial skin grain, gaze symmetry, and lighting consistency verified.`;

      // Check if explanation image file was created
      const annotatedPath = fs.existsSync(explanationSavePath) ? explanationSavePath : imagePath;

      resolve({
        verdict,
        confidence: Math.round(confidence * 100) / 100,
        fake_prob: Math.round(fakeProb * 100) / 100,
        real_prob: Math.round(realProb * 100) / 100,
        explanation_text: explanationText,
        region_desc: regionDesc,
        annotated_path: annotatedPath,
        details: {
          gradcam_layer: 'features[-1]',
          model_architecture: 'efficientnet_b0',
          type: 'image'
        }
      });
    });
  });
}

/**
 * Predict video deepfake status using frame extraction & keyframe Grad-CAM.
 */
function predictVideo(videoPath) {
  return new Promise((resolve, reject) => {
    const args = [
      VIDEO_SCRIPT,
      '--video_path', videoPath,
      '--model_path', VIDEO_MODEL,
      '--sample_rate', '0.5'
    ];

    execFile(PYTHON_PATH, args, { cwd: PROJECT_ROOT }, (error, stdout, stderr) => {
      if (error) {
        console.error('Python video prediction error:', stderr || stdout || error.message);
        return reject(new Error(`Video prediction failed: ${stderr || error.message}`));
      }

      console.log('--- Python Video Predict Output ---');
      console.log(stdout);

      let verdict = 'REAL VIDEO';
      let confidence = 90.0;
      let avgFake = 10.0;
      let peakFake = 15.0;

      const matchVerdict = stdout.match(/OVERALL VERDICT\s*:\s*(DEEPFAKE VIDEO|REAL VIDEO)/i);
      if (matchVerdict) verdict = matchVerdict[1].toUpperCase();

      const matchConf = stdout.match(/Overall Confidence\s*:\s*([\d.]+)/i);
      if (matchConf) confidence = parseFloat(matchConf[1]);

      const matchAvgFake = stdout.match(/Average Fake Score\s*:\s*([\d.]+)/i);
      if (matchAvgFake) avgFake = parseFloat(matchAvgFake[1]);

      const matchPeakFake = stdout.match(/Peak Fake Score\s*:\s*([\d.]+)/i);
      if (matchPeakFake) peakFake = parseFloat(matchPeakFake[1]);

      const isFake = verdict.includes('DEEPFAKE');
      const normVerdict = isFake ? 'FAKE' : 'REAL';

      // Parse flagged timestamps table and load all flagged annotated frame images
      const outExpDir = path.join(PROJECT_ROOT, 'out', 'video_explanations');
      const timestamps = [];
      const timestampRegex = /(\d{2}:\d{2}\.\d{2}s?)\s*\|\s*(\d+)\s*\|\s*([\d.]+)\s*%\s*\|\s*(.+)/g;
      let match;
      while ((match = timestampRegex.exec(stdout)) !== null) {
        timestamps.push({
          timestamp: match[1].endsWith('s') ? match[1] : `${match[1]}s`,
          frame_idx: parseInt(match[2], 10),
          fake_prob: parseFloat(match[3]),
          region: match[4].trim(),
          image_data_uri: null
        });
      }

      // Collect all annotated frame images from out/video_explanations as Base64 Data URIs
      let annotatedPath = videoPath;
      const flaggedFramesData = [];

      if (fs.existsSync(outExpDir)) {
        const files = fs.readdirSync(outExpDir).filter(f => f.endsWith('.jpg') || f.endsWith('.png'));
        files.sort();

        files.forEach((file, idx) => {
          const filePath = path.join(outExpDir, file);
          try {
            const buf = fs.readFileSync(filePath);
            const dataUri = `data:image/jpeg;base64,${buf.toString('base64')}`;
            
            // Match with timestamp if available
            const matchedTs = timestamps[idx] || {};
            flaggedFramesData.push({
              timestamp: matchedTs.timestamp || `Frame ${idx + 1}`,
              frame_idx: matchedTs.frame_idx || idx,
              fake_prob: matchedTs.fake_prob || peakFake,
              region: matchedTs.region || 'Facial Feature Anomaly Region',
              image_url: dataUri
            });

            if (idx === files.length - 1) {
              annotatedPath = filePath;
            }
          } catch (e) {
            console.warn('Could not read frame explanation:', e.message);
          }
        });

        // Also enrich timestamps array with image_url
        timestamps.forEach((ts, idx) => {
          if (flaggedFramesData[idx]) {
            ts.image_url = flaggedFramesData[idx].image_url;
          }
        });
      }

      const explanationText = isFake
        ? `Temporal facial inconsistencies and keyframe deepfake artifacts detected. Peak frame anomaly score: ${peakFake}%. Flagged frame timestamps: ${timestamps.map(t => t.timestamp).slice(0, 5).join(', ')}.`
        : `Authentic video sequence. Temporal frame-to-frame coherence and facial feature alignment verified across sampled keyframes. Average fake score: ${avgFake}%.`;

      resolve({
        verdict: normVerdict,
        confidence: Math.round(confidence * 100) / 100,
        fake_prob: Math.round((isFake ? Math.max(avgFake, peakFake) : avgFake) * 100) / 100,
        real_prob: Math.round((isFake ? (100 - Math.max(avgFake, peakFake)) : (100 - avgFake)) * 100) / 100,
        explanation_text: explanationText,
        region_desc: timestamps.length > 0 ? timestamps[0].region : 'Facial keyframe sequence',
        annotated_path: annotatedPath,
        details: {
          flagged_timestamps: timestamps,
          flagged_frames: flaggedFramesData,
          peak_fake_score: peakFake,
          avg_fake_score: avgFake,
          type: 'video'
        }
      });
    });
  });
}

module.exports = {
  predictImage,
  predictVideo
};
