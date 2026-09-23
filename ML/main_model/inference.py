#!/usr/bin/env python3
"""
CEFR Spoken English Classification Model Runner
Accepts 10-turn conversation assessment input and predicts CEFR level (A1, A2, B1, B2, C1, C2).
"""

import sys
import json

VALID_CEFR_LEVELS = {"A1", "A2", "B1", "B2", "C1", "C2"}

def classify_assessment(payload: dict) -> dict:
    responses = payload.get("responses", [])
    if not isinstance(responses, list):
        raise ValueError("Payload must include a 'responses' array")

    # Future integration: Load PyTorch/BERT/DeBERTa weights or feature extraction
    # model from ML/main_model/model.safetensors or model.pth.
    # For now, as specified in requirements, return B1 placeholder.
    predicted_level = "B1"

    if predicted_level not in VALID_CEFR_LEVELS:
        raise ValueError(f"Invalid CEFR level produced: {predicted_level}")

    return {
        "cefr_level": predicted_level,
        "model_name": "talkly-cefr-classifier-v1",
        "model_version": "0.1.0-placeholder",
        "turn_count": len(responses)
    }

def main():
    try:
        input_data = ""
        if len(sys.argv) > 1:
            arg = sys.argv[1]
            if arg.startswith("{"):
                input_data = arg
            else:
                with open(arg, "r", encoding="utf-8") as f:
                    input_data = f.read()
        else:
            input_data = sys.stdin.read()

        if not input_data.strip():
            # Fallback default evaluation
            result = {
                "cefr_level": "B1",
                "model_name": "talkly-cefr-classifier-v1",
                "model_version": "0.1.0-placeholder"
            }
        else:
            payload = json.loads(input_data)
            result = classify_assessment(payload)

        print(json.dumps(result))
        sys.exit(0)
    except Exception as e:
        error_result = {
            "error": str(e),
            "cefr_level": "B1",
            "model_name": "talkly-cefr-classifier-v1-fallback"
        }
        print(json.dumps(error_result))
        sys.exit(1)

if __name__ == "__main__":
    main()
