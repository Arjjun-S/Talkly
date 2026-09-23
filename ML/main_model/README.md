# CEFR English Proficiency Classification Model

This directory houses the machine learning inference interface for assessing English proficiency according to the Common European Framework of Reference for Languages (CEFR: A1, A2, B1, B2, C1, C2).

## Contract & Interface

The assessment service collects all 10 conversational exchanges at the end of the Level 1 assessment session and provides them to the classification runner.

### Input JSON Structure

The model expects a JSON object containing the `assessment_id` and the complete list of 10 question-response pairs:

```json
{
  "assessment_id": "cly1234567890",
  "responses": [
    {
      "question_number": 1,
      "question": "How was your day today?",
      "response": "It was good. I went to the park and met my friends."
    },
    ...
    {
      "question_number": 10,
      "question": "Before we finish, is there anything you would like to ask me?",
      "response": "How long have you been teaching English?"
    }
  ]
}
```

### Output JSON Structure

The model inference script outputs standard JSON to stdout:

```json
{
  "cefr_level": "B1",
  "model_name": "talkly-cefr-classifier-v1",
  "model_version": "0.1.0-placeholder",
  "confidence": 0.88
}
```

Allowed CEFR levels:
- `A1`: Beginner
- `A2`: Elementary
- `B1`: Intermediate
- `B2`: Upper Intermediate
- `C1`: Advanced
- `C2`: Mastery

## Model Status

Currently, the production weights checkpoint is pending final training on the Cambridge/CEFR spoken corpus. As specified, the interface returns `B1` for all assessments until final model weights are dropped into this directory (`model.safetensors` or `model.pth`).
