from __future__ import annotations

from typing import Iterable
import pandas as pd

NUMERIC_COLUMNS = ["SeniorCitizen", "tenure", "MonthlyCharges", "TotalCharges"]

def clean_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out.columns = [str(c).strip() for c in out.columns]

    if "customerID" in out:
        out["customerID"] = out["customerID"].astype(str).str.strip()

    if "TotalCharges" in out:
        out["TotalCharges"] = pd.to_numeric(
            out["TotalCharges"].astype(str).str.strip().replace({"": None, "nan": None}),
            errors="coerce",
        )
        if "MonthlyCharges" in out and "tenure" in out:
            fallback = (
                pd.to_numeric(out["MonthlyCharges"], errors="coerce")
                * pd.to_numeric(out["tenure"], errors="coerce")
            )
            out["TotalCharges"] = out["TotalCharges"].fillna(fallback)

    for col in NUMERIC_COLUMNS:
        if col in out:
            out[col] = pd.to_numeric(out[col], errors="coerce")

    for col in out.select_dtypes(include=["object"]).columns:
        out[col] = out[col].astype(str).str.strip()

    return out

def split_features_target(
    df: pd.DataFrame,
    target: str = "Churn",
    drop_columns: Iterable[str] = ("customerID",),
):
    out = clean_dataframe(df)
    y = None
    if target in out:
        y = out[target].map({"Yes": 1, "No": 0}).astype("Int64")
        out = out.drop(columns=[target])
    out = out.drop(columns=list(drop_columns), errors="ignore")
    return out, y
