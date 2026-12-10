import axios from "axios";

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:8000" : "");

export async function getOverview() {
  return (await axios.get(`${API}/api/overview`)).data;
}

export async function getCustomers(params = {}) {
  return (await axios.get(`${API}/api/customers`, { params })).data;
}

export async function evaluateCustomer(customerId) {
  return (await axios.post(`${API}/api/nba/evaluate`, { customer_id: customerId })).data;
}

export async function recordDecision(customerId, action, decision) {
  return (await axios.post(`${API}/api/nba/feedback`, {
    customer_id: customerId,
    action_id: action.action_id,
    decision,
    agent_id: "nexion-workspace",
  })).data;
}

export async function getAnalytics(params = {}) {
  return (await axios.get(`${API}/api/analytics`, { params })).data;
}

export async function getDecisionHistory() {
  return (await axios.get(`${API}/api/decision-history`)).data;
}

export async function getModelMetrics() {
  return (await axios.get(`${API}/api/model-metrics`)).data;
}

export async function getRules() {
  return (await axios.get(`${API}/api/rules`)).data;
}

export async function getHealth() {
  return (await axios.get(`${API}/health`)).data;
}

export function errorMessage(error) {
  return error?.response?.data?.detail || error?.message || "The request could not be completed.";
}
