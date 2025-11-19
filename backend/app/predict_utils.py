# backend/app/predict_utils.py
import numpy as np
import pandas as pd
from joblib import load
from pathlib import Path

MODEL_PATH = Path(__file__).resolve().parents[1] / "models" / "risk_model.pkl"

def load_model():
    try:
        return load(MODEL_PATH)
    except Exception as e:
        # If the model cannot be loaded (pickle incompatibility, missing file, etc.),
        # log the error and return None so the API can still start.
        print(f"Warning: failed to load model from {MODEL_PATH}: {e}")
        return None

def prepare_features_from_row(row_dict, overrides=None):
    # row_dict: a dict with columns from CSV row
    # overrides: dict may contain ph, turbidity, coliform_count, month
    r = dict(row_dict)
    if overrides:
        for k,v in overrides.items():
            if k in r and v is not None:
                r[k] = v
    # Choose the same features used during training
    features = [
        "total_cases","avg_coliform","avg_turbidity","avg_rain_mm",
        "avg_temp_c","avg_humidity","avg_ph","month"
    ]
    X = np.array([r.get(f, 0) for f in features], dtype=float).reshape(1, -1)
    return X, features

def predict_risk(model, X):
    if model is None:
        # If no model is available, return a safe default (0.0) and avoid crashing.
        print("Warning: predict_risk called but model is None — returning 0.0")
        return 0.0
    pred = model.predict(X)
    # clip 0-1
    return float(np.clip(pred[0], 0.0, 1.0))
