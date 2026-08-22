import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { Bot, CircleAlert, HeartPulse, Info, Lightbulb } from "lucide-react";
import SearchBar from "./components/SearchBar";
import CustomerProfileCard from "./components/CustomerProfileCard";
import RiskGauge from "./components/RiskGauge";
import NBAActionCard from "./components/NBAActionCard";
import ActionHistory from "./components/ActionHistory";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function App() {
  const [customerId, setCustomerId] = useState("7590-VHVEG");
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const [error, setError] = useState("");

  async function evaluate(id = customerId) {
    if (!id.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await axios.post(`${API}/api/nba/evaluate`, { customer_id: id.trim() });
      setData(res.data);
    } catch (e) {
      setError(e?.response?.data?.detail || "Could not evaluate customer.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { evaluate(); }, []);

  async function decision(action, decision) {
    setFeedbackBusy(true);
    try {
      await axios.post(`${API}/api/nba/feedback`, {
        customer_id: data.customer.customer_id,
        action_id: action.action_id,
        decision,
        agent_id: "demo-agent"
      });
      setHistory((h) => [{ id: crypto.randomUUID(), label: action.label, decision, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }, ...h]);
    } finally {
      setFeedbackBusy(false);
    }
  }

  const healthyCustomer = data?.model?.risk_band === "low";
  const eligible = useMemo(() => (
    healthyCustomer ? [] : (data?.actions || []).filter((x) => x.eligible)
  ), [data, healthyCustomer]);

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3"><div className="rounded-xl bg-slate-900 p-2 text-white"><Bot size={19}/></div><div><div className="text-sm font-bold">Nexion</div><div className="text-xs text-slate-400">Inbound Agent</div></div></div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-6 py-6">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div><h1 className="text-3xl font-bold tracking-tight">Customer service workspace</h1><p className="mt-1 text-sm text-slate-500">Decision and arbitration engine.</p></div>
          <div className="w-full max-w-xl"><SearchBar value={customerId} onChange={setCustomerId} onSubmit={(e) => { e.preventDefault(); evaluate(); }} loading={loading}/></div>
        </div>

        {error && <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><CircleAlert size={17}/>{error}</div>}

        {data && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
            <div className="grid gap-5 lg:grid-cols-3">
              <CustomerProfileCard customer={data.customer} model={data.model}/>

              <div className="panel overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div><div className="eyebrow">Customer health</div><h2 className="mt-1 text-lg font-bold">Churn risk</h2></div>
                  <HeartPulse size={20} className={data.model.risk_band === "critical" || data.model.risk_band === "high" ? "text-red-500" : "text-emerald-500"}/>
                </div>
                <div className="flex items-center justify-between gap-4 px-5 py-4">
                  <div><div className="text-3xl font-bold">{(data.model.churn_probability * 100).toFixed(1)}%</div><div className="mt-1 text-sm capitalize text-slate-500">{data.model.risk_band} risk</div></div>
                  <RiskGauge probability={data.model.churn_probability} band={data.model.risk_band}/>
                </div>
                <div className="grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100"><div className="p-3 text-center"><div className="text-[11px] text-slate-400">CLV</div><div className="mt-1 font-bold">${data.model.clv.toFixed(0)}</div></div><div className="p-3 text-center"><div className="text-[11px] text-slate-400">Eligible actions</div><div className="mt-1 font-bold">{eligible.length}</div></div></div>
              </div>

              <div className="panel p-5">
                <div className="flex items-center gap-2"><Lightbulb size={19} className="text-amber-500"/><div><div className="eyebrow">Customer summary</div><h2 className="mt-1 text-lg font-bold">Risk context</h2></div></div>
                <p className="mt-4 text-sm leading-6 text-slate-600">
                  {healthyCustomer
                    ? "This is a healthy customer. Their current churn risk is low, so no retention action is needed right now."
                    : data.model.churn_probability >= 0.65
                    ? `This customer is at high risk of churn with a ${Math.round(data.model.churn_probability * 100)}% predicted probability. Their ${data.customer.Contract || "current"} contract and ${data.customer.tenure ?? 0}-month tenure indicate a retention conversation should come first.`
                    : `This customer is not currently at high risk of churn, with a ${Math.round(data.model.churn_probability * 100)}% predicted probability. Their profile can be considered for a relevant service or growth offer.`}
                </p>
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-400">Why these actions are suggested</div>
                  <div className="mt-2 space-y-2">
                    {healthyCustomer ? <p className="text-sm text-slate-500">No actions are suggested because this customer is healthy.</p> : eligible.length === 0 ? <p className="text-sm text-slate-500">No actions are currently eligible for this customer.</p> : eligible.map((action) => (
                      <div key={action.action_id} className="flex items-start gap-2 text-sm leading-5 text-slate-600"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"/><span><strong className="text-slate-800">{action.label}:</strong> {action.reason}</span></div>
                    ))}
                  </div>
                </div>
                <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500"><Info size={15} className="mt-0.5 shrink-0"/>Recommendations are filtered through eligibility and suppression rules before ranking.</div>
              </div>
            </div>

            <section className="panel p-5">
              <div className="mb-4"><div className="eyebrow">Next-best-action</div><h2 className="mt-1 text-xl font-bold">Recommended conversations</h2><p className="mt-1 text-sm text-slate-500">Eligible actions ranked by expected net value for this customer.</p></div>
              <div className="space-y-3">
                {healthyCustomer ? <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-5 text-sm font-semibold text-emerald-800">This is a healthy customer. No next-best action is needed.</div> : eligible.length === 0 ? <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No eligible actions are available.</div> : eligible.map((action, index) => <NBAActionCard key={action.action_id} action={action} rank={index} onDecision={decision} busy={feedbackBusy}/>)}
              </div>
            </section>

            <ActionHistory items={history}/>
          </motion.div>
        )}
      </main>
    </div>
  );
}
