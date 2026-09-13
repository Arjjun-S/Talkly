#!/usr/bin/env python3
"""Merge verified processed records and generate the complete audit report."""
from __future__ import annotations

import json
from datetime import date
from pathlib import Path

import matplotlib.pyplot as plt
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR, OUT_DIR = ROOT / "data", Path(__file__).resolve().parent
NAMES = ["cambridge_exams_en", "elg_cefr_en", "readme_en", "cefr_sp_en"]
LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"]


def counts_text(series: pd.Series) -> str:
    counts = series.value_counts().reindex(LEVELS, fill_value=0)
    return "\n".join(f"{level}: {int(counts[level])}" for level in LEVELS)


def main() -> None:
    details = {d["dataset_name"]: d for d in json.loads((OUT_DIR / "inspection_details.json").read_text(encoding="utf-8"))}
    metrics = json.loads((OUT_DIR / "preprocessing_metrics.json").read_text(encoding="utf-8"))
    frames, before_class_sections = [], []
    for name in NAMES:
        metric, detail = metrics[name], details[name]
        if metric["status"] == "SAFE TO MERGE":
            frame = pd.read_csv(DATA_DIR / name / "processed_records.csv")
            frames.append(frame)
            before_class_sections.append(f"{name}\n{counts_text(frame['cefr_level'])}")
    merged = pd.concat(frames, ignore_index=True) if frames else pd.DataFrame(columns=["text", "cefr_level", "dataset_name", "reference", "license"])
    cross_duplicates = int(merged.duplicated(["text", "cefr_level"], keep=False).sum())
    # Preserve cross-dataset occurrences and their provenance rather than silently deleting them.
    master = merged[["text", "cefr_level", "dataset_name", "reference", "license"]]
    master_path = DATA_DIR / "masterDataset.csv"
    master.to_csv(master_path, index=False)
    checks = {
        "file_exists": master_path.exists(), "expected_columns": list(master.columns) == ["text", "cefr_level", "dataset_name", "reference", "license"],
        "missing_text": int(master["text"].isna().sum()), "missing_cefr": int(master["cefr_level"].isna().sum()),
        "invalid_cefr": int((~master["cefr_level"].isin(LEVELS)).sum()), "missing_dataset_name": int(master["dataset_name"].isna().sum()),
    }
    passed = all([checks["file_exists"], checks["expected_columns"], checks["missing_text"] == 0,
                  checks["missing_cefr"] == 0, checks["invalid_cefr"] == 0, checks["missing_dataset_name"] == 0])
    counts = master["cefr_level"].value_counts().reindex(LEVELS, fill_value=0)
    plt.figure(figsize=(8, 5))
    plt.bar(LEVELS, counts.values, color="#4C78A8")
    plt.xlabel("CEFR level"); plt.ylabel("Number of records"); plt.title("Master Dataset CEFR Class Distribution")
    plt.tight_layout(); plt.savefig(OUT_DIR / "class_distribution.png", dpi=160); plt.close()
    dataset_sections = []
    compatibility_sections, null_sections, duplicate_sections, contribution = [], [], [], []
    for index, name in enumerate(NAMES, 1):
        d, m = details[name], metrics[name]
        dataset_sections.append(f"{index}. {d['repository']}\nRecords: {d['record_count']}\nColumns: {', '.join(d['columns'])}\nText column: {d['text_column']}\nCEFR column: {d['label_column']}\nLicense: {' | '.join(d['licenses']) or 'Not available'}\nStatus: {m['status']}")
        compatibility_sections.append(f"Dataset: {name}\nOriginal columns: {', '.join(d['columns'])}\nText column: {d['text_column']}\nCEFR column: {d['label_column']}\nReference column: {d['reference_column']}\nLicense column: {d['license_column']}\nCan merge? {'YES' if m['status'] == 'SAFE TO MERGE' else 'NO'}\nReason: {m['reason']}")
        null_sections.append(f"{name}\nTotal records: {m['total_records']}\nNull text: {m['null_text']}\nEmpty text: {m['empty_text']}\nNull CEFR: {m['null_cefr']}\nInvalid CEFR: {m['invalid_cefr']}\nValid records: {m['valid_records']}")
        duplicate_sections.append(f"{name}\nDuplicate text + CEFR before cleaning: {m['duplicates_before_cleaning']}\nDuplicates removed within dataset: {m['duplicates_removed']}")
        contribution.append(f"{name}: {int((master['dataset_name'] == name).sum())}")
    merge_decisions = "\n".join(
        "Dataset: {name}\nCan merge: {decision}\nReason: {reason}".format(
            name=name,
            decision="YES" if metrics[name]["status"] == "SAFE TO MERGE" else "NO",
            reason=metrics[name]["reason"],
        )
        for name in NAMES
    )
    report = f'''========================================
CEFR MASTER DATASET PREPROCESSING REPORT
========================================

DATE: {date.today().isoformat()}

========================================
DATASETS
========================================

{chr(10).join(dataset_sections)}

========================================
COLUMN COMPATIBILITY
========================================

{chr(10).join(compatibility_sections)}

========================================
NULL ANALYSIS
========================================

{chr(10).join(null_sections)}

========================================
DUPLICATE ANALYSIS
========================================

{chr(10).join(duplicate_sections)}

Cross-dataset duplicate text + CEFR occurrences retained: {cross_duplicates}
Duplicates remaining in master (text + CEFR): {int(master.duplicated(['text', 'cefr_level']).sum())}

========================================
DATASET CONTRIBUTION
========================================

{chr(10).join(contribution)}
--------------------------------
MASTER DATASET: {len(master)}

========================================
CEFR CLASS DISTRIBUTION
========================================

Before merge (after per-dataset preprocessing):
{chr(10).join(before_class_sections)}

Master dataset:
{counts_text(master['cefr_level'])}

========================================
PREPROCESSING STEPS
========================================

Removed null and empty text; normalized Unicode (NFKC), leading/trailing and repeated whitespace; normalized CEFR label casing only; removed exact text + CEFR duplicates within each source. Punctuation, contractions, grammar, capitalization, and sentence structure were preserved. Cross-dataset duplicates were retained with provenance.

========================================
MASTER DATASET
========================================

Total records: {len(master)}
Total columns: {len(master.columns)}
Text column: text
CEFR column: cefr_level
Datasets included: {', '.join(sorted(master['dataset_name'].unique()))}

========================================
VALIDATION
========================================

File exists: {checks['file_exists']}
Expected columns: {checks['expected_columns']}
Null text: {checks['missing_text']}
Null CEFR: {checks['missing_cefr']}
Invalid CEFR: {checks['invalid_cefr']}
Missing dataset_name: {checks['missing_dataset_name']}
Duplicate records (text + CEFR): {int(master.duplicated(['text', 'cefr_level']).sum())}
Validation status: {'MASTER DATASET VALIDATION: PASSED' if passed else 'MASTER DATASET VALIDATION: FAILED'}

========================================
MERGE DECISION
========================================

{merge_decisions}
'''
    (OUT_DIR / "preprocessing.txt").write_text(report, encoding="utf-8")
    print("MASTER DATASET VALIDATION: PASSED" if passed else "MASTER DATASET VALIDATION: FAILED")
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
