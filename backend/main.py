from __future__ import annotations

import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from threading import Lock

import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from src.models import ModelService
from src.preprocessing import clean_dataframe
from src.arbitration import BASE_ACTIONS, arbitrate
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
FRONTEND_DIR = BASE.parent / "frontend" / "dist"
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

def scored_customers() -> pd.DataFrame:
    customers = load_customers()
    if customers.empty or "customerID" not in customers.columns:
        raise HTTPException(503, "Customer data is unavailable. Train/load the dataset first.")
    if not model_service.ready:
        raise HTTPException(503, "Model is not ready. Run the training command first.")
    scored = model_service.score_many(customers)
    result = customers.copy()
    result["customer_id"] = result["customerID"].astype(str)
    result = pd.concat([result, scored], axis=1)
    return result

def json_records(frame: pd.DataFrame) -> list[dict]:
    records = frame.astype(object).where(pd.notna(frame), None).to_dict(orient="records")
    return records

def read_feedback() -> list[dict]:
    if not FEEDBACK_FILE.exists():
        return []
    events = []
    try:
        with FEEDBACK_LOCK:
            with FEEDBACK_FILE.open("r", encoding="utf-8") as file:
                for line_number, line in enumerate(file, start=1):
                    if line.strip():
                        try:
                            events.append(json.loads(line))
                        except json.JSONDecodeError as error:
                            raise HTTPException(500, f"Invalid feedback record on line {line_number}.") from error
    except OSError as error:
        raise HTTPException(500, "Feedback history is temporarily unavailable.") from error
    return events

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

@app.get("/api/customers")
def list_customers(
    search: str = "",
    contract: str = "",
    risk_band: str = "",
    churned: bool | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
):
    frame = scored_customers()
    if search.strip():
        frame = frame.loc[frame["customer_id"].str.contains(search.strip(), case=False, na=False)]
    if contract:
        frame = frame.loc[frame["Contract"].astype(str) == contract]
    if risk_band:
        frame = frame.loc[frame["risk_band"] == risk_band]
    if churned is not None and "Churn Value" in frame.columns:
        frame = frame.loc[pd.to_numeric(frame["Churn Value"], errors="coerce").eq(int(churned))]
    total = len(frame)
    start = (page - 1) * page_size
    columns = [
        "customer_id", "tenure", "MonthlyCharges", "Contract",
        "churn_probability", "risk_band", "Churn Value",
    ]
    frame = frame.sort_values("churn_probability", ascending=False).iloc[start:start + page_size]
    frame = frame.rename(columns={
        "tenure": "tenure_months",
        "MonthlyCharges": "monthly_charges",
        "Contract": "contract",
        "Churn Value": "churned",
    })
    output_columns = [{
        "tenure": "tenure_months",
        "MonthlyCharges": "monthly_charges",
        "Contract": "contract",
        "Churn Value": "churned",
    }.get(column, column) for column in columns]
    return {"items": json_records(frame[output_columns]), "total": total, "page": page, "page_size": page_size}

@app.get("/api/overview")
def get_overview():
    frame = scored_customers()
    total = len(frame)
    churned = pd.to_numeric(frame.get("Churn Value", 0), errors="coerce").fillna(0).astype(int)
    high_risk = frame["churn_probability"] >= 0.65
    monthly = pd.to_numeric(frame["MonthlyCharges"], errors="coerce").fillna(0)
    recent = sorted(read_feedback(), key=lambda event: event.get("timestamp", ""), reverse=True)[:8]
    action_labels = {candidate.action_id: candidate.label for candidate in BASE_ACTIONS}
    for event in recent:
        event["action_label"] = action_labels.get(event.get("action_id"), event.get("action_id", "Unknown action"))
    return {
        "total_customers": total,
        "churned_customers": int(churned.sum()),
        "churn_rate": round(float(churned.mean()) if total else 0, 4),
        "high_risk_customers": int(high_risk.sum()),
        "revenue_at_risk": round(float((monthly * frame["churn_probability"]).sum()), 2),
        "recent_activity": recent,
    }

@app.get("/api/analytics")
def get_analytics(contract: str = "", risk_band: str = ""):
    frame = scored_customers()
    if contract:
        frame = frame.loc[frame["Contract"].astype(str) == contract].copy()
    if risk_band:
        frame = frame.loc[frame["risk_band"] == risk_band].copy()
    churned = pd.to_numeric(frame.get("Churn Value", 0), errors="coerce").fillna(0).astype(int)
    frame = frame.assign(
        _churned=churned,
        _monthly=pd.to_numeric(frame["MonthlyCharges"], errors="coerce").fillna(0),
        _tenure=pd.to_numeric(frame["tenure"], errors="coerce").fillna(0),
    )
    risk_order = ["low", "medium", "high", "critical"]
    risk = frame.groupby("risk_band", observed=False).agg(
        customers=("customer_id", "count"),
        revenue_at_risk=("_monthly", lambda values: float((values * frame.loc[values.index, "churn_probability"]).sum())),
    ).reindex(risk_order, fill_value=0).reset_index()
    contract = frame.groupby("Contract", dropna=False).agg(
        customers=("customer_id", "count"),
        churn_rate=("_churned", "mean"),
        average_probability=("churn_probability", "mean"),
        monthly_revenue=("_monthly", "sum"),
    ).reset_index().rename(columns={"Contract": "contract"})
    tenure_bins = [-1, 6, 12, 24, 48, float("inf")]
    tenure_labels = ["0-6", "7-12", "13-24", "25-48", "49+"]
    frame["tenure_group"] = pd.cut(frame["_tenure"], bins=tenure_bins, labels=tenure_labels)
    tenure = frame.groupby("tenure_group", observed=False).agg(
        customers=("customer_id", "count"),
        churn_rate=("_churned", "mean"),
        average_probability=("churn_probability", "mean"),
    ).reset_index().rename(columns={"tenure_group": "tenure_group"})
    charge_bins = [0, 30, 60, 90, 120, float("inf")]
    charge_labels = ["<$30", "$30-60", "$60-90", "$90-120", "$120+"]
    frame["charge_group"] = pd.cut(frame["_monthly"], bins=charge_bins, labels=charge_labels, include_lowest=True)
    charges = frame.groupby("charge_group", observed=False).agg(
        customers=("customer_id", "count"),
        average_probability=("churn_probability", "mean"),
        churn_rate=("_churned", "mean"),
        average_monthly_charge=("_monthly", "mean"),
    ).reset_index().rename(columns={"charge_group": "charge_group"})
    clv_bins = [0, 500, 1000, 2000, 4000, float("inf")]
    clv_labels = ["<$500", "$500-1k", "$1k-2k", "$2k-4k", "$4k+"]
    frame["clv_group"] = pd.cut(frame["clv"], bins=clv_bins, labels=clv_labels, include_lowest=True)
    clv = frame.groupby("clv_group", observed=False).agg(
        customers=("customer_id", "count"),
        average_clv=("clv", "mean"),
        revenue_at_risk=("_monthly", lambda values: float((values * frame.loc[values.index, "churn_probability"]).sum())),
    ).reset_index().rename(columns={"clv_group": "clv_group"})
    churn_distribution = pd.DataFrame([
        {"status": "Churned", "customers": int(frame["_churned"].sum())},
        {"status": "Active", "customers": int(len(frame) - frame["_churned"].sum())},
    ])
    return {
        "total_customers": len(frame),
        "churn_rate": round(float(frame["_churned"].mean()) if len(frame) else 0, 4),
        "revenue_at_risk": round(float((frame["_monthly"] * frame["churn_probability"]).sum()), 2),
        "churn_distribution": json_records(churn_distribution),
        "risk_segments": json_records(risk),
        "contract": json_records(contract),
        "tenure": json_records(tenure),
        "monthly_charges": json_records(charges),
        "clv": json_records(clv),
    }

@app.get("/api/decision-history")
def get_decision_history():
    events = sorted(read_feedback(), key=lambda event: event.get("timestamp", ""), reverse=True)
    action_labels = {candidate.action_id: candidate.label for candidate in BASE_ACTIONS}
    history = []
    for event in events:
        record = dict(event)
        record["action_label"] = action_labels.get(record.get("action_id"), record.get("action_id", "Unknown action"))
        try:
            customer = find_customer(record.get("customer_id", ""))
            model = model_service.score(customer)
            action = next(
                (item for item in arbitrate(customer, model, model_service) if item["action_id"] == record.get("action_id")),
                None,
            )
            record["expected_net_value"] = action["env"] if action else None
        except HTTPException:
            record["expected_net_value"] = None
        history.append(record)
    return {"items": history}

@app.get("/api/model-metrics")
def get_model_metrics():
    metrics_path = ARTIFACT_DIR / "metrics.json"
    if not metrics_path.exists():
        raise HTTPException(503, "Model metrics are unavailable. Train the model first.")
    try:
        return json.loads(metrics_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise HTTPException(500, "Model metrics could not be read.") from error

@app.get("/api/rules")
def get_rules():
    return {
        "source": "backend/src/arbitration.py and backend/src/models.py",
        "rules": [
            {"name": "Upsell eligibility", "condition": "Churn probability must be 0.65 or lower.", "effect": "Suppresses security and premium upsell actions above the risk threshold."},
            {"name": "Contract migration incentive", "condition": "Contract is Month-to-month.", "effect": "Only then is the contract retention action eligible."},
            {"name": "Tech Support bundle", "condition": "Internet service is active and Tech Support is No.", "effect": "Suppresses the bundle if service is absent or support is already active."},
            {"name": "AutoPay incentive", "condition": "Payment method contains check.", "effect": "Targets manual/check payment methods only."},
            {"name": "Security bundle", "condition": "Online Security is No.", "effect": "Suppresses the bundle when security is already active."},
            {"name": "Premium service upgrade", "condition": "Churn probability is 0.65 or lower and tenure is at least 12 months.", "effect": "Eligible customers can receive the premium upgrade recommendation."},
            {"name": "Recommendation priority", "condition": "Eligible actions are sorted by expected net value.", "effect": "Suppressed actions are excluded from eligible recommendations."},
        ],
        "actions": [
            {
                "action_id": candidate.action_id,
                "action_type": candidate.action_type,
                "label": candidate.label,
                "estimated_cost": candidate.cost,
                "expected_revenue_delta": candidate.revenue_delta,
                "priority": candidate.priority,
            }
            for candidate in BASE_ACTIONS
        ],
    }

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

if (FRONTEND_DIR / "index.html").is_file():
    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str):
        frontend_root = FRONTEND_DIR.resolve()
        requested_file = (frontend_root / full_path).resolve()
        if not requested_file.is_relative_to(frontend_root):
            raise HTTPException(404, "Not found")
        if requested_file.is_file():
            return FileResponse(requested_file)
        if full_path.startswith("api/") or Path(full_path).suffix:
            raise HTTPException(404, "Not found")
        return FileResponse(frontend_root / "index.html")
