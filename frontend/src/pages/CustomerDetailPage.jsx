import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BadgeDollarSign, CalendarClock, CircleAlert, CreditCard, ShieldCheck, UserRound } from "lucide-react";
import { errorMessage, evaluateCustomer, recordDecision } from "../api";
import ActionHistory from "../components/ActionHistory";
import CustomerProfileCard from "../components/CustomerProfileCard";
import NBAActionCard from "../components/NBAActionCard";
import RiskGauge from "../components/RiskGauge";
import { ErrorState, LoadingState, PageHeader } from "../components/PageState";

function inspectSignals(customer) {
  const signals = [];
  if (customer.Contract === "Month-to-month") signals.push({ title: "Flexible contract", detail: "Month-to-month tenure is associated with elevated churn in this customer profile.", icon: CalendarClock });
  if (Number(customer.tenure) <= 6) signals.push({ title: "Early relationship", detail: `${customer.tenure} months of tenure; the account is still in its early lifecycle.`, icon: UserRound });
  if (String(customer.PaymentMethod || "").toLowerCase().includes("check")) signals.push({ title: "Manual payment method", detail: "A check-based payment method may be relevant to retention outreach.", icon: CreditCard });
  if (customer.OnlineSecurity === "No" || customer.TechSupport === "No") signals.push({ title: "Service coverage gap", detail: "One or more support or protection services are not currently active.", icon: ShieldCheck });
  if (!signals.length) signals.push({ title: "Stable service profile", detail: "No common retention flags were identified in the displayed profile attributes.", icon: BadgeDollarSign });
  return signals;
}

export default function CustomerDetailPage() {
  const { customerId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    evaluateCustomer(decodeURIComponent(customerId))
      .then((result) => { if (active) setData(result); })
      .catch((reason) => { if (active) setError(errorMessage(reason)); });
    return () => { active = false; };
  }, [customerId]);

  async function submitDecision(action, decision) {
    setFeedbackBusy(true);
    setFeedbackError("");
    try {
      await recordDecision(data.customer.customer_id, action, decision);
      setHistory((items) => [{
        id: crypto.randomUUID(),
        label: action.label,
        decision,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }, ...items]);
    } catch (reason) {
      setFeedbackError(errorMessage(reason));
    } finally {
      setFeedbackBusy(false);
    }
  }

  const eligible = useMemo(() => (data?.actions || []).filter((action) => action.eligible), [data]);
  if (error) return <div className="page-stack"><Link className="back-link" to="/customers"><ArrowLeft size={15}/> Customer directory</Link><ErrorState message={error} /></div>;
  if (!data) return <LoadingState label="Evaluating customer with the active model..." />;

  return (
    <div className="page-stack">
      <Link className="back-link" to="/customers"><ArrowLeft size={15}/> Customer directory</Link>
      <PageHeader eyebrow="Individual customer profile" title={data.customer.customer_id} description="Model prediction, source attributes, profile signals and eligible retention actions." />
      <section className="customer-kpis">
        <div className="panel customer-risk-card"><div className="section-heading"><div><span className="eyebrow">Model prediction</span><h3>Churn probability</h3></div><span className={`risk-badge ${data.model.risk_band}`}>{data.model.risk_band}</span></div><div className="customer-gauge"><RiskGauge probability={data.model.churn_probability} band={data.model.risk_band}/></div></div>
        <CustomerProfileCard customer={data.customer} model={data.model}/>
        <section className="panel signals-panel"><div className="section-heading"><div><span className="eyebrow">Profile insights</span><h3>Relevant customer signals</h3></div></div><p className="signal-note">Profile indicators from source attributes; not causal explanations of the model prediction.</p>{inspectSignals(data.customer).map(({ title, detail, icon: Icon }) => <div className="signal-row" key={title}><span><Icon size={15}/></span><div><strong>{title}</strong><p>{detail}</p></div></div>)}</section>
      </section>
      <section className="panel recommendations-panel">
        <div className="section-heading"><div><span className="eyebrow">Existing arbitration engine</span><h3>Recommended retention actions</h3><p>Actions preserve the current eligibility rules and ENV ranking.</p></div><span className="count-chip">{eligible.length} eligible</span></div>
        {feedbackError && <div className="inline-error"><CircleAlert size={15}/>{feedbackError}</div>}
        <div className="recommendations-list">{eligible.length ? eligible.map((action, index) => <NBAActionCard key={action.action_id} action={action} rank={index} onDecision={submitDecision} busy={feedbackBusy} />) : <div className="empty-panel"><strong>No eligible action</strong><p>The active decision rules did not return an eligible retention action for this customer.</p></div>}</div>
      </section>
      <ActionHistory items={history}/>
    </div>
  );
}
