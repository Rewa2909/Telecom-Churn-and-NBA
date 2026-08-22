from pathlib import Path
import matplotlib.pyplot as plt
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA_CSV = ROOT / "data" / "telco_customer_churn.csv"
DATA_XLSX = ROOT / "data" / "Telco_customer_churn.xlsx"
OUT = ROOT / "data" / "eda"
OUT.mkdir(parents=True, exist_ok=True)

if DATA_CSV.exists():
    df = pd.read_csv(DATA_CSV)
else:
    df = pd.read_excel(DATA_XLSX)

df.columns = df.columns.str.strip()

for column in ["Total Charges", "Monthly Charges", "Tenure Months", "Churn Value", "Churn Score", "CLTV"]:
    if column in df.columns:
        df[column] = pd.to_numeric(df[column], errors="coerce")

df["ChurnFlag"] = df["Churn Value"].astype(int)

summary = df.describe(include="all").transpose()
summary.to_csv(OUT / "summary.csv")

fig, ax = plt.subplots(figsize=(8, 5))
df["ChurnFlag"].value_counts().sort_index().plot(kind="bar", ax=ax)
ax.set_title("Churn Distribution")
ax.set_xlabel("Churn")
ax.set_ylabel("Customers")
ax.set_xticklabels(["No Churn", "Churn"], rotation=0)
fig.tight_layout()
fig.savefig(OUT / "churn_distribution.png", dpi=160)
plt.close(fig)

fig, ax = plt.subplots(figsize=(8, 5))
df.groupby("Contract")["ChurnFlag"].mean().sort_values(ascending=False).plot(kind="bar", ax=ax)
ax.set_title("Churn Rate by Contract")
ax.set_xlabel("Contract")
ax.set_ylabel("Churn Rate")
fig.tight_layout()
fig.savefig(OUT / "churn_by_contract.png", dpi=160)
plt.close(fig)

fig, ax = plt.subplots(figsize=(8, 5))
df.groupby("Internet Service")["ChurnFlag"].mean().sort_values(ascending=False).plot(kind="bar", ax=ax)
ax.set_title("Churn Rate by Internet Service")
ax.set_xlabel("Internet Service")
ax.set_ylabel("Churn Rate")
fig.tight_layout()
fig.savefig(OUT / "churn_by_internet_service.png", dpi=160)
plt.close(fig)

fig, ax = plt.subplots(figsize=(8, 5))
df.groupby("Payment Method")["ChurnFlag"].mean().sort_values(ascending=False).plot(kind="bar", ax=ax)
ax.set_title("Churn Rate by Payment Method")
ax.set_xlabel("Payment Method")
ax.set_ylabel("Churn Rate")
fig.tight_layout()
fig.savefig(OUT / "churn_by_payment_method.png", dpi=160)
plt.close(fig)

fig, ax = plt.subplots(figsize=(8, 5))
df.groupby("Senior Citizen")["ChurnFlag"].mean().plot(kind="bar", ax=ax)
ax.set_title("Churn Rate by Senior Citizen Status")
ax.set_xlabel("Senior Citizen")
ax.set_ylabel("Churn Rate")
fig.tight_layout()
fig.savefig(OUT / "churn_by_senior_citizen.png", dpi=160)
plt.close(fig)

fig, ax = plt.subplots(figsize=(8, 5))
df.groupby("Internet Service")["Monthly Charges"].mean().sort_values(ascending=False).plot(kind="bar", ax=ax)
ax.set_title("Average Monthly Charges by Internet Service")
ax.set_xlabel("Internet Service")
ax.set_ylabel("Average Monthly Charges")
fig.tight_layout()
fig.savefig(OUT / "monthly_charges_by_internet_service.png", dpi=160)
plt.close(fig)

fig, ax = plt.subplots(figsize=(8, 5))
df.groupby("Contract")["Tenure Months"].mean().sort_values(ascending=False).plot(kind="bar", ax=ax)
ax.set_title("Average Tenure by Contract")
ax.set_xlabel("Contract")
ax.set_ylabel("Average Tenure (Months)")
fig.tight_layout()
fig.savefig(OUT / "tenure_by_contract.png", dpi=160)
plt.close(fig)

fig, ax = plt.subplots(figsize=(8, 5))
df.groupby("State")["ChurnFlag"].mean().sort_values(ascending=False).head(15).plot(kind="bar", ax=ax)
ax.set_title("Top 15 States by Churn Rate")
ax.set_xlabel("State")
ax.set_ylabel("Churn Rate")
fig.tight_layout()
fig.savefig(OUT / "churn_by_state.png", dpi=160)
plt.close(fig)

fig, ax = plt.subplots(figsize=(8, 5))
df.groupby("City")["ChurnFlag"].mean().sort_values(ascending=False).head(15).plot(kind="bar", ax=ax)
ax.set_title("Top 15 Cities by Churn Rate")
ax.set_xlabel("City")
ax.set_ylabel("Churn Rate")
fig.tight_layout()
fig.savefig(OUT / "churn_by_city.png", dpi=160)
plt.close(fig)

fig, ax = plt.subplots(figsize=(8, 5))
df.groupby("Zip Code")["ChurnFlag"].mean().sort_values(ascending=False).head(15).plot(kind="bar", ax=ax)
ax.set_title("Top 15 ZIP Codes by Churn Rate")
ax.set_xlabel("ZIP Code")
ax.set_ylabel("Churn Rate")
fig.tight_layout()
fig.savefig(OUT / "churn_by_zip_code.png", dpi=160)
plt.close(fig)

print(f"EDA artifacts written to {OUT}")