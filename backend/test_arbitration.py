import pytest
from src.arbitration import arbitrate

class DummyModel:
    def action_uplift(self, customer, action, p):
        return 0.1

def test_high_risk_suppresses_upsell():
    customer = {
        "Contract": "Month-to-month",
        "TechSupport": "No",
        "InternetService": "Fiber optic",
        "PaymentMethod": "Electronic check",
        "OnlineSecurity": "No",
        "tenure": 24,
    }
    result = arbitrate(customer, {"churn_probability": 0.80, "clv": 1000}, DummyModel())
    upsells = [x for x in result if x["action_type"] == "upsell"]
    assert upsells
    assert all(not x["eligible"] for x in upsells)

def test_contract_rule():
    customer = {
        "Contract": "Two year",
        "TechSupport": "No",
        "InternetService": "DSL",
        "PaymentMethod": "Electronic check",
        "OnlineSecurity": "Yes",
        "tenure": 24,
    }
    result = arbitrate(customer, {"churn_probability": 0.40, "clv": 1000}, DummyModel())
    contract = next(x for x in result if x["action_id"] == "contract_discount")
    assert contract["eligible"] is False
