from __future__ import annotations

from pathlib import Path
from typing import Any
import joblib
import numpy as np
import pandas as pd

from .features import add_features, customer_value

class ModelService:
    def __init__(self, artifact_dir: str | Path):
        self.artifact_dir = Path(artifact_dir)
        self.pipeline_path = self.artifact_dir / "churn_pipeline.joblib"
        self.pipeline = joblib.load(self.pipeline_path) if self.pipeline_path.exists() else None

    @property
    def ready(self) -> bool:
        return self.pipeline is not None

    def score(self, customer: dict[str, Any]) -> dict[str, Any]:
        if not self.ready:
            raise RuntimeError("Model artifact not found. Run: python -m notebooks.train")

        frame = pd.DataFrame([customer])
        frame = add_features(frame)

        # Training used the raw cleaned schema. Keep only columns known to the fitted pipeline.
        expected = list(self.pipeline.feature_names_in_)
        frame = frame.reindex(columns=expected, fill_value=np.nan)

        churn_probability = float(self.pipeline.predict_proba(frame)[:, 1][0])
        clv = customer_value(pd.DataFrame([customer]))

        risk_band = (
            "critical" if churn_probability >= 0.75
            else "high" if churn_probability >= 0.65
            else "medium" if churn_probability >= 0.40
            else "low"
        )

        return {
            "churn_probability": round(churn_probability, 4),
            "risk_band": risk_band,
            "clv": round(clv, 2),
        }

    def score_many(self, customers: pd.DataFrame) -> pd.DataFrame:
        if not self.ready:
            raise RuntimeError("Model artifact not found. Run: python -m notebooks.train")
        frame = add_features(customers)
        expected = list(self.pipeline.feature_names_in_)
        model_frame = frame.reindex(columns=expected, fill_value=np.nan)
        probabilities = self.pipeline.predict_proba(model_frame)[:, 1]
        monthly = pd.to_numeric(customers["MonthlyCharges"], errors="coerce").fillna(0)
        tenure = pd.to_numeric(customers["tenure"], errors="coerce").fillna(0)
        remaining = np.maximum(6.0, 30.0 - np.minimum(24.0, tenure * 0.25))
        clv = (monthly * remaining * 0.72).round(2)
        risk_band = np.select(
            [probabilities >= 0.75, probabilities >= 0.65, probabilities >= 0.40],
            ["critical", "high", "medium"],
            default="low",
        )
        return pd.DataFrame({
            "churn_probability": np.round(probabilities, 4),
            "risk_band": risk_band,
            "clv": clv,
        }, index=customers.index)

    def action_uplift(self, customer: dict[str, Any], action: str, churn_probability: float) -> float:
        # Proxy uplift, not causal treatment effect. Calibrated conservatively and bounded.
        c = customer
        tenure = float(c.get("tenure") or 0)
        if action == "contract_discount":
            uplift = 0.12 if c.get("Contract") == "Month-to-month" else 0.0
            uplift += 0.05 if churn_probability > 0.50 else 0.0
        elif action == "tech_support_bundle":
            uplift = 0.07 if c.get("TechSupport") == "No" and c.get("InternetService") != "No" else 0.0
            uplift += 0.03 if c.get("OnlineSecurity") == "No" else 0.0
        elif action == "autopay_incentive":
            uplift = 0.06 if "check" in str(c.get("PaymentMethod", "")).lower() else 0.0
        elif action == "security_bundle":
            uplift = 0.05 if c.get("OnlineSecurity") == "No" else 0.0
        elif action == "premium_upsell":
            uplift = 0.015 if churn_probability < 0.65 and tenure >= 12 else 0.0
        else:
            uplift = 0.0
        return round(float(np.clip(uplift, 0.0, 0.30)), 4)
