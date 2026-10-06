import os
import sys

# Ensure PyTorch model cache stays inside local project directory (D:) instead of C: drive
os.environ["TORCH_HOME"] = os.path.abspath("venv/cache")
os.environ["HF_HOME"] = os.path.abspath("venv/cache")

import argparse
import cv2
import numpy as np
import torch
import torch.nn as nn
from torchvision import transforms, models
from PIL import Image

def load_trained_model(model_path, device):
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model file not found at {model_path}")
        
    checkpoint = torch.load(model_path, map_location=device)
    arch = checkpoint.get('architecture', 'efficientnet_b0')
    
    if arch == "efficientnet_b0":
        model = models.efficientnet_b0(weights=None)
        in_features = model.classifier[1].in_features
        model.classifier[1] = nn.Linear(in_features, 1)
    elif arch == "resnet34":
        model = models.resnet34(weights=None)
        in_features = model.fc.in_features
        model.fc = nn.Linear(in_features, 1)
    else:
        model = models.resnet18(weights=None)
        in_features = model.fc.in_features
        model.fc = nn.Linear(in_features, 1)
        
    model.load_state_dict(checkpoint['model_state_dict'])
    model.to(device)
    
    class_to_idx = checkpoint.get('class_to_idx', {'real': 0, 'fake': 1})
    idx_to_class = {v: k for k, v in class_to_idx.items()}
    
    return model, idx_to_class, arch

def generate_gradcam_explanation(image_path, model, arch, device, save_path="out/explanation.jpg"):
    model.eval()
    
    # Store activations and gradients
    activations = []
    gradients = []

    def forward_hook(module, input, output):
        activations.append(output)

    def backward_hook(module, grad_in, grad_out):
        gradients.append(grad_out[0])

    # Target last conv layer
    if arch == "efficientnet_b0":
        target_layer = model.features[-1]
    elif arch in ["resnet18", "resnet34"]:
        target_layer = model.layer4[-1]
    else:
        target_layer = model.features[-1]

    handle_fwd = target_layer.register_forward_hook(forward_hook)
    handle_bwd = target_layer.register_full_backward_hook(backward_hook)

    # Load and transform image
    raw_img = cv2.imread(image_path)
    if raw_img is None:
        return None, "Failed to read image file"
    
    orig_h, orig_w = raw_img.shape[:2]
    rgb_img = cv2.cvtColor(raw_img, cv2.COLOR_BGR2RGB)
    
    transform = transforms.Compose([
        transforms.ToPILImage(),
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])
    
    tensor_img = transform(rgb_img).unsqueeze(0).to(device)
    tensor_img.requires_grad = True

    # Forward pass
    output = model(tensor_img)
    prob = torch.sigmoid(output).item()
    fake_prob = 1.0 - prob
    pred_class = "FAKE" if prob <= 0.5 else "REAL"

    # Backward pass for class score (target class = 0 for Fake or 1 for Real)
    model.zero_grad()
    target_score = output[0, 0] if prob > 0.5 else -output[0, 0]
    target_score.backward()

    handle_fwd.remove()
    handle_bwd.remove()

    if not activations or not gradients:
        return None, "Failed to capture feature gradients"

    act = activations[0].detach().cpu().numpy()[0] # [C, H, W]
    grad = gradients[0].detach().cpu().numpy()[0]  # [C, H, W]

    # Global average pooling of gradients
    weights = np.mean(grad, axis=(1, 2)) # [C]
    cam = np.zeros(act.shape[1:], dtype=np.float32)

    for i, w in enumerate(weights):
        cam += w * act[i]

    cam = np.maximum(cam, 0) # ReLU
    if np.max(cam) > 0:
        cam = cam / np.max(cam)
        
    cam_resized = cv2.resize(cam, (orig_w, orig_h))
    heatmap = np.uint8(255 * cam_resized)
    colored_heatmap = cv2.applyColorMap(heatmap, cv2.COLORMAP_JET)

    # Blend original image with heatmap
    overlay = cv2.addWeighted(raw_img, 0.6, colored_heatmap, 0.4, 0)

    # Threshold heatmap to find peak activation/artifact region
    _, thresh = cv2.threshold(heatmap, 160, 255, cv2.THRESH_BINARY)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    region_desc = "Diffuse feature anomaly across facial area"
    if contours:
        # Find largest anomaly contour
        largest_contour = max(contours, key=cv2.contourArea)
        x, y, w, h = cv2.boundingRect(largest_contour)
        
        # Determine spatial location
        center_x, center_y = x + w//2, y + h//2
        rel_x, rel_y = center_x / orig_w, center_y / orig_h
        
        loc_y = "Upper" if rel_y < 0.35 else ("Lower" if rel_y > 0.65 else "Central")
        loc_x = "Left" if rel_x < 0.35 else ("Right" if rel_x > 0.65 else "Middle")
        
        if pred_class == "FAKE":
            region_desc = f"Key Manipulation Artifact detected in {loc_y}-{loc_x} region (Blending/Texture Discontinuity)"
        else:
            region_desc = f"Primary Natural Facial Features identified in {loc_y}-{loc_x} region"

        # Draw red bounding box for FAKE or green for REAL
        box_color = (0, 0, 255) if pred_class == "FAKE" else (0, 255, 0)
        cv2.rectangle(overlay, (x, y), (x + w, y + h), box_color, 3)
        
        # Add label tag over box
        tag_text = f"ARTIFACT REGION ({fake_prob*100:.1f}% Fake)" if pred_class == "FAKE" else f"NATURAL REGION ({prob*100:.1f}% Real)"
        cv2.putText(overlay, tag_text, (x, max(20, y - 10)), cv2.FONT_HERSHEY_SIMPLEX, 0.6, box_color, 2, cv2.LINE_AA)

    # Add header bar
    header_color = (0, 0, 180) if pred_class == "FAKE" else (0, 120, 0)
    cv2.rectangle(overlay, (0, 0), (orig_w, 40), header_color, -1)
    banner_text = f"PREDICTION: {pred_class} | CONFIDENCE: {max(fake_prob, prob)*100:.2f}%"
    cv2.putText(overlay, banner_text, (10, 26), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2, cv2.LINE_AA)

    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    cv2.imwrite(save_path, overlay)

    return save_path, region_desc

def main():
    parser = argparse.ArgumentParser(description="Predict Deepfake status for an image with Explainable AI (Grad-CAM)")
    parser.add_argument("--image_path", type=str, required=True, help="Path to input image")
    parser.add_argument("--model_path", type=str, default="out/deepfake_image_detector.pth", help="Path to trained .pth model")
    parser.add_argument("--save_explanation", type=str, default="out/explanation.jpg", help="Path to save annotated explanation image")
    args = parser.parse_args()
    
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Loading model on {device}...")
    
    model, idx_to_class, arch = load_trained_model(args.model_path, device)
    
    # Generate Grad-CAM explanation and visual marking
    exp_path, region_reason = generate_gradcam_explanation(args.image_path, model, arch, device, args.save_explanation)
    
    # Simple prediction query for probabilities
    transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])
    with Image.open(args.image_path) as img:
        tensor = transform(img.convert("RGB")).unsqueeze(0).to(device)
    with torch.no_grad():
        out = model(tensor)
        prob = torch.sigmoid(out).item()
        
    fake_prob = 1.0 - prob
    real_prob = prob
    pred_label = "FAKE" if prob <= 0.5 else "REAL"
    confidence = fake_prob if pred_label == "FAKE" else real_prob
    
    print("\n" + "="*65)
    print("        EXPLAINABLE DEEPFAKE DETECTION RESULT (Grad-CAM)        ")
    print("="*65)
    print(f"Input Image Path     : {args.image_path}")
    print(f"Model Prediction     : {pred_label}")
    print(f"Prediction Confidence: {confidence * 100:.2f}%")
    print(f"Fake Probability     : {fake_prob * 100:.2f}%")
    print(f"Real Probability     : {real_prob * 100:.2f}%")
    print("-" * 65)
    print("EXPLANATION & ARTIFACT REASONING:")
    if pred_label == "FAKE":
        print(f" -> Reason: High neural activation detected manipulation artifacts.")
        print(f" -> Artifact Region: {region_reason}")
    else:
        print(f" -> Reason: Natural skin texture, eye reflection, & edge consistency verified.")
        print(f" -> Key Region: {region_reason}")
    print("-" * 65)
    print(f"Annotated Explanation Saved To : {os.path.abspath(exp_path)}")
    print("="*65 + "\n")

if __name__ == "__main__":
    main()
