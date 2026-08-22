from pathlib import Path
import json
import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.metrics import average_precision_score, classification_report, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[1]
DATA_CSV = ROOT / "data" / "telco_customer_churn.csv"
DATA_XLSX = ROOT / "data" / "Telco_customer_churn.xlsx"
ARTIFACTS = ROOT / "data" / "artifacts"
ARTIFACTS.mkdir(parents=True, exist_ok=True)

def load_dataset():
    if DATA_CSV.exists():
        print(f"Loading CSV: {DATA_CSV}")
        return pd.read_csv(DATA_CSV)
    if DATA_XLSX.exists():
        print(f"Loading Excel: {DATA_XLSX}")
        return pd.read_excel(DATA_XLSX)
    raise FileNotFoundError(
        f"No dataset found. Expected {DATA_CSV.name} or {DATA_XLSX.name}."
    )

df = load_dataset()
df.columns = df.columns.str.strip()

print(f"Dataset shape: {df.shape}")
print(f"Number of columns: {len(df.columns)}")

TARGET = "Churn Value"

if TARGET not in df.columns:
    raise ValueError(
        f"Missing target column '{TARGET}'. Available columns: {list(df.columns)}"
    )

for column in ["Tenure Months", "Monthly Charges", "Total Charges", "Churn Value", "Churn Score", "CLTV"]:
    if column in df.columns:
        df[column] = pd.to_numeric(df[column], errors="coerce")

df = df.dropna(subset=[TARGET])
df[TARGET] = df[TARGET].astype(int)

if all(column in df.columns for column in ["Total Charges", "Monthly Charges", "Tenure Months"]):
    fallback_total = df["Monthly Charges"] * df["Tenure Months"]
    df["Total Charges"] = df["Total Charges"].fillna(fallback_total)

DROP_COLUMNS = [
    "CustomerID",
    "Churn Value",
    "Churn Label",
    "Churn Score",
    "Churn Reason"
]

X = df.drop(columns=[column for column in DROP_COLUMNS if column in df.columns])
y = df[TARGET]

categorical = X.select_dtypes(include=["object", "category"]).columns.tolist()
numeric = [column for column in X.columns if column not in categorical]

print(f"Features used: {len(X.columns)}")
print(f"Numeric features: {len(numeric)}")
print(f"Categorical features: {len(categorical)}")

positive = max(int(y.sum()), 1)
negative = max(int((y == 0).sum()), 1)
scale_pos_weight = negative / positive

numeric_pipeline = Pipeline([
    ("imputer", SimpleImputer(strategy="median"))
])

categorical_pipeline = Pipeline([
    ("imputer", SimpleImputer(strategy="most_frequent")),
    ("onehot", OneHotEncoder(handle_unknown="ignore"))
])

preprocessor = ColumnTransformer([
    ("num", numeric_pipeline, numeric),
    ("cat", categorical_pipeline, categorical)
])

model = XGBClassifier(
    n_estimators=350,
    max_depth=4,
    learning_rate=0.045,
    subsample=0.85,
    colsample_bytree=0.85,
    min_child_weight=3,
    reg_lambda=2.0,
    objective="binary:logistic",
    eval_metric="logloss",
    scale_pos_weight=scale_pos_weight,
    random_state=42,
    n_jobs=4
)

pipeline = Pipeline([
    ("preprocessor", preprocessor),
    ("model", model)
])

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    stratify=y,
    random_state=42
)

print(f"Training samples: {len(X_train)}")
print(f"Testing samples: {len(X_test)}")
print("Training model...")

pipeline.fit(X_train, y_train)

proba = pipeline.predict_proba(X_test)[:, 1]
predictions = (proba >= 0.5).astype(int)

roc_auc = roc_auc_score(y_test, proba)
average_precision = average_precision_score(y_test, proba)
report = classification_report(y_test, predictions, output_dict=True)

metrics = {
    "roc_auc": float(roc_auc),
    "average_precision": float(average_precision),
    "classification_report": report,
    "features": list(X.columns),
    "numeric_features": numeric,
    "categorical_features": categorical,
    "training_samples": len(X_train),
    "testing_samples": len(X_test)
}

model_path = ARTIFACTS / "churn_pipeline.joblib"
metrics_path = ARTIFACTS / "metrics.json"

joblib.dump(pipeline, model_path)
metrics_path.write_text(json.dumps(metrics, indent=2))

clean = load_dataset()
clean.columns = clean.columns.str.strip()

for column in ["Tenure Months", "Monthly Charges", "Total Charges", "Churn Value", "Churn Score", "CLTV"]:
    if column in clean.columns:
        clean[column] = pd.to_numeric(clean[column], errors="coerce")

if all(column in clean.columns for column in ["Total Charges", "Monthly Charges", "Tenure Months"]):
    fallback_total = clean["Monthly Charges"] * clean["Tenure Months"]
    clean["Total Charges"] = clean["Total Charges"].fillna(fallback_total)

customers_path = ARTIFACTS / "customers.parquet"
clean.to_parquet(customers_path, index=False)

print("\nMODEL PERFORMANCE")
print(f"ROC-AUC: {roc_auc:.4f}")
print(f"Average Precision: {average_precision:.4f}")
print("\nCLASSIFICATION REPORT")
print(classification_report(y_test, predictions))
print(f"Model saved: {model_path}")
print(f"Metrics saved: {metrics_path}")
print(f"Customer data saved: {customers_path}")
print("\nTRAINING COMPLETE")