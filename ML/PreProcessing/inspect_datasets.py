#!/usr/bin/env python3
"""Download raw UniversalCEFR datasets and record their actual schemas.

Raw Hugging Face datasets are stored with ``save_to_disk`` and are never
modified by the later preprocessing stage.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import pandas as pd
from datasets import DatasetDict, load_dataset, load_from_disk

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
OUT_DIR = Path(__file__).resolve().parent
DATASETS = {
    "cambridge_exams_en": "UniversalCEFR/cambridge_exams_en",
    "elg_cefr_en": "UniversalCEFR/elg_cefr_en",
    "readme_en": "UniversalCEFR/readme_en",
    "cefr_sp_en": "UniversalCEFR/cefr_sp_en",
}
TEXT_CANDIDATES = ("text", "sentence", "content", "document", "prompt")
LABEL_CANDIDATES = ("cefr_level", "cefr", "level", "label")
REFERENCE_CANDIDATES = ("reference", "source_name", "source", "title")
LICENSE_CANDIDATES = ("license",)


def choose(columns: list[str], candidates: tuple[str, ...]) -> str | None:
    return next((column for column in candidates if column in columns), None)


def combined_frame(ds: DatasetDict) -> pd.DataFrame:
    return pd.concat([split.to_pandas() for split in ds.values()], ignore_index=True)


def inspect_one(name: str, repo: str, download: bool) -> tuple[dict, dict]:
    raw_path = DATA_DIR / name / "raw_dataset"
    if download or not raw_path.exists():
        print(f"Downloading {repo} …")
        dataset = load_dataset(repo)
        raw_path.parent.mkdir(parents=True, exist_ok=True)
        dataset.save_to_disk(str(raw_path))
    else:
        print(f"Using preserved raw dataset: {raw_path}")
        dataset = load_from_disk(str(raw_path))

    if not isinstance(dataset, DatasetDict):
        dataset = DatasetDict({"train": dataset})
    frame = combined_frame(dataset)
    columns = list(frame.columns)
    text_column = choose(columns, TEXT_CANDIDATES)
    label_column = choose(columns, LABEL_CANDIDATES)
    reference_column = choose(columns, REFERENCE_CANDIDATES)
    license_column = choose(columns, LICENSE_CANDIDATES)
    levels = sorted(frame[label_column].dropna().astype(str).unique().tolist()) if label_column else []
    class_counts = frame[label_column].value_counts(dropna=False).to_dict() if label_column else {}
    licenses = sorted(frame[license_column].dropna().astype(str).unique().tolist()) if license_column else []
    detail = {
        "dataset_name": name, "repository": repo, "splits": {split: len(data) for split, data in dataset.items()},
        "record_count": len(frame), "column_count": len(columns), "columns": columns,
        "dtypes": {column: str(dtype) for column, dtype in frame.dtypes.items()},
        "null_counts": {column: int(value) for column, value in frame.isna().sum().items()},
        "unique_counts": {column: int(frame[column].nunique(dropna=True)) for column in columns},
        "cefr_levels": levels, "class_counts": {str(key): int(value) for key, value in class_counts.items()},
        "examples": frame.head(3).where(pd.notna(frame.head(3)), None).to_dict(orient="records"),
        "text_column_candidates": [column for column in columns if column in TEXT_CANDIDATES],
        "label_column_candidates": [column for column in columns if column in LABEL_CANDIDATES],
        "reference_column_candidates": [column for column in columns if column in REFERENCE_CANDIDATES],
        "license_column_candidates": [column for column in columns if column in LICENSE_CANDIDATES],
        "text_column": text_column, "label_column": label_column,
        "reference_column": reference_column, "license_column": license_column, "licenses": licenses,
    }
    row = {
        "dataset_name": name, "record_count": len(frame), "column_count": len(columns),
        "columns": ", ".join(columns), "text_column": text_column or "", "label_column": label_column or "",
        "cefr_levels": ", ".join(levels), "null_count": int(frame.isna().sum().sum()),
        "license": " | ".join(licenses),
    }
    return detail, row


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--download", action="store_true", help="Refresh raw exports from Hugging Face.")
    args = parser.parse_args()
    details, rows = [], []
    for name, repo in DATASETS.items():
        detail, row = inspect_one(name, repo, args.download)
        details.append(detail)
        rows.append(row)
    (OUT_DIR / "inspection_details.json").write_text(json.dumps(details, indent=2, ensure_ascii=False), encoding="utf-8")
    pd.DataFrame(rows).to_csv(OUT_DIR / "dataset_comparison.csv", index=False)
    print(f"Wrote {OUT_DIR / 'dataset_comparison.csv'} and inspection_details.json")


if __name__ == "__main__":
    main()
