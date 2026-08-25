from __future__ import annotations

import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from threading import Lock

import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from src.models import ModelService
from src.preprocessing import clean_dataframe
from src.arbitration import arbitrate
from src.schemas import (
    ActionResponse,
    CustomerProfile,
    FeedbackRequest,
    FeedbackResponse,
    NBAEvaluateRequest,
    NBAEvaluateResponse,
)

BASE = Path(__file__).resolve().parent
DATA_DIR = BASE / "data"
ARTIFACT_DIR = DATA_DIR / "artifacts"
FEEDBACK_FILE = DATA_DIR / "feedback.jsonl"
FEEDBACK_LOCK = Lock()

app = FastAPI(
    title="Telco Next-Best-Action Engine",
    version="1.0.0",
    description="Production-oriented customer scoring and decision arbitration API.",
)

allowed_origins = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
).split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[x.strip() for x in allowed_origins if x.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model_service = ModelService(ARTIFACT_DIR)

def normalize_customer_schema(df: pd.DataFrame) -> pd.DataFrame:
    aliases = {
        "CustomerID": "customerID",
        "Senior Citizen": "SeniorCitizen",
        "Tenure Months": "tenure",
        "Phone Service": "PhoneService",
        "Multiple Lines": "MultipleLines",
        "Monthly Charges": "MonthlyCharges",
        "Total Charges": "TotalCharges",
        "Internet Service": "InternetService",
        "Online Security": "OnlineSecurity",
        "Online Backup": "OnlineBackup",
        "Device Protection": "DeviceProtection",
        "Tech Support": "TechSupport",
        "Streaming TV": "StreamingTV",
        "Streaming Movies": "StreamingMovies",
        "Paperless Billing": "PaperlessBilling",
        "Payment Method": "PaymentMethod",
    }
    out = df.copy()
    for source, target in aliases.items():
        if source in out.columns and target not in out.columns:
            out[target] = out[source]
    return out

def load_customers() -> pd.DataFrame:
    parquet = ARTIFACT_DIR / "customers.parquet"
    csv = DATA_DIR / "telco_customer_churn.csv"
    if parquet.exists():
        return normalize_customer_schema(pd.read_parquet(parquet))
    if csv.exists():
        return normalize_customer_schema(clean_dataframe(pd.read_csv(csv)))
    return pd.DataFrame()

def find_customer(customer_id: str) -> dict:
    df = load_customers()
    if df.empty or "customerID" not in df.columns:
        raise HTTPException(503, "Customer data is unavailable. Train/load the dataset first.")
    row = df.loc[df["customerID"].astype(str) == str(customer_id)]
    if row.empty:
        raise HTTPException(404, "Customer not found")
    record = row.iloc[0].to_dict()
    for key, value in list(record.items()):
        if pd.isna(value):
            record[key] = None
    record["customer_id"] = str(record.pop("customerID"))
    return record

def evaluate(customer: dict) -> NBAEvaluateResponse:
    if not model_service.ready:
        raise HTTPException(503, "Model is not ready. Run the training command first.")
    model = model_service.score(customer)
    actions = arbitrate(customer, model, model_service)
    profile = CustomerProfile(
        customer_id=str(customer["customer_id"]),
        churn_probability=model["churn_probability"],
        risk_band=model["risk_band"],
        clv=model["clv"],
    )
    return NBAEvaluateResponse(
        customer=customer,
        model=profile,
        actions=[ActionResponse(**x) for x in actions],
    )

@app.get("/health")
def health():
    return {"status": "ok", "model_ready": model_service.ready}

@app.get("/api/customers/{customer_id}")
def get_customer(customer_id: str):
    customer = find_customer(customer_id)
    if model_service.ready:
        scored = model_service.score(customer)
        customer.update(scored)
    return customer

@app.post("/api/nba/evaluate", response_model=NBAEvaluateResponse)
def evaluate_nba(request: NBAEvaluateRequest):
    if request.customer_id:
        customer = find_customer(request.customer_id)
    elif request.attributes:
        customer = dict(request.attributes)
        customer["customer_id"] = str(customer.get("customer_id", "manual-profile"))
    else:
        raise HTTPException(422, "Provide customer_id or attributes")
    return evaluate(customer)

@app.post("/api/nba/feedback", response_model=FeedbackResponse)
def record_feedback(request: FeedbackRequest):
    feedback_id = str(uuid.uuid4())
    event = {
        "feedback_id": feedback_id,
        **request.model_dump(),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with FEEDBACK_LOCK:
        with FEEDBACK_FILE.open("a", encoding="utf-8") as f:
            f.write(json.dumps(event) + "\n")
    return FeedbackResponse(status="recorded", feedback_id=feedback_id)
