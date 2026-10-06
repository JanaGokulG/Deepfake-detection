import os
import sys

# Ensure PyTorch model cache stays inside local project directory (D:) instead of C: drive
os.environ["TORCH_HOME"] = os.path.abspath("venv/cache")
os.environ["HF_HOME"] = os.path.abspath("venv/cache")

import time
import json
import random
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
from torchvision import transforms, models
from PIL import Image
import numpy as np
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, roc_auc_score, confusion_matrix

def set_seed(seed=42):
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    np.random.seed(seed)
    random.seed(seed)
    torch.backends.cudnn.deterministic = True

class VideoKeyframeDataset(Dataset):
    def __init__(self, video_dirs_with_labels, frames_per_video=8, transform=None):
        self.items = []
        self.transform = transform
        
        for v_dir, label in video_dirs_with_labels:
            if not os.path.exists(v_dir):
                continue
            frames = sorted([os.path.join(v_dir, f) for f in os.listdir(v_dir) if f.lower().endswith(('.jpg', '.jpeg', '.png'))])
            if not frames:
                continue
            # Sample frames evenly
            if len(frames) > frames_per_video:
                step = len(frames) / frames_per_video
                sampled_frames = [frames[int(i * step)] for i in range(frames_per_video)]
            else:
                sampled_frames = frames
                
            for frame_path in sampled_frames:
                self.items.append((frame_path, label))
                
    def __len__(self):
        return len(self.items)
        
    def __getitem__(self, idx):
        frame_path, label = self.items[idx]
        with Image.open(frame_path) as img:
            img = img.convert("RGB")
            if self.transform:
                img = self.transform(img)
        return img, torch.tensor(label, dtype=torch.float32)

def prepare_splits(data_dir="processed_data/videos", seed=42):
    fake_root = os.path.join(data_dir, "fake")
    real_root = os.path.join(data_dir, "real")
    
    fake_dirs = [(os.path.join(fake_root, d), 1) for d in os.listdir(fake_root) if os.path.isdir(os.path.join(fake_root, d))]
    real_dirs = [(os.path.join(real_root, d), 0) for d in os.listdir(real_root) if os.path.isdir(os.path.join(real_root, d))]
    
    random.seed(seed)
    random.shuffle(fake_dirs)
    random.shuffle(real_dirs)
    
    # 80% train, 10% val, 10% test
    n_fake_train = int(0.8 * len(fake_dirs))
    n_fake_val = int(0.1 * len(fake_dirs))
    
    n_real_train = int(0.8 * len(real_dirs))
    n_real_val = int(0.1 * len(real_dirs))
    
    train_dirs = fake_dirs[:n_fake_train] + real_dirs[:n_real_train]
    val_dirs = fake_dirs[n_fake_train:n_fake_train+n_fake_val] + real_dirs[n_real_train:n_real_train+n_real_val]
    test_dirs = fake_dirs[n_fake_train+n_fake_val:] + real_dirs[n_real_train+n_real_val:]
    
    random.shuffle(train_dirs)
    random.shuffle(val_dirs)
    random.shuffle(test_dirs)
    
    return train_dirs, val_dirs, test_dirs

def get_model(architecture="efficientnet_b0", num_classes=1):
    weights = models.EfficientNet_B0_Weights.DEFAULT
    model = models.efficientnet_b0(weights=weights)
    in_features = model.classifier[1].in_features
    model.classifier[1] = nn.Linear(in_features, num_classes)
    return model

def main():
    set_seed(42)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Using device: {device}", flush=True)
    if torch.cuda.is_available():
        print(f"GPU Name: {torch.cuda.get_device_name(0)}", flush=True)
        
    out_dir = "out"
    report_dir = "report"
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs(report_dir, exist_ok=True)
    
    train_dirs, val_dirs, test_dirs = prepare_splits()
    print(f"Video splits - Train videos: {len(train_dirs)}, Val videos: {len(val_dirs)}, Test videos: {len(test_dirs)}", flush=True)
    
    train_transform = transforms.Compose([
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.RandomRotation(degrees=10),
        transforms.ColorJitter(brightness=0.1, contrast=0.1),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])
    
    val_test_transform = transforms.Compose([
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])
    
    train_dataset = VideoKeyframeDataset(train_dirs, frames_per_video=6, transform=train_transform)
    val_dataset = VideoKeyframeDataset(val_dirs, frames_per_video=6, transform=val_test_transform)
    test_dataset = VideoKeyframeDataset(test_dirs, frames_per_video=6, transform=val_test_transform)
    
    print(f"Keyframe samples - Train: {len(train_dataset)}, Val: {len(val_dataset)}, Test: {len(test_dataset)}")
    
    batch_size = 64
    num_workers = 4 if os.cpu_count() >= 4 else 0
    
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True, num_workers=num_workers, pin_memory=True if device.type == 'cuda' else False)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False, num_workers=num_workers, pin_memory=True if device.type == 'cuda' else False)
    test_loader = DataLoader(test_dataset, batch_size=batch_size, shuffle=False, num_workers=num_workers, pin_memory=True if device.type == 'cuda' else False)
    
    arch = "efficientnet_b0"
    model = get_model(architecture=arch, num_classes=1).to(device)
    
    # Calculate class weighting for imbalanced videos (fake vs real)
    num_fake_train = sum(1 for _, label in train_dirs if label == 1)
    num_real_train = sum(1 for _, label in train_dirs if label == 0)
    pos_weight_val = torch.tensor([num_real_train / max(1, num_fake_train)]).to(device)
    
    criterion = nn.BCEWithLogitsLoss(pos_weight=pos_weight_val)
    optimizer = optim.AdamW(model.parameters(), lr=1e-3, weight_decay=1e-4)
    epochs = 5
    scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)
    
    scaler = torch.amp.GradScaler('cuda') if device.type == 'cuda' else None
    
    best_val_f1 = 0.0
    best_model_path = os.path.join(out_dir, "deepfake_video_detector.pth")
    training_history = []
    start_time = time.time()
    
    print(f"\n--- Starting Deepfake Video CNN Training ({arch.upper()}) ---")
    for epoch in range(1, epochs + 1):
        epoch_start = time.time()
        model.train()
        running_loss = 0.0
        train_preds, train_targets = [], []
        
        for images, labels in train_loader:
            images = images.to(device)
            labels = labels.unsqueeze(1).to(device)
            
            optimizer.zero_grad()
            if scaler is not None:
                with torch.amp.autocast('cuda'):
                    outputs = model(images)
                    loss = criterion(outputs, labels)
                scaler.scale(loss).backward()
                scaler.step(optimizer)
                scaler.update()
            else:
                outputs = model(images)
                loss = criterion(outputs, labels)
                loss.backward()
                optimizer.step()
                
            running_loss += loss.item() * images.size(0)
            probs = torch.sigmoid(outputs).detach().cpu().numpy()
            preds = (probs > 0.5).astype(int)
            train_preds.extend(preds.flatten())
            train_targets.extend(labels.cpu().numpy().flatten())
            
        scheduler.step()
        train_loss = running_loss / len(train_dataset)
        train_acc = accuracy_score(train_targets, train_preds)
        
        # Validation
        model.eval()
        val_loss = 0.0
        val_preds, val_targets = [], []
        with torch.no_grad():
            for images, labels in val_loader:
                images = images.to(device)
                labels = labels.unsqueeze(1).to(device)
                if scaler is not None:
                    with torch.amp.autocast('cuda'):
                        outputs = model(images)
                        loss = criterion(outputs, labels)
                else:
                    outputs = model(images)
                    loss = criterion(outputs, labels)
                    
                val_loss += loss.item() * images.size(0)
                probs = torch.sigmoid(outputs).cpu().numpy()
                preds = (probs > 0.5).astype(int)
                val_preds.extend(preds.flatten())
                val_targets.extend(labels.cpu().numpy().flatten())
                
        val_loss = val_loss / len(val_dataset)
        val_acc = accuracy_score(val_targets, val_preds)
        prec, rec, f1, _ = precision_recall_fscore_support(val_targets, val_preds, average='binary', zero_division=0)
        epoch_time = time.time() - epoch_start
        
        training_history.append({
            "epoch": epoch,
            "train_loss": round(train_loss, 4),
            "train_acc": round(train_acc * 100, 2),
            "val_loss": round(val_loss, 4),
            "val_acc": round(val_acc * 100, 2),
            "val_f1": round(f1 * 100, 2),
            "time_sec": round(epoch_time, 2)
        })
        
        print(f"Epoch [{epoch}/{epochs}] - Time: {epoch_time:.1f}s | Train Loss: {train_loss:.4f} Acc: {train_acc*100:.2f}% | Val Loss: {val_loss:.4f} Acc: {val_acc*100:.2f}% F1: {f1*100:.2f}%")
        
        if f1 > best_val_f1 or epoch == 1:
            best_val_f1 = f1
            torch.save({
                'model_state_dict': model.state_dict(),
                'architecture': arch,
                'class_to_idx': {'real': 0, 'fake': 1},
                'idx_to_class': {0: 'real', 1: 'fake'},
                'image_size': (224, 224),
                'best_val_f1': best_val_f1,
                'val_acc': val_acc
            }, best_model_path)
            print(f"   Saved new best video model checkpoint to {best_model_path}")

    total_training_time = time.time() - start_time
    
    # Test Evaluation
    print("\n--- Evaluating Best Video Model on Test Keyframes ---")
    checkpoint = torch.load(best_model_path, map_location=device)
    model.load_state_dict(checkpoint['model_state_dict'])
    model.eval()
    
    test_preds, test_targets, test_probs = [], [], []
    with torch.no_grad():
        for images, labels in test_loader:
            images = images.to(device)
            if scaler is not None:
                with torch.amp.autocast('cuda'):
                    outputs = model(images)
            else:
                outputs = model(images)
            probs = torch.sigmoid(outputs).cpu().numpy()
            preds = (probs > 0.5).astype(int)
            test_probs.extend(probs.flatten())
            test_preds.extend(preds.flatten())
            test_targets.extend(labels.numpy().flatten())
            
    test_acc = accuracy_score(test_targets, test_preds)
    t_prec, t_rec, t_f1, _ = precision_recall_fscore_support(test_targets, test_preds, average='binary', zero_division=0)
    t_auc = roc_auc_score(test_targets, test_probs)
    cm = confusion_matrix(test_targets, test_preds)
    tn, fp, fn, tp = cm.ravel()
    
    print("\n=== FINAL VIDEO MODEL TEST RESULTS ===")
    print(f"Test Accuracy  : {test_acc*100:.2f}%")
    print(f"Test Precision : {t_prec*100:.2f}%")
    print(f"Test Recall    : {t_rec*100:.2f}%")
    print(f"Test F1-Score  : {t_f1*100:.2f}%")
    print(f"Test ROC-AUC   : {t_auc*100:.2f}%")
    print(f"Confusion Matrix: TN={tn}, FP={fp}, FN={fn}, TP={tp}")
    
    report_file = os.path.join(report_dir, "deepfake_video_model_report.txt")
    with open(report_file, "w") as f:
        f.write("===============================================================\n")
        f.write("    DEEPFAKE VIDEO DETECTION CNN MODEL - PERFORMANCE REPORT    \n")
        f.write("===============================================================\n\n")
        f.write(f"Compute Device       : {device.type.upper()}\n")
        if torch.cuda.is_available():
            f.write(f"GPU Hardware         : {torch.cuda.get_device_name(0)}\n")
        f.write(f"Train Video Count    : {len(train_dirs)}\n")
        f.write(f"Val Video Count      : {len(val_dirs)}\n")
        f.write(f"Test Video Count     : {len(test_dirs)}\n")
        f.write(f"Total Keyframes      : {len(train_dataset) + len(val_dataset) + len(test_dataset)}\n\n")
        f.write("FINAL METRICS:\n")
        f.write(f"Test Accuracy        : {test_acc*100:.2f}%\n")
        f.write(f"Test Precision       : {t_prec*100:.2f}%\n")
        f.write(f"Test Recall          : {t_rec*100:.2f}%\n")
        f.write(f"Test F1-Score        : {t_f1*100:.2f}%\n")
        f.write(f"Test ROC-AUC Score   : {t_auc*100:.2f}%\n")
        
    print(f"\nReport saved to {report_file}")

if __name__ == "__main__":
    main()
