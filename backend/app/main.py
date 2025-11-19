# backend/app/main.py
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from .data_loader import load_master_df, build_lookup
from .predict_utils import load_model, prepare_features_from_row, predict_risk
from typing import Optional

app = FastAPI(title="Disease Risk API")
# Allow the frontend (served locally) to access the API during development
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
df = load_master_df()
lookup = build_lookup(df)
model = None

@app.on_event("startup")
def startup_event():
    global model
    model = load_model()

class PredictRequest(BaseModel):
    state: str
    district: str
    year: Optional[int] = None
    month: int
    ph: Optional[float] = None
    turbidity: Optional[float] = None
    coliform: Optional[float] = None

@app.get("/states")
def get_states():
    return sorted(df["state"].unique().tolist())

@app.get("/districts")
def get_districts(state: str):
    state = state.title().strip()
    districts = df[df["state"]==state]["district"].unique().tolist()
    return sorted(districts)

@app.post("/predict")
def predict(req: PredictRequest):
    key = (req.state.title().strip(), req.district.title().strip(), int(req.month))
    row = lookup.get(key)
    if row is None:
        # fallback: use average row across state for that month, else global median
        state_rows = df[(df["state"]==req.state.title().strip()) & (df["month"]==req.month)]
        if len(state_rows)>0:
            row = state_rows.mean(numeric_only=True).to_dict()
            # keep district/name fields
            row["state"] = req.state.title().strip()
            row["district"] = req.district.title().strip()
            row["disease"] = state_rows["disease"].mode().iloc[0] if "disease" in state_rows else ""
        else:
            row = df.mean(numeric_only=True).to_dict()
            row["state"] = req.state.title().strip()
            row["district"] = req.district.title().strip()
    overrides = {}
    if req.ph is not None: overrides["avg_ph"]=req.ph
    if req.turbidity is not None: overrides["avg_turbidity"]=req.turbidity
    if req.coliform is not None: overrides["avg_coliform"]=req.coliform
    # prepare features consistent with training
    X, feature_names = prepare_features_from_row(row, overrides=overrides)
    risk = predict_risk(model, X)
    # Determine likely outbreak disease: top disease by avg cases in that state-month
    state_month = df[(df["state"]==req.state.title().strip()) & (df["month"]==req.month)]
    top_disease = None
    if len(state_month)>0:
        top_disease = state_month.groupby("disease")["no._of_cases"].sum().sort_values(ascending=False).index[0]
    # Aggregates
    avg_cases = float(state_month["no._of_cases"].mean()) if len(state_month)>0 else float(df["no._of_cases"].mean())
    avg_temp = float(state_month["avg_temp_c"].mean()) if "avg_temp_c" in state_month else None
    # disease distribution for pie chart
    disease_counts = state_month.groupby("disease")["no._of_cases"].sum().to_dict() if len(state_month)>0 else {}
    return {
        "risk_score": risk,
        "predicted_outbreak_disease": top_disease,
        "avg_cases": avg_cases,
        "avg_temp_c": avg_temp,
        "disease_counts": disease_counts
    }
