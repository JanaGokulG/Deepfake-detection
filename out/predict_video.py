import os
import sys
import shutil
import argparse
import time
import cv2
import numpy as np
import torch
import torch.nn as nn
from torchvision import transforms, models
from PIL import Image

# Ensure PyTorch model cache stays inside local project directory (D:) instead of C: drive
os.environ["TORCH_HOME"] = os.path.abspath("venv/cache")
os.environ["HF_HOME"] = os.path.abspath("venv/cache")

TEMP_DIR = "temp"
OUT_EXPLANATION_DIR = os.path.join("out", "video_explanations")

def load_video_model(model_path, device):
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Video model checkpoint not found at {model_path}")
        
    checkpoint = torch.load(model_path, map_location=device)
    arch = checkpoint.get('architecture', 'efficientnet_b0')
    
    model = models.efficientnet_b0(weights=None)
    in_features = model.classifier[1].in_features
    model.classifier[1] = nn.Linear(in_features, 1)
    
    model.load_state_dict(checkpoint['model_state_dict'])
    model.to(device)
    model.eval()
    return model, arch

def extract_keyframes_from_video(video_path, temp_folder, sample_rate_sec=1.0):
    os.makedirs(temp_folder, exist_ok=True)
    
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise ValueError(f"Could not open video file: {video_path}")
        
    fps = cap.get(cv2.CAP_PROP_FPS)
    if fps <= 0:
        fps = 30.0
        
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    duration_sec = total_frames / fps if fps > 0 else 0
    
    frame_interval = max(1, int(fps * sample_rate_sec))
    extracted_frames = []
    
    frame_idx = 0
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
            
        if frame_idx % frame_interval == 0:
            timestamp_sec = frame_idx / fps
            frame_fname = f"frame_{frame_idx:06d}_sec_{timestamp_sec:.2f}.jpg"
            frame_save_path = os.path.join(temp_folder, frame_fname)
            cv2.imwrite(frame_save_path, frame)
            extracted_frames.append({
                "path": frame_save_path,
                "frame_idx": frame_idx,
                "timestamp_sec": timestamp_sec,
                "raw_frame": frame
            })
            
        frame_idx += 1
        
    cap.release()
    return extracted_frames, fps, total_frames, duration_sec

def explain_and_mark_frame(item, model, arch, device, fake_prob):
    raw_img = item["raw_frame"]
    orig_h, orig_w = raw_img.shape[:2]
    rgb_img = cv2.cvtColor(raw_img, cv2.COLOR_BGR2RGB)
    
    # Hooks for Grad-CAM
    activations = []
    gradients = []

    def forward_hook(module, input, output):
        activations.append(output)

    def backward_hook(module, grad_in, grad_out):
        gradients.append(grad_out[0])

    target_layer = model.features[-1]
    handle_fwd = target_layer.register_forward_hook(forward_hook)
    handle_bwd = target_layer.register_full_backward_hook(backward_hook)

    transform = transforms.Compose([
        transforms.ToPILImage(),
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])
    
    tensor_img = transform(rgb_img).unsqueeze(0).to(device)
    tensor_img.requires_grad = True

    output = model(tensor_img)
    prob = torch.sigmoid(output).item()
    
    model.zero_grad()
    target_score = output[0, 0] if prob > 0.5 else -output[0, 0]
    target_score.backward()

    handle_fwd.remove()
    handle_bwd.remove()

    if not activations or not gradients:
        return item["path"], "No region details"

    act = activations[0].detach().cpu().numpy()[0]
    grad = gradients[0].detach().cpu().numpy()[0]

    weights = np.mean(grad, axis=(1, 2))
    cam = np.zeros(act.shape[1:], dtype=np.float32)

    for i, w in enumerate(weights):
        cam += w * act[i]

    cam = np.maximum(cam, 0)
    if np.max(cam) > 0:
        cam = cam / np.max(cam)

    cam_resized = cv2.resize(cam, (orig_w, orig_h))
    heatmap = np.uint8(255 * cam_resized)
    colored_heatmap = cv2.applyColorMap(heatmap, cv2.COLORMAP_JET)

    overlay = cv2.addWeighted(raw_img, 0.6, colored_heatmap, 0.4, 0)

    _, thresh = cv2.threshold(heatmap, 150, 255, cv2.THRESH_BINARY)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    spatial_desc = "Central Area"
    if contours:
        largest_contour = max(contours, key=cv2.contourArea)
        x, y, w, h = cv2.boundingRect(largest_contour)
        
        center_x, center_y = x + w//2, y + h//2
        rel_x, rel_y = center_x / orig_w, center_y / orig_h
        
        loc_y = "Upper" if rel_y < 0.35 else ("Lower" if rel_y > 0.65 else "Mid")
        loc_x = "Left" if rel_x < 0.35 else ("Right" if rel_x > 0.65 else "Center")
        spatial_desc = f"{loc_y}-{loc_x} Facial Feature Region"

        cv2.rectangle(overlay, (x, y), (x + w, y + h), (0, 0, 255), 3)
        tag_text = f"DEEPFAKE ARTIFACT ({fake_prob*100:.1f}%)"
        cv2.putText(overlay, tag_text, (x, max(20, y - 8)), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 0, 255), 2, cv2.LINE_AA)

    # Banner text with timestamp
    cv2.rectangle(overlay, (0, 0), (orig_w, 42), (0, 0, 180), -1)
    sec = item["timestamp_sec"]
    m, s = divmod(int(sec), 60)
    time_str = f"{m:02d}:{s:02d}.{int((sec%1)*100):02d}"
    banner = f"TIME: {time_str}s (Frame #{item['frame_idx']}) | FAKE CONF: {fake_prob*100:.1f}%"
    cv2.putText(overlay, banner, (10, 27), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2, cv2.LINE_AA)

    os.makedirs(OUT_EXPLANATION_DIR, exist_ok=True)
    out_fname = f"flagged_sec_{item['timestamp_sec']:.2f}s.jpg"
    annotated_path = os.path.join(OUT_EXPLANATION_DIR, out_fname)
    cv2.imwrite(annotated_path, overlay)

    return annotated_path, spatial_desc

def main():
    parser = argparse.ArgumentParser(description="Deepfake Video Detection & Keyframe Artifact Explanation Pipeline")
    parser.add_argument("--video_path", type=str, required=True, help="Path to input video file (.mp4, .avi, etc.)")
    parser.add_argument("--model_path", type=str, default="out/deepfake_video_detector.pth", help="Path to trained video CNN checkpoint")
    parser.add_argument("--sample_rate", type=float, default=0.5, help="Keyframe sampling interval in seconds (e.g. 0.5 = 2 frames/sec)")
    args = parser.parse_args()

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"\nLoading Deepfake Video Model on {device}...")
    model, arch = load_video_model(args.model_path, device)

    # 1. Create temporary directory and extract frames
    print(f"\n[Step 1/3] Extracting keyframes from video: {args.video_path} into temporary directory ('{TEMP_DIR}/')...")
    frames, fps, total_frames, duration = extract_keyframes_from_video(args.video_path, TEMP_DIR, sample_rate_sec=args.sample_rate)
    print(f" -> Extracted {len(frames)} keyframes (FPS: {fps:.1f}, Duration: {duration:.2f}s)")

    if not frames:
        print("No frames extracted from video.")
        shutil.rmtree(TEMP_DIR, ignore_errors=True)
        return

    # 2. Process frames through CNN Model
    print(f"\n[Step 2/3] Analyzing keyframes for Deepfake Artifacts...")
    transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])

    results = []
    fake_scores = []

    for item in frames:
        with Image.open(item["path"]) as img:
            tensor = transform(img.convert("RGB")).unsqueeze(0).to(device)
            
        with torch.no_grad():
            output = model(tensor)
            prob = torch.sigmoid(output).item()

        # In our dataset mapping: class 0 = real, class 1 = fake
        # prob is probability of class 1 (fake) or BCE logit
        fake_prob = 1.0 - prob if prob < 0.5 else prob
        # If model binary output class 1 = fake:
        fake_prob = prob if (hasattr(model, 'class_to_idx') and model.class_to_idx.get('fake') == 1) else (1.0 - prob)

        fake_scores.append(fake_prob)
        results.append({
            "item": item,
            "fake_prob": fake_prob,
            "is_fake": fake_prob > 0.5
        })

    avg_fake_prob = float(np.mean(fake_scores))
    max_fake_prob = float(np.max(fake_scores))
    overall_verdict = "DEEPFAKE VIDEO" if avg_fake_prob > 0.5 or max_fake_prob > 0.85 else "REAL VIDEO"
    overall_confidence = max(avg_fake_prob, 1.0 - avg_fake_prob) * 100

    # 3. Identify and Mark Deepfake Keyframes (Grad-CAM)
    print(f"\n[Step 3/3] Generating Visual Artifact Markings for Flagged Timestamps...")
    flagged_timestamps = []
    
    for r in results:
        if r["fake_prob"] >= 0.5:
            annotated_file, region_desc = explain_and_mark_frame(r["item"], model, arch, device, r["fake_prob"])
            sec = r["item"]["timestamp_sec"]
            m, s = divmod(int(sec), 60)
            time_str = f"{m:02d}:{s:02d}.{int((sec%1)*100):02d}"
            
            flagged_timestamps.append({
                "timestamp_str": time_str,
                "sec": sec,
                "frame_idx": r["item"]["frame_idx"],
                "fake_prob": r["fake_prob"] * 100,
                "region": region_desc,
                "annotated_image": annotated_file
            })

    # Cleanup temporary folder
    shutil.rmtree(TEMP_DIR, ignore_errors=True)
    print(f" -> Temporary directory '{TEMP_DIR}/' successfully cleaned up and removed.")

    # Display Final Report & Timestamp Breakdown
    print("\n" + "="*75)
    print("           DEEPFAKE VIDEO DETECTION & TIMELINE ANALYSIS            ")
    print("="*75)
    print(f"Video File           : {args.video_path}")
    print(f"Video Duration       : {duration:.2f} seconds ({total_frames} total frames @ {fps:.1f} FPS)")
    print(f"Keyframes Analyzed   : {len(frames)} sampled frames")
    print(f"OVERALL VERDICT      : {overall_verdict}")
    print(f"Overall Confidence   : {overall_confidence:.2f}%")
    print(f"Average Fake Score   : {avg_fake_prob*100:.2f}%")
    print(f"Peak Fake Score      : {max_fake_prob*100:.2f}%")
    print("-" * 75)
    
    if flagged_timestamps:
        print("FLAGGED DEEPFAKE TIMESTAMPS & MARKED ARTIFACT REGIONS:")
        print(f"{'Timestamp':<12} | {'Frame #':<8} | {'Fake Conf':<10} | {'Marked Region Location':<35}")
        print("-" * 75)
        for ft in flagged_timestamps:
            print(f"{ft['timestamp_str']:<12} | {ft['frame_idx']:<8} | {ft['fake_prob']:<9.1f}% | {ft['region']:<35}")
        print("-" * 75)
        print(f"Annotated keyframe artifact images saved to directory: {os.path.abspath(OUT_EXPLANATION_DIR)}")
    else:
        print("NO DEEPFAKE ARTIFACTS FLAGGED. Video frames exhibit natural facial features.")
    print("="*75 + "\n")

if __name__ == "__main__":
    main()
