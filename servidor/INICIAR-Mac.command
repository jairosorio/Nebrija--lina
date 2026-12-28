#!/bin/bash
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:$PATH"
command -v uv >/dev/null || { echo "Preparando el computador. Solo pasa la primera vez."; curl -LsSf https://astral.sh/uv/install.sh | sh; }
uv run --no-project --python 3.12 --with sherpa-onnx==2.0.4 --with "numpy<3" servidor.py
