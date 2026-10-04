"""App-wide settings: version, file locations and environment switches."""

import os
from pathlib import Path

VERSION = "2.1.0"

BACKEND_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BACKEND_DIR / "data"
RAW_DIR = DATA_DIR / "raw"
CURATED_DIR = DATA_DIR / "curated"
MODEL_DIR = BACKEND_DIR / "models"
MODEL_PATH = MODEL_DIR / "model.joblib"
METRICS_PATH = MODEL_DIR / "metrics.json"
FRONTEND_DIST = BACKEND_DIR.parent / "frontend" / "dist"

# Claude parsing is used when a key is set, unless MEDORA_USE_CLAUDE=0.
USE_CLAUDE = os.getenv("MEDORA_USE_CLAUDE", "1") != "0" and bool(os.getenv("ANTHROPIC_API_KEY"))
CLAUDE_MODEL = os.getenv("MEDORA_CLAUDE_MODEL", "claude-opus-5-5")
