# DeBERTa-v3-base CEFR Classification Pipeline

## 1. Model Overview
- **Model Name**: DeBERTa-v3-base
- **HuggingFace Base Model**: `microsoft/deberta-v3-base`
- **Purpose**: Primary high-capacity transformer candidate for capturing contextual relationships, linguistic complexity, grammar, and vocabulary patterns across CEFR text levels (`A1`, `A2`, `B1`, `B2`, `C1`, `C2`).

## 2. Architecture & Role
DeBERTa-v3-base uses disentangled attention and enhanced mask decoder mechanisms to evaluate text patterns. It is the highest-capacity candidate in this comparison and provides strong contextual classification performance, while requiring more computational resources.

## 3. Dataset & Preprocessing
- **Source**: `ML/data/masterDataset.csv` (13,607 records)
- **Features Used**: `text` (Input), `cefr_level` (Target)
- **Metadata Retained**: `dataset_name`, `reference`, `license` (not fed as features)
- **Deduplication**: Identical `text + cefr_level` pairs deduplicated prior to splitting.

## 4. Train / Validation / Test Split
- **Train (80%)**: ~10,885 samples
- **Validation (10%)**: ~1,361 samples
- **Test (10%)**: ~1,361 samples
- **Seed**: `42` (Stratified on `cefr_level`)

## 5. Hyperparameters
- **Epochs**: 3
- **Batch Size**: 4 (configurable per hardware)
- **Max Sequence Length**: 512 tokens (with truncation)
- **Learning Rate**: `2e-5`
- **Weight Decay**: `0.01`
- **Optimizer**: AdamW
- **Evaluation Strategy**: Epoch
- **Metric for Best Model**: Accuracy

## 6. Execution Commands

### Setup Environment
```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r ML/requirements.txt
```

### Training Command
```bash
python ML/deberta_v3_base/train.py
```

### Prediction Command
```bash
python ML/deberta_v3_base/predict.py "I went to college yesterday and met my friends."
```

## 7. Output Files Generated
- `ML/deberta_v3_base/model/` (HuggingFace model folder with `model.safetensors`, `config.json`, tokenizer files)
- `ML/deberta_v3_base/metrics.txt` (Full evaluation log)
- `ML/deberta_v3_base/confusion_matrix.png` (High-resolution confusion matrix plot)
- `ML/deberta_v3_base/training_history.png` (Loss & accuracy curve plot)

## 8. Limitations & Future Work
- Uses max length of 512 tokens with truncation for passage-level inputs. Chunk-level pooling can be integrated in future iterations if passage lengths exceed 512 tokens.
- Fine-tuning transformers on CPU will be slower than on CUDA/MPS acceleration.
