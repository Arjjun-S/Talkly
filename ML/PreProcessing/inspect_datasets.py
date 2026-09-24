#!/usr/bin/env python3
"""
inspect_datasets.py
Inspecting each of the 4 datasets independently before merging.
Generates dataset_comparison.csv under ML/PreProcessing/
"""

import os
import pandas as pd
import json

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.abspath(os.path.join(BASE_DIR, '../data'))
OUTPUT_CSV = os.path.join(BASE_DIR, 'dataset_comparison.csv')

DATASET_NAMES = [
    "cambridge_exams_en",
    "elg_cefr_en",
    "readme_en",
    "cefr_sp_en"
]

def inspect_all():
    print("========================================")
    print("      INSPECTING CEFR DATASETS")
    print("========================================")

    comparison_rows = []

    for name in DATASET_NAMES:
        csv_path = os.path.join(DATA_DIR, name, 'raw_data.csv')
        if not os.path.exists(csv_path):
            print(f"Error: {csv_path} not found!")
            continue

        df = pd.read_csv(csv_path)

        print(f"\n----------------------------------------")
        print(f"DATASET: {name}")
        print(f"----------------------------------------")
        print(f"Number of records: {len(df)}")
        print(f"Number of columns: {len(df.columns)}")
        print(f"Column names: {list(df.columns)}")
        print("\nData Types:")
        for col, dtype in df.dtypes.items():
            print(f"  - {col}: {dtype}")

        print("\nNull Values Per Column:")
        null_counts = df.isnull().sum().to_dict()
        for col, null_c in null_counts.items():
            print(f"  - {col}: {null_c}")

        print("\nUnique Values Per Column:")
        for col in df.columns:
            print(f"  - {col}: {df[col].nunique()}")

        # CEFR inspection
        cefr_col = 'cefr_level' if 'cefr_level' in df.columns else None
        text_col = 'text' if 'text' in df.columns else None
        license_col = 'license' if 'license' in df.columns else None

        cefr_levels_present = []
        cefr_class_counts = {}
        if cefr_col and cefr_col in df.columns:
            cefr_levels_present = sorted([str(x) for x in df[cefr_col].dropna().unique()])
            cefr_class_counts = df[cefr_col].value_counts().to_dict()
            print("\nCEFR Levels Present:")
            print(f"  {cefr_levels_present}")
            print("\nCEFR Class Counts:")
            for k, v in sorted(cefr_class_counts.items()):
                print(f"  {k}: {v}")

        licenses_present = []
        if license_col and license_col in df.columns:
            licenses_present = list(df[license_col].dropna().unique())
            print(f"\nLicense Info: {licenses_present}")

        print("\nExample Record (First Row):")
        example_dict = df.iloc[0].to_dict() if len(df) > 0 else {}
        for k, v in example_dict.items():
            v_str = str(v)
            if len(v_str) > 100:
                v_str = v_str[:97] + '...'
            print(f"  {k}: {v_str}")

        # Summary row for dataset_comparison.csv
        total_nulls = sum(null_counts.values())
        comparison_rows.append({
            'dataset_name': name,
            'record_count': len(df),
            'column_count': len(df.columns),
            'columns': "; ".join(df.columns),
            'text_column': text_col or 'N/A',
            'label_column': cefr_col or 'N/A',
            'cefr_levels': "; ".join(cefr_levels_present),
            'null_count': total_nulls,
            'license': "; ".join([str(l) for l in licenses_present]) if licenses_present else 'Unknown'
        })

    # Save dataset_comparison.csv
    comp_df = pd.DataFrame(comparison_rows)
    comp_df.to_csv(OUTPUT_CSV, index=False)
    print(f"\nSaved dataset comparison CSV to: {OUTPUT_CSV}")

if __name__ == '__main__':
    inspect_all()
