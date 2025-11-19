# backend/app/data_loader.py
import pandas as pd
import numpy as np
from pathlib import Path

DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "final_master_dataset.csv"

def load_master_df():
    df = pd.read_csv(DATA_PATH, engine="python")
    # Standardize column names
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
    # Ensure month is int
    if "month" in df.columns:
        df["month"] = df["month"].astype(int)
    # standardize state/district
    df["state"] = df["state"].str.title().str.strip()
    df["district"] = df["district"].str.title().str.strip()
    return df

def build_lookup(df):
    # Precompute grouped aggregations and mapping (state,district,month)->row
    lookup = {}
    for _, r in df.iterrows():
        key = (r["state"], r["district"], int(r["month"]))
        lookup[key] = r.to_dict()
    return lookup
