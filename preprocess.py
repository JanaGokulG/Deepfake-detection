import os
import shutil
import json
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
try:
    from tqdm import tqdm
except ImportError:
    def tqdm(iterable, total=None, desc=""):
        print(f"Starting {desc} ({total} items)...")
        return iterable

RAW_DIR = "raw_data"
PROCESSED_DIR = "processed_data"

IMG_SIZE = (224, 224)

def process_single_image(args):
    src_path, dst_path = args
    try:
        if os.path.exists(dst_path):
            return True
        with Image.open(src_path) as img:
            img = img.convert("RGB")
            img = img.resize(IMG_SIZE, Image.Resampling.LANCZOS)
            os.makedirs(os.path.dirname(dst_path), exist_ok=True)
            img.save(dst_path, "JPEG", quality=95)
        return True
    except Exception as e:
        print(f"Error processing {src_path}: {e}")
        return False

def preprocess_image_datasets():
    print("=== Preprocessing Image Datasets (Dataset-1 & Dataset-2) ===")
    
    tasks = []
    
    # Dataset-1 setup
    d1_fake_dir = os.path.join(RAW_DIR, "dataset-1", "Fake faces")
    d1_real_dir = os.path.join(RAW_DIR, "dataset-1", "Real faces")
    
    fake_files = sorted([f for f in os.listdir(d1_fake_dir) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))])
    real_files = sorted([f for f in os.listdir(d1_real_dir) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))])
    
    # Split Dataset-1: 80% train, 10% val, 10% test
    n_fake = len(fake_files)
    n_real = len(real_files)
    
    train_fake_cnt = int(0.8 * n_fake)
    val_fake_cnt = int(0.1 * n_fake)
    
    train_real_cnt = int(0.8 * n_real)
    val_real_cnt = int(0.1 * n_real)
    
    d1_splits = {
        'train': {
            'fake': fake_files[:train_fake_cnt],
            'real': real_files[:train_real_cnt]
        },
        'val': {
            'fake': fake_files[train_fake_cnt:train_fake_cnt+val_fake_cnt],
            'real': real_files[train_real_cnt:train_real_cnt+val_real_cnt]
        },
        'test': {
            'fake': fake_files[train_fake_cnt+val_fake_cnt:],
            'real': real_files[train_real_cnt+val_real_cnt:]
        }
    }
    
    for split, categories in d1_splits.items():
        for label, file_list in categories.items():
            src_folder = d1_fake_dir if label == 'fake' else d1_real_dir
            for fname in file_list:
                src_path = os.path.join(src_folder, fname)
                dst_fname = f"d1_{label}_{fname.split('.')[0]}.jpg"
                dst_path = os.path.join(PROCESSED_DIR, "images", split, label, dst_fname)
                tasks.append((src_path, dst_path))
                
    # Dataset-2 setup
    d2_dir = os.path.join(RAW_DIR, "dataset-2")
    for split in ['train', 'val', 'test']:
        split_path = os.path.join(d2_dir, split)
        if not os.path.exists(split_path):
            continue
        for category in os.listdir(split_path):
            cat_path = os.path.join(split_path, category)
            if not os.path.isdir(cat_path):
                continue
            # Map category to fake/real
            label = 'fake' if category in ['diffusion', 'gan', 'photoshop'] else 'real'
            files = [f for f in os.listdir(cat_path) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))]
            for fname in files:
                src_path = os.path.join(cat_path, fname)
                dst_fname = f"d2_{category}_{fname.split('.')[0]}.jpg"
                dst_path = os.path.join(PROCESSED_DIR, "images", split, label, dst_fname)
                tasks.append((src_path, dst_path))

    print(f"Total image preprocessing tasks: {len(tasks)}")
    
    # Process images using multi-threading for fast IO/processing
    success_count = 0
    with ThreadPoolExecutor(max_workers=8) as executor:
        results = list(tqdm(executor.map(process_single_image, tasks), total=len(tasks), desc="Processing images"))
        success_count = sum(results)
        
    print(f"Image preprocessing finished: {success_count}/{len(tasks)} images processed.")
    return len(tasks), success_count

def preprocess_video_dataset():
    print("\n=== Preprocessing Video Keyframes Dataset (video_dataset) ===")
    v_raw_path = os.path.join(RAW_DIR, "video_dataset", "processed_data_keyframes")
    v_dst_path = os.path.join(PROCESSED_DIR, "videos")
    
    tasks = []
    video_stats = {"fake": 0, "real": 0, "total_frames": 0}
    
    for label in ['fake', 'real']:
        src_label_dir = os.path.join(v_raw_path, label)
        if not os.path.exists(src_label_dir):
            continue
        video_dirs = [d for d in os.listdir(src_label_dir) if os.path.isdir(os.path.join(src_label_dir, d))]
        video_stats[label] = len(video_dirs)
        
        for v_dir in video_dirs:
            full_v_dir = os.path.join(src_label_dir, v_dir)
            frames = [f for f in os.listdir(full_v_dir) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))]
            video_stats["total_frames"] += len(frames)
            
            for f in frames:
                src_frame_path = os.path.join(full_v_dir, f)
                dst_frame_path = os.path.join(v_dst_path, label, v_dir, f"{f.split('.')[0]}.jpg")
                tasks.append((src_frame_path, dst_frame_path))

    print(f"Total video frame tasks: {len(tasks)} across {video_stats['fake']} fake videos and {video_stats['real']} real videos.")
    
    success_count = 0
    with ThreadPoolExecutor(max_workers=8) as executor:
        results = list(tqdm(executor.map(process_single_image, tasks), total=len(tasks), desc="Processing video keyframes"))
        success_count = sum(results)

    print(f"Video dataset preprocessing finished: {success_count}/{len(tasks)} frames processed.")
    return video_stats, success_count

def main():
    os.makedirs(PROCESSED_DIR, exist_ok=True)
    
    tot_img_tasks, img_success = preprocess_image_datasets()
    video_stats, vid_success = preprocess_video_dataset()
    
    # Generate preprocessing summary manifest
    summary = {
        "images": {
            "total_raw": tot_img_tasks,
            "total_processed": img_success,
            "target_resolution": IMG_SIZE,
            "splits": {}
        },
        "videos": {
            "fake_video_sequences": video_stats["fake"],
            "real_video_sequences": video_stats["real"],
            "total_keyframes": video_stats["total_frames"],
            "total_keyframes_processed": vid_success,
            "target_resolution": IMG_SIZE
        }
    }
    
    for split in ['train', 'val', 'test']:
        summary["images"]["splits"][split] = {}
        for label in ['fake', 'real']:
            p = os.path.join(PROCESSED_DIR, "images", split, label)
            cnt = len(os.listdir(p)) if os.path.exists(p) else 0
            summary["images"]["splits"][split][label] = cnt
            
    summary_path = os.path.join(PROCESSED_DIR, "preprocessing_summary.json")
    with open(summary_path, "w") as f:
        json.dump(summary, f, indent=4)
        
    print(f"\nPreprocessing Complete! Summary written to {summary_path}")
    print(json.dumps(summary, indent=2))

if __name__ == "__main__":
    main()
