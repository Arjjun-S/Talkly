#!/usr/bin/env python3
import os
os.environ['MPLCONFIGDIR'] = '/tmp/matplotlib'

import time
import joblib
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix
)

# Paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.abspath(os.path.join(BASE_DIR, '../data/unified_dataset.csv'))
MODEL_DIR = os.path.join(BASE_DIR, 'model')
MODEL_FILE = os.path.join(MODEL_DIR, 'model.joblib')
METRICS_FILE = os.path.join(BASE_DIR, 'metrics.txt')
CONFUSION_MATRIX_FILE = os.path.join(BASE_DIR, 'confusion_matrix.png')

CEFR_CLASSES = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

def main():
    print("========================================")
    print("   CEFR CLASSIFICATION - LOGISTIC REGRESSION")
    print("========================================")

    # 1. Load Data
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(f"Dataset not found at {DATA_PATH}. Please run ML/download_dataset.py first.")

    df = pd.read_csv(DATA_PATH)
    df = df.dropna(subset=['ud_word', 'ud_word_level'])
    df['ud_word'] = df['ud_word'].astype(str).str.strip().str.lower()
    df['ud_word_level'] = df['ud_word_level'].astype(str).str.strip()

    # Filter to 6 canonical CEFR classes
    df = df[df['ud_word_level'].isin(CEFR_CLASSES)]

    total_samples = len(df)
    X = df['ud_word']
    y = df['ud_word_level']

    # 2. Train-Test Split (80% train, 20% test, stratified)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    train_samples = len(X_train)
    test_samples = len(X_test)

    print(f"Total Samples: {total_samples}")
    print(f"Training Samples: {train_samples}")
    print(f"Testing Samples: {test_samples}\n")

    print("Class Distribution (Overall):")
    for cls in CEFR_CLASSES:
        count = (y == cls).sum()
        print(f"  {cls}: {count}")

    # 3. Create Pipeline & Train
    pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(analyzer='char_wb', ngram_range=(2, 3), max_features=25000, min_df=2)),
        ('clf', LogisticRegression(C=1.0, max_iter=1000, random_state=42, multi_class='multinomial'))
    ])

    print("\nTraining Logistic Regression model...")
    t0 = time.time()
    pipeline.fit(X_train, y_train)
    t1 = time.time()
    training_time = t1 - t0
    print(f"Training completed in {training_time:.2f} seconds.")

    # 4. Save Model Pipeline
    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(pipeline, MODEL_FILE)
    model_size_mb = os.path.getsize(MODEL_FILE) / (1024 * 1024)
    print(f"Model saved to: {MODEL_FILE} ({model_size_mb:.2f} MB)")

    # 5. Evaluate on Test Set
    t2 = time.time()
    y_pred = pipeline.predict(X_test)
    t3 = time.time()
    inference_time = t3 - t2
    print(f"Inference completed in {inference_time:.4f} seconds.")

    # Metrics Calculations
    acc = accuracy_score(y_test, y_pred)
    prec_macro = precision_score(y_test, y_pred, average='macro', zero_division=0)
    rec_macro = recall_score(y_test, y_pred, average='macro', zero_division=0)
    f1_macro = f1_score(y_test, y_pred, average='macro', zero_division=0)

    # Per-class report
    clf_report = classification_report(
        y_test, y_pred, labels=CEFR_CLASSES, output_dict=True, zero_division=0
    )

    # 6. Generate & Save Confusion Matrix Plot
    cm = confusion_matrix(y_test, y_pred, labels=CEFR_CLASSES)
    
    plt.figure(figsize=(8, 6))
    sns.heatmap(
        cm, annot=True, fmt='d', cmap='Greens',
        xticklabels=CEFR_CLASSES, yticklabels=CEFR_CLASSES
    )
    plt.title('CEFR Level Confusion Matrix - Logistic Regression', fontsize=14, pad=12)
    plt.xlabel('Predicted Label', fontsize=12)
    plt.ylabel('Actual Label', fontsize=12)
    plt.tight_layout()
    plt.savefig(CONFUSION_MATRIX_FILE, dpi=300)
    plt.close()
    print(f"Confusion matrix plot saved to: {CONFUSION_MATRIX_FILE}")

    # 7. Write metrics.txt
    with open(METRICS_FILE, 'w') as f:
        f.write("========================================\n")
        f.write("CEFR CLASSIFICATION - LOGISTIC REGRESSION\n")
        f.write("========================================\n\n")
        f.write("Dataset:\nAlex123321/english_cefr_dataset\n\n")
        f.write(f"Total Samples: {total_samples}\n")
        f.write(f"Training Samples: {train_samples}\n")
        f.write(f"Testing Samples: {test_samples}\n\n")

        f.write("----------------------------------------\n")
        f.write("OVERALL METRICS\n")
        f.write("----------------------------------------\n\n")
        f.write(f"Accuracy: {acc * 100:.2f}%\n")
        f.write(f"Precision (Macro): {prec_macro * 100:.2f}%\n")
        f.write(f"Recall (Macro): {rec_macro * 100:.2f}%\n")
        f.write(f"F1-Score (Macro): {f1_macro * 100:.2f}%\n")
        f.write(f"Macro F1: {f1_macro * 100:.2f}%\n\n")

        f.write("----------------------------------------\n")
        f.write("PER-CLASS METRICS\n")
        f.write("----------------------------------------\n\n")
        f.write(f"{'Class':<8}{'Precision':<13}{'Recall':<12}{'F1-Score':<12}{'Support':<10}\n\n")

        for cls in CEFR_CLASSES:
            res = clf_report[cls]
            f.write(
                f"{cls:<8}{res['precision']*100:<13.2f}{res['recall']*100:<12.2f}"
                f"{res['f1-score']*100:<12.2f}{int(res['support']):<10}\n"
            )

        f.write("\n----------------------------------------\n")
        f.write("TRAINING INFORMATION\n")
        f.write("----------------------------------------\n\n")
        f.write("Model: Logistic Regression (Multinomial + TF-IDF Char N-Grams)\n")
        f.write(f"Training time: {training_time:.2f} seconds\n")
        f.write(f"Inference time: {inference_time:.4f} seconds\n")
        f.write(f"Model size: {model_size_mb:.2f} MB\n")

    print(f"Metrics saved to: {METRICS_FILE}\n")

    # 8. Model Prediction Test
    test_words = ['accent', 'accommodate', 'accountant', 'accuracy', 'acid', 'activate', 'hello', 'sophisticated']
    print("----------------------------------------")
    print("MODEL PREDICTION TEST")
    print("----------------------------------------")
    for word in test_words:
        pred = pipeline.predict([word])[0]
        print(f"Word: {word:<15} Predicted CEFR: {pred}")

if __name__ == '__main__':
    main()
