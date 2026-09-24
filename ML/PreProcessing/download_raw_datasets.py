#!/usr/bin/env python3
"""
download_raw_datasets.py
Downloads the four Hugging Face datasets and saves raw unedited versions
locally under ML/data/<dataset_dir>/raw_data.csv
"""

import os
import pandas as pd
from datasets import load_dataset

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.abspath(os.path.join(BASE_DIR, '../data'))

DATASETS_INFO = [
    ("UniversalCEFR/cambridge_exams_en", "cambridge_exams_en"),
    ("UniversalCEFR/elg_cefr_en", "elg_cefr_en"),
    ("UniversalCEFR/readme_en", "readme_en"),
    ("UniversalCEFR/cefr_sp_en", "cefr_sp_en"),
]

def download_and_save():
    os.makedirs(DATA_DIR, exist_ok=True)
    print("========================================")
    print(" DOWNLOADING RAW HUGGING FACE DATASETS")
    print("========================================")

    for hf_name, dir_name in DATASETS_INFO:
        target_dir = os.path.join(DATA_DIR, dir_name)
        os.makedirs(target_dir, exist_ok=True)
        raw_csv_path = os.path.join(target_dir, 'raw_data.csv')

        print(f"\nFetching '{hf_name}'...")
        ds_dict = load_dataset(hf_name)
        
        # Combine splits if multiple exist, or take 'train'
        splits = list(ds_dict.keys())
        df_list = []
        for split in splits:
            split_df = ds_dict[split].to_pandas()
            split_df['split_name'] = split
            df_list.append(split_df)
            
        df = pd.concat(df_list, ignore_index=True)
        df.to_csv(raw_csv_path, index=False)
        print(f"Saved raw dataset: {raw_csv_path}")
        print(f"Rows: {len(df)}, Columns: {list(df.columns)}")

if __name__ == '__main__':
    download_and_save()
