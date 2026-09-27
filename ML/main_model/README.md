# Master CEFR Classification Model

## 1. Selected Model Information
- **Selected Architecture**: DeBERTa-v3-base (`deberta_v3_base`)
- **HuggingFace Base Model**: `microsoft/deberta-v3-base`
- **Test Accuracy**: 0.6503
- **Macro F1**: 0.5870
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
```

## 5. Tutor Application Integration Flow
In the AI Tutor Video Call Application, user conversation responses (e.g. 10 combined turns) are concatenated and passed directly to `predict_cefr(combined_text)` to determine the learner's CEFR proficiency level (`A1`, `A2`, `B1`, `B2`, `C1`, `C2`).
