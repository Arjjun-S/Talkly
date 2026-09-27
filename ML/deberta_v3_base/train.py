#!/usr/bin/env python3
"""
train.py - DeBERTa-v3-base CEFR Classification Pipeline
Fine-tunes microsoft/deberta-v3-base on ML/data/masterDataset.csv
"""

import os
import sys
import time
import json
import torch
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix
)

# Set environment variables for matplotlib non-gui execution
os.environ['MPLCONFIGDIR'] = '/tmp/matplotlib'

# Paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ML_DIR = os.path.abspath(os.path.join(BASE_DIR, '..'))
DATA_DIR = os.path.join(ML_DIR, 'data')
MASTER_CSV = os.path.join(DATA_DIR, 'masterDataset.csv')

MODEL_DIR = os.path.join(BASE_DIR, 'model')
METRICS_FILE = os.path.join(BASE_DIR, 'metrics.txt')
CONFUSION_MATRIX_FILE = os.path.join(BASE_DIR, 'confusion_matrix.png')
TRAINING_HISTORY_FILE = os.path.join(BASE_DIR, 'training_history.png')

# Model Configurations (Easy tuning for CPU/GPU)
MODEL_NAME = "microsoft/deberta-v3-base"
EPOCHS = 3
BATCH_SIZE = 4
MAX_LENGTH = 512
LEARNING_RATE = 2e-5
SEED = 42

LABEL2ID = {"A1": 0, "A2": 1, "B1": 2, "B2": 3, "C1": 4, "C2": 5}
ID2LABEL = {0: "A1", 1: "A2", 2: "B1", 3: "B2", 4: "C1", 5: "C2"}
CEFR_CLASSES = ["A1", "A2", "B1", "B2", "C1", "C2"]

def set_reproducibility_seed(seed=42):
    import random
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)

def compute_metrics_eval(eval_pred):
    logits, labels = eval_pred
    preds = np.argmax(logits, axis=1)
    acc = accuracy_score(labels, preds)
    prec = precision_score(labels, preds, average='macro', zero_division=0)
    rec = recall_score(labels, preds, average='macro', zero_division=0)
    f1 = f1_score(labels, preds, average='macro', zero_division=0)
    return {"accuracy": acc, "precision_macro": prec, "recall_macro": rec, "f1_macro": f1}

def main():
    set_reproducibility_seed(SEED)

    print("========================================")
    print("   MODEL: DeBERTa-v3-base")
    print("========================================")

    device = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
    print(f"Device: {device.upper()}")
    if torch.cuda.is_available():
        print(f"GPU Name: {torch.cuda.get_device_name(0)}")

    # 1. Dataset Loading & Validation
    if not os.path.exists(MASTER_CSV):
        raise FileNotFoundError(f"Master dataset not found at {MASTER_CSV}")

    # Use split utility if train.csv exists, or generate splits on the fly
    sys.path.append(DATA_DIR)
    try:
        from prepare_splits import prepare_and_save_splits
        train_df, val_df, test_df = prepare_and_save_splits()
    except Exception:
        df = pd.read_csv(MASTER_CSV).dropna(subset=['text', 'cefr_level'])
        df['text'] = df['text'].astype(str).str.strip()
        df['cefr_level'] = df['cefr_level'].astype(str).str.strip()
        df = df[df['text'] != ""].drop_duplicates(subset=['text', 'cefr_level'])
        
        from sklearn.model_selection import train_test_split
        train_df, temp_df = train_test_split(df, test_size=0.20, random_state=SEED, stratify=df['cefr_level'])
        val_df, test_df = train_test_split(temp_df, test_size=0.50, random_state=SEED, stratify=temp_df['cefr_level'])

    print(f"\nTrain samples: {len(train_df)}")
    print(f"Validation samples: {len(val_df)}")
    print(f"Test samples: {len(test_df)}")
    print(f"Classes: {' '.join(CEFR_CLASSES)}\n")

    # 2. Tokenizer & Dataset Encoding
    from transformers import AutoTokenizer, AutoModelForSequenceClassification, Trainer, TrainingArguments
    from datasets import Dataset

    print(f"Loading tokenizer for '{MODEL_NAME}'...")
    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

    def tokenize_function(examples):
        return tokenizer(examples['text'], padding="max_length", truncation=True, max_length=MAX_LENGTH)

    train_ds = Dataset.from_pandas(pd.DataFrame({'text': train_df['text'], 'label': train_df['cefr_level'].map(LABEL2ID)})).map(tokenize_function, batched=True)
    val_ds = Dataset.from_pandas(pd.DataFrame({'text': val_df['text'], 'label': val_df['cefr_level'].map(LABEL2ID)})).map(tokenize_function, batched=True)
    test_ds = Dataset.from_pandas(pd.DataFrame({'text': test_df['text'], 'label': test_df['cefr_level'].map(LABEL2ID)})).map(tokenize_function, batched=True)

    # 3. Model Fine-Tuning Setup
    model = AutoModelForSequenceClassification.from_pretrained(
        MODEL_NAME,
        num_labels=len(CEFR_CLASSES),
        id2label={str(k): v for k, v in ID2LABEL.items()},
        label2id=LABEL2ID
    )

    training_args = TrainingArguments(
        output_dir=os.path.join(BASE_DIR, 'results'),
        num_train_epochs=EPOCHS,
        per_device_train_batch_size=BATCH_SIZE,
        per_device_eval_batch_size=BATCH_SIZE,
        learning_rate=LEARNING_RATE,
        weight_decay=0.01,
        evaluation_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        metric_for_best_model="accuracy",
        greater_is_better=True,
        seed=SEED,
        logging_dir=os.path.join(BASE_DIR, 'logs'),
        logging_steps=50,
        save_safetensors=True,
        use_cpu=(device == "cpu")
    )

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=train_ds,
        eval_dataset=val_ds,
        compute_metrics=compute_metrics_eval
    )

    # 4. Execute Training
    print("\nStarting fine-tuning...")
    t0 = time.time()
    training_result = trainer.train(
    resume_from_checkpoint=os.path.join(
        BASE_DIR, "results", "checkpoint-5444"
    )
)
    t1 = time.time()
    training_time = t1 - t0
    print(f"Training complete in {training_time:.2f} seconds.")

    # 5. Save Model and Tokenizer (SafeTensors)
    os.makedirs(MODEL_DIR, exist_ok=True)
    model.save_pretrained(MODEL_DIR, safe_serialization=True)
    tokenizer.save_pretrained(MODEL_DIR)

    model_size_bytes = sum(
        os.path.getsize(os.path.join(MODEL_DIR, f))
        for f in os.listdir(MODEL_DIR)
        if os.path.isfile(os.path.join(MODEL_DIR, f))
    )
    model_size_mb = model_size_bytes / (1024 * 1024)

    # 6. Evaluation on Validation & Test Sets
    val_preds = trainer.predict(val_ds)
    val_acc = val_preds.metrics['test_accuracy']
    val_prec = val_preds.metrics['test_precision_macro']
    val_rec = val_preds.metrics['test_recall_macro']
    val_f1 = val_preds.metrics['test_f1_macro']

    t2 = time.time()
    test_preds = trainer.predict(test_ds)
    t3 = time.time()
    inference_time = t3 - t2

    test_pred_ids = np.argmax(test_preds.predictions, axis=1)
    y_test_true = test_df['cefr_level'].map(LABEL2ID).values

    test_acc = accuracy_score(y_test_true, test_pred_ids)
    test_prec = precision_score(y_test_true, test_pred_ids, average='macro', zero_division=0)
    test_rec = recall_score(y_test_true, test_pred_ids, average='macro', zero_division=0)
    test_f1_macro = f1_score(y_test_true, test_pred_ids, average='macro', zero_division=0)
    test_f1_weighted = f1_score(y_test_true, test_pred_ids, average='weighted', zero_division=0)

    clf_report_str = classification_report(
        y_test_true, test_pred_ids, target_names=CEFR_CLASSES, zero_division=0
    )

    # 7. Generate & Save Confusion Matrix Plot
    cm = confusion_matrix(y_test_true, test_pred_ids, labels=list(range(len(CEFR_CLASSES))))
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', xticklabels=CEFR_CLASSES, yticklabels=CEFR_CLASSES)
    plt.title('CEFR Level Confusion Matrix - DeBERTa-v3-base', fontsize=14, pad=12)
    plt.xlabel('Predicted CEFR', fontsize=12)
    plt.ylabel('Actual CEFR', fontsize=12)
    plt.tight_layout()
    plt.savefig(CONFUSION_MATRIX_FILE, dpi=300)
    plt.close()

    # 8. Generate & Save Training History Plot
    history = trainer.state.log_history
    epochs_list, train_loss, val_loss, val_acc_hist = [], [], [], []
    for log in history:
        if 'epoch' in log and 'loss' in log:
            epochs_list.append(log['epoch'])
            train_loss.append(log['loss'])
        if 'epoch' in log and 'eval_loss' in log:
            val_loss.append(log['eval_loss'])
            val_acc_hist.append(log.get('eval_accuracy', 0))

    plt.figure(figsize=(10, 5))
    plt.subplot(1, 2, 1)
    if train_loss: plt.plot(train_loss, label='Train Loss')
    if val_loss: plt.plot(val_loss, label='Val Loss')
    plt.title('Loss Curve')
    plt.xlabel('Epochs/Steps')
    plt.ylabel('Loss')
    plt.legend()

    plt.subplot(1, 2, 2)
    if val_acc_hist: plt.plot(val_acc_hist, label='Val Accuracy', color='green')
    plt.title('Validation Accuracy')
    plt.xlabel('Epochs')
    plt.ylabel('Accuracy')
    plt.legend()
    plt.tight_layout()
    plt.savefig(TRAINING_HISTORY_FILE, dpi=300)
    plt.close()

    # 9. Write metrics.txt
    with open(METRICS_FILE, 'w') as f:
        f.write("MODEL: DeBERTa-v3-base\n")
        f.write(f"BASE MODEL: {MODEL_NAME}\n\n")
        f.write(f"DATASET:\n{MASTER_CSV}\n\n")
        f.write(f"SEED:\n{SEED}\n\n")
        f.write(f"TRAIN SAMPLES:\n{len(train_df)}\n\n")
        f.write(f"VALIDATION SAMPLES:\n{len(val_df)}\n\n")
        f.write(f"TEST SAMPLES:\n{len(test_df)}\n\n")
        f.write(f"EPOCHS:\n{EPOCHS}\n\n")
        f.write(f"MAX LENGTH:\n{MAX_LENGTH}\n\n")
        f.write(f"LEARNING RATE:\n{LEARNING_RATE}\n\n")
        f.write(f"BATCH SIZE:\n{BATCH_SIZE}\n\n")
        f.write(f"DEVICE:\n{device.upper()}\n\n")
        f.write("-----------------------------------\n")
        f.write("VALIDATION RESULTS\n")
        f.write("-----------------------------------\n\n")
        f.write(f"Accuracy: {val_acc:.4f}\n")
        f.write(f"Precision Macro: {val_prec:.4f}\n")
        f.write(f"Recall Macro: {val_rec:.4f}\n")
        f.write(f"F1 Macro: {val_f1:.4f}\n\n")
        f.write("-----------------------------------\n")
        f.write("TEST RESULTS\n")
        f.write("-----------------------------------\n\n")
        f.write(f"Accuracy: {test_acc:.4f}\n")
        f.write(f"Precision Macro: {test_prec:.4f}\n")
        f.write(f"Recall Macro: {test_rec:.4f}\n")
        f.write(f"F1 Macro: {test_f1_macro:.4f}\n")
        f.write(f"Weighted F1: {test_f1_weighted:.4f}\n\n")
        f.write("-----------------------------------\n")
        f.write("CLASSIFICATION REPORT\n")
        f.write("-----------------------------------\n\n")
        f.write(f"{clf_report_str}\n")
        f.write("-----------------------------------\n")
        f.write("MODEL SIZE\n")
        f.write("-----------------------------------\n\n")
        f.write(f"{model_size_mb:.2f} MB\n\n")
        f.write("-----------------------------------\n")
        f.write("TRAINING TIME\n")
        f.write("-----------------------------------\n\n")
        f.write(f"{training_time:.2f} seconds\n")

    print(f"\nTest Accuracy: {test_acc:.4f}")
    print(f"Macro F1: {test_f1_macro:.4f}")
    print(f"Model saved to: {MODEL_DIR}")

if __name__ == '__main__':
    main()
