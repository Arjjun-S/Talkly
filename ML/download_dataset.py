#!/usr/bin/env python3
import os
import urllib.request
import pandas as pd

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')
DATASET_PATH = os.path.join(DATA_DIR, 'unified_dataset.csv')
DATASET_URL = "https://huggingface.co/datasets/Alex123321/english_cefr_dataset/resolve/main/unified_dataset.csv?download=true"

def download_dataset():
    os.makedirs(DATA_DIR, exist_ok=True)
    
    if os.path.exists(DATASET_PATH) and os.path.getsize(DATASET_PATH) > 0:
        print(f"[Dataset] Local dataset file already exists at: {DATASET_PATH}")
    else:
        print(f"[Dataset] Downloading unified_dataset.csv from {DATASET_URL}...")
        urllib.request.urlretrieve(DATASET_URL, DATASET_PATH)
        print(f"[Dataset] Download completed! Saved to {DATASET_PATH}")

    # Verify readable and print shape
    df = pd.read_csv(DATASET_PATH)
    print(f"[Dataset] Verified readable!")
    print(f"[Dataset] Rows: {df.shape[0]}, Columns: {df.shape[1]}")
    print(f"[Dataset] Columns present: {list(df.columns)}")
    if 'ud_word_level' in df.columns:
        print("[Dataset] Target 'ud_word_level' class counts:")
        print(df['ud_word_level'].value_counts())

if __name__ == '__main__':
    download_dataset()
