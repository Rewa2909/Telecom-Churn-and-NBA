from __future__ import annotations

from dataclasses import dataclass
from typing import Any

@dataclass(frozen=True)
class ActionCandidate:
    action_id: str
    action_type: str
    label: str
    revenue_delta: float
    cost: float
    tags: list[str]
    reason: str
    priority: int = 0

BASE_ACTIONS = [
    ActionCandidate(
        "contract_discount", "retention", "Offer contract migration incentive",
        0.0, 12.0, ["Retention", "Contract"], "Customer is month-to-month; a targeted contract incentive can reduce churn."
    ),
    ActionCandidate(
        "tech_support_bundle", "service", "Offer Tech Support bundle",
        8.0, 3.0, ["Service", "Protection"], "Customer has internet service but no Tech Support add-on."
    ),
    ActionCandidate(
        "autopay_incentive", "retention", "Offer AutoPay incentive",
        4.0, 1.5, ["Retention", "Payments"], "Customer uses a manual/check-based payment method."
    ),
    ActionCandidate(
        "security_bundle", "upsell", "Offer security bundle",
        9.0, 2.0, ["Upsell", "Protection"], "Customer lacks Online Security and may benefit from a protection bundle."
    ),
    ActionCandidate(
        "premium_upsell", "upsell", "Offer premium service upgrade",
        15.0, 4.0, ["Upsell", "Growth"], "Low-to-moderate churn risk and sufficient tenure make an upgrade eligible."
    ),
]

def arbitrate(customer: dict[str, Any], model_result: dict[str, Any], model_service) -> list[dict[str, Any]]:
    p_churn = model_result["churn_probability"]
    clv = model_result["clv"]
    results: list[dict[str, Any]] = []

    for candidate in BASE_ACTIONS:
        suppressed = False
        reason = candidate.reason
        tags = list(candidate.tags)

        # Hard rules.
        if candidate.action_type == "upsell" and p_churn > 0.65:
            suppressed = True
            reason = "Suppressed: churn risk is above 0.65, so growth offers are not eligible."
            tags.append("Suppressed")
        elif candidate.action_id == "contract_discount" and customer.get("Contract") != "Month-to-month":
            suppressed = True
            reason = "Suppressed: contract incentive is only eligible for month-to-month customers."
        elif candidate.action_id == "tech_support_bundle" and not (
            customer.get("TechSupport") == "No" and customer.get("InternetService") != "No"
        ):
            suppressed = True
            reason = "Suppressed: Tech Support is already present or internet service is not active."
        elif candidate.action_id == "autopay_incentive" and "check" not in str(customer.get("PaymentMethod", "")).lower():
            suppressed = True
            reason = "Suppressed: customer does not use a manual/check payment method."
        elif candidate.action_id == "security_bundle" and customer.get("OnlineSecurity") != "No":
            suppressed = True
            reason = "Suppressed: Online Security is already active."
        elif candidate.action_id == "premium_upsell" and not (p_churn <= 0.65 and float(customer.get("tenure") or 0) >= 12):
            suppressed = True
            reason = "Suppressed: customer does not meet risk and tenure thresholds."

        uplift = model_service.action_uplift(customer, candidate.action_id, p_churn)
        env = candidate.revenue_delta - candidate.cost + (uplift * clv)
        confidence = min(0.99, max(0.51, 0.55 + abs(env) / max(clv, 1.0) * 0.5))

        if suppressed:
            env = float("-inf")
            confidence = 0.99
        results.append({
            "action_id": candidate.action_id,
            "action_type": candidate.action_type,
            "label": candidate.label,
            "eligible": not suppressed,
            "expected_revenue_delta": candidate.revenue_delta,
            "estimated_cost": candidate.cost,
            "delta_churn_probability": round(uplift, 4),
            "clv": clv,
            "env": None if suppressed else round(env, 2),
            "confidence": round(confidence, 3),
            "tags": tags,
            "reason": reason,
        })

    return sorted(
        results,
        key=lambda x: (x["eligible"], x["env"] if x["env"] is not None else -10**9),
        reverse=True,
    )
