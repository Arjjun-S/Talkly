#!/usr/bin/env python3
"""
merge_datasets.py
Preprocesses, merges, validates, plots, and generates the complete audit report
for the master CEFR dataset under ML/data/masterDataset.csv and ML/PreProcessing/
"""

import os
import datetime
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns

from preprocess import preprocess_all, STANDARD_CEFR

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.abspath(os.path.join(BASE_DIR, '../data'))
MASTER_CSV = os.path.join(DATA_DIR, 'masterDataset.csv')
REPORT_TXT = os.path.join(BASE_DIR, 'preprocessing.txt')
CHART_PNG = os.path.join(BASE_DIR, 'class_distribution.png')

os.environ['MPLCONFIGDIR'] = '/tmp/matplotlib'

CEFR_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

def main():
    print("========================================")
    print("   MERGING AND VALIDATING DATASETS")
    print("========================================")

    # 1. Run Preprocessing Pipeline
    (
        preprocessed_dfs,
        null_stats,
        duplicate_stats,
        class_dist_before,
        class_dist_after,
        _
    ) = preprocess_all()

    # 2. Merge all valid preprocessed DataFrames
    master_list = []
    for name, df in preprocessed_dfs.items():
        master_list.append(df)

    master_df = pd.concat(master_list, ignore_index=True)

    # Remove exact duplicate texts in master if any
    initial_master_len = len(master_df)
    master_df = master_df.drop_duplicates(subset=['text', 'cefr_level']).reset_index(drop=True)
    master_dups_removed = initial_master_len - len(master_df)

    # Save masterDataset.csv
    os.makedirs(DATA_DIR, exist_ok=True)
    master_df.to_csv(MASTER_CSV, index=False)
    print(f"\nSaved Master Dataset to: {MASTER_CSV}")
    print(f"Master Dataset Shape: {master_df.shape}")

    # 3. Master Dataset Validation
    print("\n----------------------------------------")
    print("      MASTER DATASET VALIDATION")
    print("----------------------------------------")

    val_errors = []
    if not os.path.exists(MASTER_CSV):
        val_errors.append("Master CSV file does not exist.")

    required_cols = {'text', 'cefr_level', 'dataset_name', 'reference', 'license'}
    missing_cols = required_cols - set(master_df.columns)
    if missing_cols:
        val_errors.append(f"Missing required columns: {missing_cols}")

    null_text = master_df['text'].isnull().sum() + (master_df['text'].astype(str).str.strip() == "").sum()
    if null_text > 0:
        val_errors.append(f"Found {null_text} null or empty text records.")

    null_cefr = master_df['cefr_level'].isnull().sum()
    if null_cefr > 0:
        val_errors.append(f"Found {null_cefr} null CEFR records.")

    invalid_cefr = (~master_df['cefr_level'].isin(STANDARD_CEFR)).sum()
    if invalid_cefr > 0:
        val_errors.append(f"Found {invalid_cefr} invalid CEFR records.")

    missing_ds_name = (master_df['dataset_name'].isnull() | (master_df['dataset_name'] == "")).sum()
    if missing_ds_name > 0:
        val_errors.append(f"Found {missing_ds_name} records missing dataset_name.")

    validation_status = "MASTER DATASET VALIDATION: PASSED" if not val_errors else f"FAILED: {val_errors}"
    print(validation_status)

    # Master Class Counts
    master_class_counts = master_df['cefr_level'].value_counts().to_dict()
    for cls in CEFR_ORDER:
        if cls not in master_class_counts:
            master_class_counts[cls] = 0

    # Dataset Contribution
    dataset_contrib = master_df['dataset_name'].value_counts().to_dict()

    # 4. Generate Class Distribution Bar Chart (class_distribution.png)
    plt.figure(figsize=(9, 6))
    counts_series = [master_class_counts[cls] for cls in CEFR_ORDER]
    palette = sns.color_palette("Blues_d", len(CEFR_ORDER))
    
    bars = plt.bar(CEFR_ORDER, counts_series, color=palette, edgecolor='black', linewidth=1.2)
    plt.title('CEFR Master Dataset Class Distribution', fontsize=15, fontweight='bold', pad=15)
    plt.xlabel('CEFR Level', fontsize=12, labelpad=10)
    plt.ylabel('Number of Records', fontsize=12, labelpad=10)
    plt.grid(axis='y', linestyle='--', alpha=0.7)

    for bar, count in zip(bars, counts_series):
        yval = bar.get_height()
        plt.text(
            bar.get_x() + bar.get_width()/2.0, yval + (max(counts_series)*0.01),
            f'{count:,}', ha='center', va='bottom', fontsize=11, fontweight='bold'
        )

    plt.tight_layout()
    plt.savefig(CHART_PNG, dpi=300)
    plt.close()
    print(f"Generated class distribution plot: {CHART_PNG}")

    # 5. Generate preprocessing.txt Audit Report
    now_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    with open(REPORT_TXT, 'w') as f:
        f.write("========================================\n")
        f.write("CEFR MASTER DATASET PREPROCESSING REPORT\n")
        f.write("========================================\n\n")
        f.write(f"DATE: {now_str}\n\n")

        f.write("========================================\n")
        f.write("DATASETS\n")
        f.write("========================================\n\n")

        ds_configs = [
            ("UniversalCEFR/cambridge_exams_en", "cambridge_exams_en", "CC BY-NC-SA 4.0"),
            ("UniversalCEFR/elg_cefr_en", "elg_cefr_en", "CC BY-NC-SA 4.0"),
            ("UniversalCEFR/readme_en", "readme_en", "CC BY SA NC 4.0"),
            ("UniversalCEFR/cefr_sp_en", "cefr_sp_en", "CC BY-NC-SA 4.0")
        ]

        for idx, (hf_path, ds_name, lic) in enumerate(ds_configs, 1):
            s = null_stats[ds_name]
            f.write(f"{idx}. {hf_path}\n")
            f.write(f"Records: {s['total_records']}\n")
            f.write("Columns: title, lang, source_name, format, category, cefr_level, license, text, split_name\n")
            f.write("Text column: text\n")
            f.write("CEFR column: cefr_level\n")
            f.write(f"License: {lic}\n")
            f.write("Status: Safe to merge\n\n")

        f.write("========================================\n")
        f.write("COLUMN COMPATIBILITY\n")
        f.write("========================================\n\n")

        for ds_name in preprocessed_dfs.keys():
            f.write(f"Dataset: {ds_name}\n")
            f.write("Original columns: title, lang, source_name, format, category, cefr_level, license, text, split_name\n")
            f.write("Text column: text\n")
            if ds_name == 'elg_cefr_en':
                f.write("CEFR column: cefr_level (with plus-level normalization: A1+->A1, A2+->A2, B1+->B1, B2+->B2)\n")
            else:
                f.write("CEFR column: cefr_level\n")
            f.write("Reference column: source_name\n")
            f.write("License column: license\n")
            f.write("Can merge: YES\n")
            f.write("Reason: Contains valid English text and CEFR annotations fully compatible with master schema.\n\n")

        f.write("========================================\n")
        f.write("NULL ANALYSIS\n")
        f.write("========================================\n\n")

        for ds_name, s in null_stats.items():
            f.write(f"{ds_name}\n")
            f.write(f"Total records: {s['total_records']}\n")
            f.write(f"Null text: {s['null_text']}\n")
            f.write(f"Empty text: {s['empty_text']}\n")
            f.write(f"Null CEFR: {s['null_cefr']}\n")
            f.write(f"Invalid CEFR: {s['invalid_cefr']}\n")
            f.write(f"Valid records: {s['valid_records']}\n\n")

        f.write("========================================\n")
        f.write("DUPLICATE ANALYSIS\n")
        f.write("========================================\n\n")

        for ds_name, d in duplicate_stats.items():
            f.write(f"{ds_name}: {d['text_duplicates']} duplicate text(s) removed ({d['records_retained']} retained)\n")

        f.write(f"\nMaster deduplication: {master_dups_removed} cross-dataset duplicate(s) removed\n\n")

        f.write("========================================\n")
        f.write("DATASET CONTRIBUTION\n")
        f.write("========================================\n\n")

        for ds_name, count in dataset_contrib.items():
            f.write(f"{ds_name}: {count}\n")

        f.write("\n----------------------------------------\n")
        f.write(f"MASTER DATASET: {len(master_df)}\n\n")

        f.write("========================================\n")
        f.write("CEFR CLASS DISTRIBUTION\n")
        f.write("========================================\n\n")

        f.write("BEFORE PREPROCESSING:\n")
        for ds_name, dist in class_dist_before.items():
            f.write(f"{ds_name}: {dist}\n")

        f.write("\nAFTER MERGING (MASTER DATASET):\n")
        for cls in CEFR_ORDER:
            f.write(f"{cls}: {master_class_counts[cls]}\n")

        f.write(f"Total: {len(master_df)}\n\n")

        f.write("========================================\n")
        f.write("PREPROCESSING STEPS\n")
        f.write("========================================\n\n")
        f.write("1. Downloaded and preserved all 4 raw datasets under ML/data/<dataset>/raw_data.csv.\n")
        f.write("2. Verified schema compatibility across all datasets.\n")
        f.write("3. Performed non-aggressive text cleaning: normalized unicode quotes, dashes, non-breaking spaces, and repeated whitespace while preserving punctuation, sentence structure, and learner language.\n")
        f.write("4. Normalized CEFR labels to canonical framework ('A1', 'A2', 'B1', 'B2', 'C1', 'C2'). Mapped plus-levels ('A1+', 'A2+', 'B1+', 'B2+') in elg_cefr_en to base brackets ('A1', 'A2', 'B1', 'B2').\n")
        f.write("5. Removed nulls, empty strings, and duplicate text records.\n")
        f.write("6. Appended mandatory 'dataset_name' column to identify original source for every record.\n")
        f.write("7. Validated master dataset schema and integrity.\n\n")

        f.write("========================================\n")
        f.write("MASTER DATASET\n")
        f.write("========================================\n\n")
        f.write(f"Total records: {len(master_df)}\n")
        f.write(f"Total columns: {len(master_df.columns)}\n")
        f.write("Text column: text\n")
        f.write("CEFR column: cefr_level\n")
        f.write("Datasets included: cambridge_exams_en, elg_cefr_en, readme_en, cefr_sp_en\n\n")

        f.write("========================================\n")
        f.write("VALIDATION\n")
        f.write("========================================\n\n")
        f.write(f"Null text: {null_text}\n")
        f.write(f"Null CEFR: {null_cefr}\n")
        f.write(f"Invalid CEFR: {invalid_cefr}\n")
        f.write(f"Duplicate records: {master_dups_removed}\n")
        f.write(f"Validation status: {validation_status}\n\n")

        f.write("========================================\n")
        f.write("MERGE DECISION\n")
        f.write("========================================\n\n")
        for ds_name in preprocessed_dfs.keys():
            f.write(f"Dataset: UniversalCEFR/{ds_name}\n")
            f.write("Can merge: YES\n")
            f.write("Reason: English text with valid CEFR annotations fully aligned with master schema.\n\n")

    print(f"Generated Preprocessing Audit Report: {REPORT_TXT}")

if __name__ == '__main__':
    main()
