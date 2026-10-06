# Deepfake Image & Video Detection System 🔍🤖

A high-performance, Explainable AI (XAI) deep learning system designed to detect Deepfake Images and Deepfake Videos using **EfficientNet-B0 Convolutional Neural Networks (CNN)**, **Grad-CAM Heatmap Visualization**, and **Visual Artifact Bounding Box Marking**.

---

## 📊 Performance Overview

- **Image Deepfake Detector**: **94.50% Test Accuracy** | **98.91% ROC-AUC** | **93.09% F1-Score**
- **Video Deepfake Detector**: **98.75% Test Accuracy** | **99.64% ROC-AUC** | **99.28% F1-Score**

---

## 🏗 Project Architecture

```text
package/
├── raw_data/                       # Tracked in Git: Original raw image and video keyframe datasets
│   ├── dataset-1/                  # Fake faces & Real faces images
│   ├── dataset-2/                  # Diffusion, GAN, Photoshop & Real train/val/test images
│   └── video_dataset/              # Extracted keyframes for fake and real videos
├── processed_data/                 # Git Ignored: Standardized 224x224 RGB image & video dataset splits
├── out/                            # Trained model checkpoints & visual prediction outputs
│   ├── deepfake_image_detector.pth # Trained Image CNN Model Checkpoint
│   ├── deepfake_video_detector.pth # Trained Video CNN Model Checkpoint
│   ├── explanation.jpg             # Output Grad-CAM visual image with artifact bounding box
│   └── video_explanations/         # Flagged video keyframe heatmaps
├── report/                         # Training evaluation & metric text reports
│   ├── deepfake_image_model_report.txt
│   └── deepfake_video_model_report.txt
├── src/
│   ├── backend/                    # Core Python ML Engine
│   └── frontend/                   # UI Application (Future Frontend Integration)
├── preprocess.py                   # Data preprocessing pipeline
├── train_image_model.py            # Image model training script
├── train_video_model.py            # Video model training script
├── .gitignore                      # Git configuration (tracks raw_data, ignores processed_data & venv)
└── README.md                       # Documentation
```

---

## 🚀 Step-by-Step Installation & Setup Guide

Follow these step-by-step commands in your terminal (PowerShell for Windows):

### Step 1: Open Terminal & Navigate to Project Directory
```powershell
cd "d:\college related\SEM5\Laboratory courses\ML lab\package"
```

### Step 2: Create Python Virtual Environment (`venv`)
Create a dedicated virtual environment inside your project folder:
```powershell
py -3.13 -m venv venv
```

### Step 3: Install Required Dependencies

#### A. Install PyTorch with CUDA GPU Support (NVIDIA GPU Acceleration)
```powershell
.\venv\Scripts\python.exe -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cu124
```

#### B. Install Image & Data Processing Utility Packages
```powershell
.\venv\Scripts\python.exe -m pip install opencv-python pillow tqdm matplotlib seaborn scikit-learn
```

---

## ⚙️ Step-by-Step Execution Workflow

### Step 4: Preprocess Image & Video Datasets
Validates, standardizes, resizes all raw images and video keyframes to `224x224 RGB`, and creates structured dataset splits:
```powershell
.\venv\Scripts\python.exe preprocess.py
```
*Outputs dataset manifest to `processed_data/preprocessing_summary.json`.*

---

### Step 5: Train Deepfake Image Model
Trains the EfficientNet-B0 CNN model on combined Image Datasets (`dataset-1` + `dataset-2`):
```powershell
.\venv\Scripts\python.exe train_image_model.py
```
- **Saved Model**: `out/deepfake_image_detector.pth`
- **Saved Report**: `report/deepfake_image_model_report.txt`

---

### Step 6: Train Deepfake Video Model
Trains the EfficientNet-B0 CNN model on Video Keyframe Sequences (`video_dataset`):
```powershell
.\venv\Scripts\python.exe train_video_model.py
```
- **Saved Model**: `out/deepfake_video_detector.pth`
- **Saved Report**: `report/deepfake_video_model_report.txt`

---

## 🔍 Inference & Explainable AI (Grad-CAM) Commands

### Step 7: Test Image Deepfake Detection & Visual Marking
Runs inference on any image file, computes Grad-CAM heatmaps, draws a **red bounding box around detected manipulation artifacts**, and displays probability breakdown:

```powershell
.\venv\Scripts\python.exe out/predict.py --image_path "processed_data/images/test/fake/d1_fake_fake_9099.jpg"
```

**Output**:
- **Console**: Prediction Verdict, Confidence Score, Fake Probability, Real Probability, Anomaly Region Description.
- **Annotated Image Saved**: `out/explanation.jpg`

---

### Step 8: Test Video Deepfake Detection & Timestamp Timeline Marking
Processes an input video file (`.mp4`, `.avi`, `.mov`), extracts keyframes into a temporary `temp/` folder at runtime, computes timestamp timelines, generates Grad-CAM artifact markings, and **automatically cleans up `temp/`**:

```powershell
.\venv\Scripts\python.exe out/predict_video.py --video_path "D:\path\to\your\video.mp4"
```

**Output**:
- **Console**: Overall Video Verdict (`DEEPFAKE VIDEO` vs `REAL VIDEO`), Overall Confidence, Peak Fake Score, and **Timestamp Breakdown Table** (`00:00.00s`, `00:01.00s`, etc.).
- **Annotated Keyframes Saved**: `out/video_explanations/`
- **Temporary Dir**: `temp/` folder deleted automatically after output.

---

## 📄 Git Configuration Summary (`.gitignore`)

- ✅ **Tracked in Git**: `raw_data/` (Original raw datasets).
- ❌ **Ignored in Git**: `processed_data/` (Preprocessed data cache), `venv/` (Virtual environment), `temp/` (Runtime temp folder), Python cache files (`__pycache__`, `.pyc`).
