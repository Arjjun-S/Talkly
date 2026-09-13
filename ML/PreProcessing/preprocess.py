#!/usr/bin/env python3
"""Create cleaned, source-preserving CEFR records without changing raw data."""
from __future__ import annotations

import json
import re
import unicodedata
from pathlib import Path

import pandas as pd
from datasets import DatasetDict, load_from_disk

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
OUT_DIR = Path(__file__).resolve().parent
VALID = {"A1", "A2", "B1", "B2", "C1", "C2"}
NAMES = ["cambridge_exams_en", "elg_cefr_en", "readme_en", "cefr_sp_en"]


def frame_from_raw(name: str) -> pd.DataFrame:
    data = load_from_disk(str(DATA_DIR / name / "raw_dataset"))
    if isinstance(data, DatasetDict):
        return pd.concat([split.to_pandas() for split in data.values()], ignore_index=True)
    return data.to_pandas()


def clean_text(value: object) -> str | None:
    if not isinstance(value, str):
        return None
    # NFKC resolves obvious compatibility/encoding variants while preserving language.
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKC", value)).strip()


def main() -> None:
    details = json.loads((OUT_DIR / "inspection_details.json").read_text(encoding="utf-8"))
    detail_by_name = {detail["dataset_name"]: detail for detail in details}
    metrics: dict[str, dict] = {}
    for name in NAMES:
        detail = detail_by_name[name]
        frame = frame_from_raw(name)
        text_col, label_col = detail["text_column"], detail["label_column"]
        reference_col, license_col = detail["reference_column"], detail["license_column"]
        metric = {"total_records": len(frame), "null_text": 0, "empty_text": 0, "null_cefr": 0,
                  "invalid_cefr": 0, "duplicates_before_cleaning": 0, "duplicates_removed": 0,
                  "valid_records": 0, "status": "EXCLUDED", "reason": ""}
        if not text_col or not label_col:
            metric["reason"] = "No usable text and/or CEFR label column identified."
            metrics[name] = metric
            continue
        texts = frame[text_col]
        labels = frame[label_col]
        metric["null_text"] = int(texts.isna().sum())
        cleaned_text = texts.map(clean_text)
        metric["empty_text"] = int(cleaned_text.eq("").sum())
        metric["null_cefr"] = int(labels.isna().sum())
        normalized_labels = labels.astype("string").str.strip().str.upper()
        valid_label = normalized_labels.isin(VALID)
        metric["invalid_cefr"] = int((labels.notna() & ~valid_label).sum())
        candidate = pd.DataFrame({"text": cleaned_text, "cefr_level": normalized_labels})
        candidate["dataset_name"] = name
        candidate["reference"] = frame[reference_col] if reference_col else pd.NA
        candidate["license"] = frame[license_col] if license_col else pd.NA
        usable = candidate["text"].notna() & candidate["text"].ne("") & valid_label
        candidate = candidate.loc[usable].copy()
        metric["duplicates_before_cleaning"] = int(candidate.duplicated(["text", "cefr_level"]).sum())
        cleaned = candidate.drop_duplicates(["text", "cefr_level"]).reset_index(drop=True)
        metric["duplicates_removed"] = len(candidate) - len(cleaned)
        metric["valid_records"] = len(cleaned)
        metric["status"] = "SAFE TO MERGE"
        if metric["invalid_cefr"]:
            invalid_values = sorted(normalized_labels[labels.notna() & ~valid_label].dropna().unique().tolist())
            metric["reason"] = (
                "Contains usable English text and standard CEFR labels. "
                f"Excluded {metric['invalid_cefr']} records with non-standard labels "
                f"({', '.join(invalid_values)}) because no arbitrary CEFR conversion was applied; "
                "exact text + label duplicates removed within this source."
            )
        else:
            metric["reason"] = "Contains usable English text and standard CEFR labels; exact text + label duplicates removed within this source."
        cleaned.to_csv(DATA_DIR / name / "processed_records.csv", index=False)
        metrics[name] = metric
        print(f"{name}: {len(cleaned)} valid records")
    (OUT_DIR / "preprocessing_metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
