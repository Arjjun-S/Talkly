# DistilRoBERTa CEFR Classification Pipeline

## 1. Model Overview
- **Model Name**: DistilRoBERTa
- **HuggingFace Base Model**: `distilroberta-base`
- **Purpose**: Lightweight transformer model designed to provide a strong balance between classification accuracy, model payload size, training time, and CPU/GPU inference speed across 6 CEFR classes (`A1`, `A2`, `B1`, `B2`, `C1`, `C2`).

## 2. Architecture & Role
DistilRoBERTa is a smaller and faster transformer model intended to provide a useful balance between classification performance and computational cost. It uses distilled RoBERTa layers while maintaining high representation capacity.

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
python ML/distilroberta/train.py
```

### Prediction Command
```bash
python ML/distilroberta/predict.py "I went to college yesterday and met my friends."
```

## 7. Output Files Generated
- `ML/distilroberta/model/` (HuggingFace model folder with `model.safetensors`, `config.json`, tokenizer files)
- `ML/distilroberta/metrics.txt` (Full evaluation log)
- `ML/distilroberta/confusion_matrix.png` (High-resolution confusion matrix plot)
- `ML/distilroberta/training_history.png` (Loss & accuracy curve plot)

## 8. Limitations & Future Work
- Uses max length of 512 tokens with truncation for passage-level inputs. Chunk-level pooling can be integrated in future iterations if passage lengths exceed 512 tokens.
- Fine-tuning transformers on CPU will be slower than on CUDA/MPS acceleration.
