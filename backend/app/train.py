# backend/app/train.py
import pandas as pd
import numpy as np
from pathlib import Path
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
from joblib import dump
from .data_loader import load_master_df

MODEL_OUT = Path(__file__).resolve().parents[1] / "models" / "risk_model.pkl"

def train_and_save():
    df = load_master_df()
    # Ensure target 'risk_score' exists
    if "risk_score" not in df.columns:
        raise ValueError("risk_score column missing. compute before training.")
    features = ["total_cases","avg_coliform","avg_turbidity","avg_rain_mm",
                "avg_temp_c","avg_humidity","avg_ph","month"]
    X = df[features].fillna(df[features].mean())
    y = df["risk_score"].astype(float)
    X_train, X_test, y_train, y_test = train_test_split(X,y,test_size=0.2,random_state=42)
    model = RandomForestRegressor(n_estimators=200, random_state=42)
    model.fit(X_train, y_train)
    pred = model.predict(X_test)
    print("MSE:", mean_squared_error(y_test, pred))
    print("R2:", r2_score(y_test, pred))
    MODEL_OUT.parent.mkdir(parents=True, exist_ok=True)
    dump(model, MODEL_OUT)
    print("Saved model to", MODEL_OUT)

if __name__ == "__main__":
    train_and_save()
