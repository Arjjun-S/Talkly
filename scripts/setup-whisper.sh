#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
WHISPER_DIR="$ROOT_DIR/server/services/stt/whisper/whisper.cpp"
MODEL_NAME="tiny.en"
MODEL_FILE="$WHISPER_DIR/models/ggml-${MODEL_NAME}.bin"

echo "[Whisper Setup] Root Directory: $ROOT_DIR"
echo "[Whisper Setup] Target Directory: $WHISPER_DIR"

# 1. Clone whisper.cpp if not present
if [ ! -f "$WHISPER_DIR/CMakeLists.txt" ] && [ ! -f "$WHISPER_DIR/Makefile" ]; then
  echo "[Whisper Setup] Cloning whisper.cpp repository..."
  rm -rf "$WHISPER_DIR"
  mkdir -p "$(dirname "$WHISPER_DIR")"
  git clone https://github.com/ggml-org/whisper.cpp.git "$WHISPER_DIR"
else
  echo "[Whisper Setup] whisper.cpp repository already exists."
fi

cd "$WHISPER_DIR"

# 2. Build whisper-cli for Intel Mac / CPU inference
echo "[Whisper Setup] Compiling whisper.cpp CLI binary for CPU inference..."
if [ -f "./models/download-ggml-model.sh" ]; then
  chmod +x ./models/download-ggml-model.sh
fi

make -j4 whisper-cli || make whisper-cli || make -j4 main || make main

# Check compiled binary name (whisper-cli or main)
WHISPER_BIN=""
if [ -f "./whisper-cli" ]; then
  WHISPER_BIN="./whisper-cli"
elif [ -f "./main" ]; then
  WHISPER_BIN="./main"
elif [ -f "./build/bin/whisper-cli" ]; then
  WHISPER_BIN="./build/bin/whisper-cli"
elif [ -f "./build/bin/main" ]; then
  WHISPER_BIN="./build/bin/main"
fi

if [ -z "$WHISPER_BIN" ]; then
  echo "[Whisper Setup ERROR] Failed to find compiled whisper binary!"
  exit 1
fi

echo "[Whisper Setup] Binary compiled successfully: $WHISPER_BIN"

# 3. Download tiny.en model if not present
if [ ! -f "$MODEL_FILE" ]; then
  echo "[Whisper Setup] Downloading ggml-${MODEL_NAME}.bin model..."
  if [ -f "./models/download-ggml-model.sh" ]; then
    ./models/download-ggml-model.sh "$MODEL_NAME"
  else
    mkdir -p ./models
    curl -L "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-${MODEL_NAME}.bin" -o "$MODEL_FILE"
  fi
else
  echo "[Whisper Setup] Model file ggml-${MODEL_NAME}.bin already exists."
fi

# 4. Verify Setup
if [ -f "$MODEL_FILE" ]; then
  echo "[Whisper Setup SUCCESS] Local Whisper setup complete!"
  echo "  Binary: $WHISPER_DIR/$WHISPER_BIN"
  echo "  Model:  $MODEL_FILE"
else
  echo "[Whisper Setup ERROR] Model file not found at $MODEL_FILE"
  exit 1
fi
