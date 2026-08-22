# Modeling notebooks

Run the scripts in this directory as modules from `backend/`:

```bash
python -m notebooks.train
python -m notebooks.eda
```

`train.py` prefers `backend/data/telco_customer_churn.csv` and falls back to
`backend/data/Telco_customer_churn.xlsx`. It writes model artifacts to
`backend/data/artifacts/`.

The IBM Telco Customer Churn dataset contains historical churn outcomes but no randomized
NBA treatment assignments. Therefore this implementation uses transparent action-specific
uplift proxies for online arbitration rather than claiming causal uplift. Replace those proxies
with experimentally learned treatment effects once intervention/outcome history is available.
