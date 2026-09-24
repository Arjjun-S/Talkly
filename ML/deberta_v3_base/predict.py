#!/usr/bin/env python3
"""
predict.py - DeBERTa-v3-base Prediction CLI
Usage: python ML/deberta_v3_base/predict.py "Your sentence here"
"""

import os
import sys
import torch
import torch.nn.functional as F
from transformers import AutoTokenizer, AutoModelForSequenceClassification

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, 'model')

ID2LABEL = {0: "A1", 1: "A2", 2: "B1", 3: "B2", 4: "C1", 5: "C2"}

def predict_cefr(text):
    if not os.path.exists(MODEL_DIR):
        raise FileNotFoundError(f"Model directory not found at {MODEL_DIR}. Run train.py first.")

    tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR)
    model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)
    model.eval()

    inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=512)
    with torch.no_grad():
        outputs = model(**inputs)
        probs = F.softmax(outputs.logits, dim=-1).squeeze(0).tolist()

    pred_idx = int(torch.argmax(outputs.logits, dim=-1).item())
    pred_label = ID2LABEL[pred_idx]

    prob_dict = {ID2LABEL[i]: round(probs[i], 4) for i in range(len(probs))}

    return pred_label, prob_dict

def main():
    if len(sys.argv) < 2:
        input_text = "I went to college yesterday and met my friends."
    else:
        input_text = sys.argv[1]

    pred_label, prob_dict = predict_cefr(input_text)

    print("Input:")
    print(input_text)
    print("\nPrediction:")
    print(pred_label)
    print("\nProbabilities:")
    for lvl, prob in prob_dict.items():
        print(f"  {lvl}: {prob:.4f}")

if __name__ == '__main__':
    main()
