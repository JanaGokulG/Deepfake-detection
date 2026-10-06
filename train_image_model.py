import os
import sys

# Ensure PyTorch model cache stays inside local project directory (D:) instead of C: drive
os.environ["TORCH_HOME"] = os.path.abspath("venv/cache")
os.environ["HF_HOME"] = os.path.abspath("venv/cache")

import time
import json
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader
from torchvision import datasets, transforms, models
import numpy as np
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, roc_auc_score, confusion_matrix

def set_seed(seed=42):
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    np.random.seed(seed)
    torch.backends.cudnn.deterministic = True

def get_model(architecture="efficientnet_b0", num_classes=1):
    if architecture == "efficientnet_b0":
        weights = models.EfficientNet_B0_Weights.DEFAULT
        model = models.efficientnet_b0(weights=weights)
        in_features = model.classifier[1].in_features
        model.classifier[1] = nn.Linear(in_features, num_classes)
    elif architecture == "resnet34":
        weights = models.ResNet34_Weights.DEFAULT
        model = models.resnet34(weights=weights)
        in_features = model.fc.in_features
        model.fc = nn.Linear(in_features, num_classes)
    else:
        weights = models.ResNet18_Weights.DEFAULT
        model = models.resnet18(weights=weights)
        in_features = model.fc.in_features
        model.fc = nn.Linear(in_features, num_classes)
    return model

def main():
    set_seed(42)
    
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Using device: {device}")
    if torch.cuda.is_available():
        print(f"GPU Name: {torch.cuda.get_device_name(0)}")
        print(f"VRAM Allocated: {torch.cuda.memory_allocated(0)/(1024**2):.2f} MB")
        
    data_dir = os.path.join("processed_data", "images")
    out_dir = "out"
    report_dir = "report"
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs(report_dir, exist_ok=True)
    
    # Image Transforms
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
    
    print("Loading datasets...")
    train_dataset = datasets.ImageFolder(os.path.join(data_dir, "train"), transform=train_transform)
    val_dataset = datasets.ImageFolder(os.path.join(data_dir, "val"), transform=val_test_transform)
    test_dataset = datasets.ImageFolder(os.path.join(data_dir, "test"), transform=val_test_transform)
    
    class_to_idx = train_dataset.class_to_idx
    idx_to_class = {v: k for k, v in class_to_idx.items()}
    print(f"Class mapping: {class_to_idx}")
    print(f"Train samples: {len(train_dataset)}, Val samples: {len(val_dataset)}, Test samples: {len(test_dataset)}")
    
    # Dataloaders
    batch_size = 64
    num_workers = 4 if os.cpu_count() >= 4 else 0
    
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True, num_workers=num_workers, pin_memory=True if device.type == 'cuda' else False)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False, num_workers=num_workers, pin_memory=True if device.type == 'cuda' else False)
    test_loader = DataLoader(test_dataset, batch_size=batch_size, shuffle=False, num_workers=num_workers, pin_memory=True if device.type == 'cuda' else False)
    
    # Model Selection & Training Setup
    arch = "efficientnet_b0"
    model = get_model(architecture=arch, num_classes=1).to(device)
    
    criterion = nn.BCEWithLogitsLoss()
    optimizer = optim.AdamW(model.parameters(), lr=1e-3, weight_decay=1e-4)
    epochs = 5
    scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)
    
    # Mixed precision scaler
    scaler = torch.amp.GradScaler('cuda') if device.type == 'cuda' else None
    
    best_val_f1 = 0.0
    best_model_path = os.path.join(out_dir, "deepfake_image_detector.pth")
    
    training_history = []
    start_time = time.time()
    
    print(f"\n--- Starting CNN Training ({arch.upper()}) ---")
    for epoch in range(1, epochs + 1):
        epoch_start = time.time()
        model.train()
        running_loss = 0.0
        train_preds, train_targets = [], []
        
        for images, labels in train_loader:
            images = images.to(device)
            labels = labels.float().unsqueeze(1).to(device)
            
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
        val_preds, val_targets, val_probs = [], [], []
        with torch.no_grad():
            for images, labels in val_loader:
                images = images.to(device)
                labels = labels.float().unsqueeze(1).to(device)
                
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
                val_probs.extend(probs.flatten())
                val_preds.extend(preds.flatten())
                val_targets.extend(labels.cpu().numpy().flatten())
                
        val_loss = val_loss / len(val_dataset)
        val_acc = accuracy_score(val_targets, val_preds)
        prec, rec, f1, _ = precision_recall_fscore_support(val_targets, val_preds, average='binary', zero_division=0)
        epoch_time = time.time() - epoch_start
        
        history_entry = {
            "epoch": epoch,
            "train_loss": round(train_loss, 4),
            "train_acc": round(train_acc * 100, 2),
            "val_loss": round(val_loss, 4),
            "val_acc": round(val_acc * 100, 2),
            "val_precision": round(prec * 100, 2),
            "val_recall": round(rec * 100, 2),
            "val_f1": round(f1 * 100, 2),
            "time_sec": round(epoch_time, 2)
        }
        training_history.append(history_entry)
        
        print(f"Epoch [{epoch}/{epochs}] - Time: {epoch_time:.1f}s | Train Loss: {train_loss:.4f} Acc: {train_acc*100:.2f}% | Val Loss: {val_loss:.4f} Acc: {val_acc*100:.2f}% F1: {f1*100:.2f}%")
        
        if f1 > best_val_f1:
            best_val_f1 = f1
            torch.save({
                'model_state_dict': model.state_dict(),
                'architecture': arch,
                'class_to_idx': class_to_idx,
                'idx_to_class': idx_to_class,
                'image_size': (224, 224),
                'best_val_f1': best_val_f1,
                'val_acc': val_acc
            }, best_model_path)
            print(f"   Saved new best model checkpoint to {best_model_path} (Val F1: {f1*100:.2f}%)")

    total_training_time = time.time() - start_time
    print(f"\nTraining completed in {total_training_time/60:.2f} minutes.")
    
    # Evaluate Best Model on Test Set
    print("\n--- Evaluating Best Model on Test Set ---")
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
    
    print("\n=== FINAL TEST RESULTS ===")
    print(f"Test Accuracy  : {test_acc*100:.2f}%")
    print(f"Test Precision : {t_prec*100:.2f}%")
    print(f"Test Recall    : {t_rec*100:.2f}%")
    print(f"Test F1-Score  : {t_f1*100:.2f}%")
    print(f"Test ROC-AUC   : {t_auc*100:.2f}%")
    print(f"Confusion Matrix: TN={tn}, FP={fp}, FN={fn}, TP={tp}")
    
    # Save Report
    report_file = os.path.join(report_dir, "deepfake_image_model_report.txt")
    with open(report_file, "w") as f:
        f.write("===============================================================\n")
        f.write("    DEEPFAKE IMAGE DETECTION CNN MODEL - PERFORMANCE REPORT    \n")
        f.write("===============================================================\n\n")
        f.write("1. SYSTEM SPECIFICATIONS & HARDWARE ENVIRONMENT\n")
        f.write("---------------------------------------------------------------\n")
        f.write(f"OS Platform          : {os.name.upper()} (Windows)\n")
        f.write(f"Compute Device       : {device.type.upper()}\n")
        if torch.cuda.is_available():
            f.write(f"GPU Hardware         : {torch.cuda.get_device_name(0)}\n")
            f.write(f"GPU Memory (VRAM)    : {torch.cuda.get_device_properties(0).total_memory / (1024**3):.2f} GB\n")
        f.write(f"CPU Cores Available  : {os.cpu_count()}\n")
        f.write(f"PyTorch Version      : {torch.__version__}\n\n")
        
        f.write("2. DATASET & PREPROCESSING SUMMARY\n")
        f.write("---------------------------------------------------------------\n")
        f.write(f"Dataset Sources      : raw_data/dataset-1, raw_data/dataset-2\n")
        f.write(f"Preprocessed Path    : processed_data/images/\n")
        f.write(f"Input Image Size     : (224, 224) RGB\n")
        f.write(f"Train Set Size       : {len(train_dataset)} images\n")
        f.write(f"Validation Set Size  : {len(val_dataset)} images\n")
        f.write(f"Test Set Size        : {len(test_dataset)} images\n")
        f.write(f"Classes & Mapping    : {class_to_idx}\n\n")
        
        f.write("3. MODEL ARCHITECTURE & TRAINING APPROACH\n")
        f.write("---------------------------------------------------------------\n")
        f.write(f"Model Backbone       : EfficientNet-B0 (Transfer Learning)\n")
        f.write(f"Optimization Strategy: AdamW Optimizer (lr=1e-3, weight_decay=1e-4)\n")
        f.write(f"Learning Scheduler   : Cosine Annealing LR\n")
        f.write(f"Loss Function        : Binary Cross-Entropy with Logits (BCEWithLogitsLoss)\n")
        f.write(f"Precision Mode       : Automatic Mixed Precision (FP16 AMP)\n")
        f.write(f"Batch Size           : {batch_size}\n")
        f.write(f"Total Epochs         : {epochs}\n")
        f.write(f"Total Training Time  : {total_training_time/60:.2f} minutes\n\n")
        
        f.write("4. EPOCH-BY-EPOCH TRAINING PROGRESS\n")
        f.write("---------------------------------------------------------------\n")
        f.write(f"{'Epoch':<6} | {'Train Loss':<10} | {'Train Acc':<10} | {'Val Loss':<10} | {'Val Acc':<10} | {'Val F1':<10} | {'Time (s)':<8}\n")
        f.write("-" * 75 + "\n")
        for h in training_history:
            f.write(f"{h['epoch']:<6} | {h['train_loss']:<10.4f} | {h['train_acc']:<9.2f}% | {h['val_loss']:<10.4f} | {h['val_acc']:<9.2f}% | {h['val_f1']:<9.2f}% | {h['time_sec']:<8.1f}\n")
        f.write("\n")
        
        f.write("5. FINAL TEST SET EVALUATION METRICS\n")
        f.write("---------------------------------------------------------------\n")
        f.write(f"Test Accuracy        : {test_acc*100:.2f}%\n")
        f.write(f"Test Precision       : {t_prec*100:.2f}%\n")
        f.write(f"Test Recall          : {t_rec*100:.2f}%\n")
        f.write(f"Test F1-Score        : {t_f1*100:.2f}%\n")
        f.write(f"Test ROC-AUC Score   : {t_auc*100:.2f}%\n\n")
        f.write("Confusion Matrix:\n")
        f.write(f"  True Negatives  (Real correctly identified) : {tn}\n")
        f.write(f"  False Positives (Real misclassified as Fake): {fp}\n")
        f.write(f"  False Negatives (Fake misclassified as Real): {fn}\n")
        f.write(f"  True Positives  (Fake correctly identified) : {tp}\n\n")
        
        f.write("6. MODEL REUSABILITY & ARTIFACT LOCATION\n")
        f.write("---------------------------------------------------------------\n")
        f.write(f"Model Checkpoint Path: {os.path.abspath(best_model_path)}\n")
        f.write(f"Inference Script     : out/predict.py\n")
        f.write("Usage Example:\n")
        f.write("   python out/predict.py --image_path path/to/test_image.jpg\n")
        f.write("===============================================================\n")

    print(f"\nReport written to {report_file}")

if __name__ == "__main__":
    main()
