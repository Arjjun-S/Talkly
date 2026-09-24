#!/usr/bin/env python3
"""
inference.py - Production CEFR Level Predictor
Exposes:
  - CLI usage: python ML/main_model/inference.py "Your text here"
  - Python function: predict_cefr(text) -> dict
"""

import os
import sys
import json
import torch
import torch.nn.functional as F
from transformers import AutoTokenizer, AutoModelForSequenceClassification

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, 'model')
LABELS_FILE = os.path.join(BASE_DIR, 'labels.json')

def load_labels():
    if os.path.exists(LABELS_FILE):
        with open(LABELS_FILE, 'r') as f:
            raw = json.load(f)
            return {int(k): v for k, v in raw.items()}
    return {0: "A1", 1: "A2", 2: "B1", 3: "B2", 4: "C1", 5: "C2"}

def predict_cefr(text):
    """
    Predicts CEFR level for input text.
    Returns dict format:
    {
        "cefr_level": "A2",
        "probabilities": {
            "A1": 0.01,
            "A2": 0.72,
            "B1": 0.20,
            "B2": 0.05,
            "C1": 0.01,
            "C2": 0.01
        }
    }
    """
    if not os.path.exists(MODEL_DIR) or not os.listdir(MODEL_DIR):
        raise FileNotFoundError(f"Selected model weights not found in {MODEL_DIR}. Please run training and python ML/code.py.")

    labels_map = load_labels()
    tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR)
    model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)
    model.eval()

    inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=512)
    with torch.no_grad():
        outputs = model(**inputs)
        probs = F.softmax(outputs.logits, dim=-1).squeeze(0).tolist()

    pred_idx = int(torch.argmax(outputs.logits, dim=-1).item())
    pred_label = labels_map.get(pred_idx, f"CLASS_{pred_idx}")

    probabilities = {}
    for i in range(len(probs)):
        lbl = labels_map.get(i, str(i))
        probabilities[lbl] = round(probs[i], 4)

    return {
        "cefr_level": pred_label,
        "probabilities": probabilities
    }

def main():
    if len(sys.argv) < 2:
        input_text = "I went to college yesterday and met my friends."
    else:
        input_text = sys.argv[1]

    result = predict_cefr(input_text)

    print("Input:")
    print(input_text)
    print("
Predicted CEFR:")
    print(result["cefr_level"])
    print("
Probabilities:")
    for lvl, prob in result["probabilities"].items():
        print(f"  {lvl}: {prob:.4f}")

if __name__ == '__main__':
    main()
