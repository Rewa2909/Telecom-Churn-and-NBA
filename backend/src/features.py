from __future__ import annotations

import numpy as np
import pandas as pd

def add_features(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()

    out["tenure_cohort"] = pd.cut(
        out["tenure"].fillna(0),
        bins=[-1, 3, 6, 12, 24, 48, np.inf],
        labels=["0-3m", "4-6m", "7-12m", "13-24m", "25-48m", "49m+"],
    ).astype(str)

    out["monthly_to_total_ratio"] = (
        out["MonthlyCharges"] / out["TotalCharges"].replace(0, np.nan)
    ).replace([np.inf, -np.inf], np.nan).fillna(0)

    out["is_month_to_month"] = (out.get("Contract", "") == "Month-to-month").astype(int)
    out["manual_payment"] = (
        out.get("PaymentMethod", "").astype(str).str.contains("Electronic check|Mailed check", regex=True)
    ).astype(int)
    out["no_security_addon"] = (
        out.get("OnlineSecurity", "").astype(str).eq("No")
        & out.get("OnlineBackup", "").astype(str).eq("No")
    ).astype(int)
    out["service_gap"] = (
        out.get("TechSupport", "").astype(str).eq("No")
        & out.get("InternetService", "").astype(str).ne("No")
    ).astype(int)
    out["has_multiple_services"] = (
        out.get("StreamingTV", "").astype(str).eq("Yes")
        | out.get("StreamingMovies", "").astype(str).eq("Yes")
    ).astype(int)

    return out

def customer_value(df: pd.DataFrame) -> float:
    monthly = float(pd.to_numeric(df.get("MonthlyCharges", 0), errors="coerce").fillna(0).iloc[0])
    tenure = float(pd.to_numeric(df.get("tenure", 0), errors="coerce").fillna(0).iloc[0])
    # Transparent baseline CLV: current monthly revenue * expected remaining relationship.
    expected_remaining_months = max(6.0, 30.0 - min(24.0, tenure * 0.25))
    return round(monthly * expected_remaining_months * 0.72, 2)
