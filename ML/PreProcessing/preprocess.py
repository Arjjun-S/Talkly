#!/usr/bin/env python3
"""
preprocess.py
Preprocesses all 4 raw datasets cleanly without aggressive cleaning.
Normalizes text, cleans whitespace, normalizes CEFR levels, removes duplicate/null records,
and produces preprocessed data DataFrames ready for merging.
"""

import os
import pandas as pd
import re

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.abspath(os.path.join(BASE_DIR, '../data'))

DATASETS = ["cambridge_exams_en", "elg_cefr_en", "readme_en", "cefr_sp_en"]

STANDARD_CEFR = {'A1', 'A2', 'B1', 'B2', 'C1', 'C2'}

PLUS_MAP = {
    'A1+': 'A1',
    'A2+': 'A2',
    'B1+': 'B1',
    'B2+': 'B2',
    'a1': 'A1',
    'a2': 'A2',
    'b1': 'B1',
    'b2': 'B2',
    'c1': 'C1',
    'c2': 'C2',
}

def clean_text(text):
    if not isinstance(text, str):
        return ""
    # Normalize unicode / encoding issues
    text = text.replace('\xa0', ' ').replace('\u2013', '-').replace('\u2014', '-')
    text = text.replace('“', '"').replace('”', '"').replace('’', "'").replace('‘', "'")
    # Normalize repeated whitespace (spaces, tabs, newlines)
    text = re.sub(r'\s+', ' ', text)
    # Strip leading/trailing whitespace
    return text.strip()

def normalize_cefr(level):
    if not isinstance(level, str):
        return None
    lvl = level.strip()
    if lvl in STANDARD_CEFR:
        return lvl
    if lvl in PLUS_MAP:
        return PLUS_MAP[lvl]
    return None

def preprocess_all():
    print("========================================")
    print("        PREPROCESSING DATASETS")
    print("========================================")

    preprocessed_dfs = {}
    null_stats = {}
    duplicate_stats = {}
    class_dist_before = {}
    class_dist_after = {}

    all_cleaned_rows = []

    for name in DATASETS:
        csv_path = os.path.join(DATA_DIR, name, 'raw_data.csv')
        df = pd.read_csv(csv_path)

        total_records = len(df)
        
        # Class distribution before
        cb = df['cefr_level'].value_counts().to_dict()
        class_dist_before[name] = cb

        # 1. Check null/empty text & CEFR
        null_text_count = df['text'].isnull().sum()
        df['cleaned_text'] = df['text'].apply(clean_text)
        empty_text_count = (df['cleaned_text'] == "").sum()

        null_cefr_count = df['cefr_level'].isnull().sum()
        df['norm_cefr'] = df['cefr_level'].apply(normalize_cefr)
        invalid_cefr_count = df['norm_cefr'].isnull().sum() - null_cefr_count

        # Filter valid records
        valid_df = df[(df['cleaned_text'] != "") & (df['norm_cefr'].notnull())].copy()
        
        # 2. Check duplicates within dataset
        dups_before = len(valid_df) - valid_df['cleaned_text'].nunique()
        
        # Deduplicate on cleaned_text + norm_cefr within dataset
        valid_df = valid_df.drop_duplicates(subset=['cleaned_text', 'norm_cefr']).copy()
        
        dups_removed = total_records - len(valid_df)
        
        # Standardize columns for master dataset candidate
        valid_df['text'] = valid_df['cleaned_text']
        valid_df['cefr_level'] = valid_df['norm_cefr']
        valid_df['dataset_name'] = name
        
        # Reference column mapping
        if 'source_name' in valid_df.columns and valid_df['source_name'].notnull().any():
            valid_df['reference'] = valid_df['source_name']
        elif 'title' in valid_df.columns:
            valid_df['reference'] = valid_df['title']
        else:
            valid_df['reference'] = name

        # License column mapping
        if 'license' in valid_df.columns:
            valid_df['license'] = valid_df['license'].fillna('Unknown')
        else:
            valid_df['license'] = 'Unknown'

        # Select standard columns
        clean_df = valid_df[['text', 'cefr_level', 'dataset_name', 'reference', 'license']].copy()

        # Class distribution after
        ca = clean_df['cefr_level'].value_counts().to_dict()
        class_dist_after[name] = ca

        # Save stats
        null_stats[name] = {
            'total_records': total_records,
            'null_text': null_text_count,
            'empty_text': empty_text_count,
            'null_cefr': null_cefr_count,
            'invalid_cefr': invalid_cefr_count,
            'valid_records': len(clean_df)
        }

        duplicate_stats[name] = {
            'total_records': total_records,
            'text_duplicates': dups_before,
            'records_retained': len(clean_df)
        }

        preprocessed_dfs[name] = clean_df
        all_cleaned_rows.append(clean_df)

    # Cross-dataset duplicates check
    full_combined = pd.concat(all_cleaned_rows, ignore_index=True)
    cross_dups = len(full_combined) - full_combined['text'].nunique()

    print("\nPreprocessed dataset counts:")
    for name, df in preprocessed_dfs.items():
        print(f"  - {name}: {len(df)} records")

    print(f"\nTotal preprocessed combined records: {len(full_combined)}")
    print(f"Cross-dataset exact text duplicates: {cross_dups}")

    return preprocessed_dfs, null_stats, duplicate_stats, class_dist_before, class_dist_after, full_combined

if __name__ == '__main__':
    preprocess_all()
