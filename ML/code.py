#!/usr/bin/env python3
"""
code.py - Main CEFR Model Comparison & Master Selection Script
This script does NOT train models.
It inspects evaluation results from all three trained models (DeBERTa-v3-base,
RoBERTa-base, DistilRoBERTa), selects the best model based on Test Accuracy,
copies the complete model directory into ML/main_model/model/, and generates
inference.py, labels.json, model_metadata.json, and main_model/README.md.
"""

import os
import re
import json
import shutil

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MAIN_MODEL_DIR = os.path.join(BASE_DIR, 'main_model')
TARGET_MODEL_FOLDER = os.path.join(MAIN_MODEL_DIR, 'model')

MODEL_CONFIGS = [
    {
        'id': 'deberta_v3_base',
        'name': 'DeBERTa-v3-base',
        'base_model': 'microsoft/deberta-v3-base',
        'metrics_file': os.path.join(BASE_DIR, 'deberta_v3_base', 'metrics.txt'),
        'model_folder': os.path.join(BASE_DIR, 'deberta_v3_base', 'model'),
    },
    {
        'id': 'roberta_base',
        'name': 'RoBERTa-base',
        'base_model': 'FacebookAI/roberta-base',
        'metrics_file': os.path.join(BASE_DIR, 'roberta_base', 'metrics.txt'),
        'model_folder': os.path.join(BASE_DIR, 'roberta_base', 'model'),
    },
    {
        'id': 'distilroberta',
        'name': 'DistilRoBERTa',
        'base_model': 'distilroberta-base',
        'metrics_file': os.path.join(BASE_DIR, 'distilroberta', 'metrics.txt'),
        'model_folder': os.path.join(BASE_DIR, 'distilroberta', 'model'),
    }
]

DEFAULT_LABELS = {
    "0": "A1",
    "1": "A2",
    "2": "B1",
    "3": "B2",
    "4": "C1",
    "5": "C2"
}

def parse_metrics_txt(filepath):
    if not os.path.exists(filepath):
        return None

    with open(filepath, 'r') as f:
        content = f.read()

    test_acc, test_f1, test_prec, test_rec = None, None, None, None

    # Parse Test Results block
    test_section = re.search(r'TEST RESULTS\s*[-]*\s*(.*?)(?=\n-|\Z)', content, re.DOTALL)
    if test_section:
        sec_text = test_section.group(1)
        m_acc = re.search(r'Accuracy:\s*([\d\.]+)', sec_text)
        m_f1 = re.search(r'F1 Macro:\s*([\d\.]+)', sec_text)
        m_prec = re.search(r'Precision Macro:\s*([\d\.]+)', sec_text)
        m_rec = re.search(r'Recall Macro:\s*([\d\.]+)', sec_text)

        if m_acc: test_acc = float(m_acc.group(1))
        if m_f1: test_f1 = float(m_f1.group(1))
        if m_prec: test_prec = float(m_prec.group(1))
        if m_rec: test_rec = float(m_rec.group(1))

    return {
        'test_accuracy': test_acc if test_acc is not None else 0.0,
        'macro_f1': test_f1 if test_f1 is not None else 0.0,
        'macro_precision': test_prec if test_prec is not None else 0.0,
        'macro_recall': test_rec if test_rec is not None else 0.0
    }

def main():
    print("========================================")
    print("    CEFR TRANSFORMER MODEL COMPARISON")
    print("========================================\n")

    results = []
    missing_models = []

    for config in MODEL_CONFIGS:
        metrics = parse_metrics_txt(config['metrics_file'])
        if metrics is None:
            missing_models.append(config['name'])
            results.append({
                'config': config,
                'test_accuracy': 0.0,
                'macro_f1': 0.0,
                'macro_precision': 0.0,
                'macro_recall': 0.0,
                'status': 'Not Trained / Missing metrics.txt'
            })
        else:
            results.append({
                'config': config,
                'test_accuracy': metrics['test_accuracy'],
                'macro_f1': metrics['macro_f1'],
                'macro_precision': metrics['macro_precision'],
                'macro_recall': metrics['macro_recall'],
                'status': 'Complete'
            })

    # Display comparison table
    print(f"{'Model':<22} {'Test Accuracy':<15} {'Macro F1':<12} {'Status'}")
    print("-" * 65)
    for res in results:
        cfg = res['config']
        print(f"{cfg['name']:<22} {res['test_accuracy']:<15.4f} {res['macro_f1']:<12.4f} {res['status']}")

    if missing_models and len(missing_models) == len(MODEL_CONFIGS):
        print("\n[Notice] No model metrics.txt files were found.")
        print("Please train the models first using:")
        print("  python ML/deberta_v3_base/train.py")
        print("  python ML/roberta_base/train.py")
        print("  python ML/distilroberta/train.py")
        print("\nThen run python ML/code.py again.")

        # Create main_model template files for initial structure readiness
        create_main_model_structure(
            selected_config=MODEL_CONFIGS[0],
            best_res={'test_accuracy': 0.0, 'macro_f1': 0.0, 'macro_precision': 0.0, 'macro_recall': 0.0},
            copy_weights=False
        )
        return

    # Select best model: highest test_accuracy, tie-breaker: macro_f1
    sorted_res = sorted(results, key=lambda x: (x['test_accuracy'], x['macro_f1']), reverse=True)
    best = sorted_res[0]
    best_cfg = best['config']

    print("\n----------------------------------------")
    print(f"Best model: {best_cfg['name']}")
    print(f"Best accuracy: {best['test_accuracy']:.4f}")
    print(f"Macro F1: {best['macro_f1']:.4f}")
    print("----------------------------------------\n")

    create_main_model_structure(
        selected_config=best_cfg,
        best_res=best,
        copy_weights=os.path.exists(best_cfg['model_folder'])
    )

def create_main_model_structure(selected_config, best_res, copy_weights=True):
    os.makedirs(MAIN_MODEL_DIR, exist_ok=True)

    # 1. Copy model weights directory if available
    if copy_weights and os.path.exists(selected_config['model_folder']):
        if os.path.exists(TARGET_MODEL_FOLDER):
            shutil.rmtree(TARGET_MODEL_FOLDER)
        shutil.copytree(selected_config['model_folder'], TARGET_MODEL_FOLDER)
        print(f"Copied complete model directory from {selected_config['model_folder']} -> {TARGET_MODEL_FOLDER}")
    else:
        os.makedirs(TARGET_MODEL_FOLDER, exist_ok=True)
        print(f"Created main model folder at {TARGET_MODEL_FOLDER}")

    # 2. Save labels.json
    labels_file = os.path.join(MAIN_MODEL_DIR, 'labels.json')
    with open(labels_file, 'w') as f:
        json.dump(DEFAULT_LABELS, f, indent=4)
    print(f"Saved {labels_file}")

    # 3. Save model_metadata.json
    meta_file = os.path.join(MAIN_MODEL_DIR, 'model_metadata.json')
    meta_data = {
        "selected_model": selected_config['id'],
        "model_name": selected_config['name'],
        "base_model": selected_config['base_model'],
        "test_accuracy": best_res['test_accuracy'],
        "macro_f1": best_res['macro_f1'],
        "macro_precision": best_res.get('macro_precision', 0.0),
        "macro_recall": best_res.get('macro_recall', 0.0),
        "selection_metric": "test_accuracy",
        "random_seed": 42
    }
    with open(meta_file, 'w') as f:
        json.dump(meta_data, f, indent=4)
    print(f"Saved {meta_file}")

    # 4. Generate inference.py
    inference_file = os.path.join(MAIN_MODEL_DIR, 'inference.py')
    inference_code = '''#!/usr/bin/env python3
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
    print("\nPredicted CEFR:")
    print(result["cefr_level"])
    print("\nProbabilities:")
    for lvl, prob in result["probabilities"].items():
        print(f"  {lvl}: {prob:.4f}")

if __name__ == '__main__':
    main()
'''
    with open(inference_file, 'w') as f:
        f.write(inference_code)
    print(f"Saved {inference_file}")

    # 5. Generate main_model/README.md
    readme_file = os.path.join(MAIN_MODEL_DIR, 'README.md')
    readme_code = f'''# Master CEFR Classification Model

## 1. Selected Model Information
- **Selected Architecture**: {selected_config['name']} (`{selected_config['id']}`)
- **HuggingFace Base Model**: `{selected_config['base_model']}`
- **Test Accuracy**: {best_res['test_accuracy']:.4f}
- **Macro F1**: {best_res['macro_f1']:.4f}
- **Selection Metric**: Highest measured Test Accuracy among DeBERTa-v3-base, RoBERTa-base, and DistilRoBERTa.

## 2. Selection Rationale
`ML/code.py` automatically compares all trained candidate models on the exact same stratified test dataset split (`random_seed=42`). The model with the highest test accuracy is automatically selected and exported to `ML/main_model/model/`.

## 3. Directory Structure
```
ML/main_model/
├── model/                  # HuggingFace model weights & tokenizer
├── inference.py            # Primary inference entry point
├── labels.json             # ID to CEFR label mapping
├── model_metadata.json     # Experiment selection metadata
└── README.md               # Application integration documentation
```

## 4. How to Run Prediction

### Command Line Interface
```bash
python ML/main_model/inference.py "I enjoyed playing football with my friends."
```

### Python Application Export
```python
from ML.main_model.inference import predict_cefr

result = predict_cefr("I went to college yesterday and met my friends.")
print(result)
```

### Expected Output Format
```json
{{
    "cefr_level": "A2",
    "probabilities": {{
        "A1": 0.01,
        "A2": 0.72,
        "B1": 0.20,
        "B2": 0.05,
        "C1": 0.01,
        "C2": 0.01
    }}
}}
```

## 5. Tutor Application Integration Flow
In the AI Tutor Video Call Application, user conversation responses (e.g. 10 combined turns) are concatenated and passed directly to `predict_cefr(combined_text)` to determine the learner's CEFR proficiency level (`A1`, `A2`, `B1`, `B2`, `C1`, `C2`).
'''
    with open(readme_file, 'w') as f:
        f.write(readme_code)
    print(f"Saved {readme_file}")

if __name__ == '__main__':
    main()
