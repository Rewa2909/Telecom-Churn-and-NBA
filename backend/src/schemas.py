from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field, ConfigDict

class CustomerProfile(BaseModel):
    model_config = ConfigDict(extra="allow")
    customer_id: str
    churn_probability: float
    risk_band: str
    clv: float

class NBAEvaluateRequest(BaseModel):
    customer_id: str | None = None
    attributes: dict[str, Any] | None = None

class ActionResponse(BaseModel):
    action_id: str
    action_type: str
    label: str
    eligible: bool
    expected_revenue_delta: float
    estimated_cost: float
    delta_churn_probability: float
    clv: float
    env: float | None
    confidence: float
    tags: list[str]
    reason: str

class NBAEvaluateResponse(BaseModel):
    customer: dict[str, Any]
    model: CustomerProfile
    actions: list[ActionResponse]

class FeedbackRequest(BaseModel):
    customer_id: str
    action_id: str
    decision: Literal["accepted", "rejected"]
    agent_id: str = Field(default="anonymous", max_length=100)
    notes: str | None = Field(default=None, max_length=1000)

class FeedbackResponse(BaseModel):
    status: str
    feedback_id: str
