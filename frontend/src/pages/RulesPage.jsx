import { useEffect, useState } from "react";
import { ArrowDownWideNarrow, CircleAlert, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { errorMessage, getRules } from "../api";
import { ErrorState, LoadingState, PageHeader } from "../components/PageState";

export default function RulesPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [requestText, setRequestText] = useState("");
  const [requests, setRequests] = useState([]);
  const [requestError, setRequestError] = useState("");

  useEffect(() => {
    getRules().then(setData).catch((reason) => setError(errorMessage(reason)));
    try {
      const saved = localStorage.getItem("nexion.policy-change-requests.v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setRequests(parsed);
        else setRequestError("Saved policy change requests are not in the expected format.");
      }
    } catch (reason) {
      setRequestError(`Could not load policy change requests: ${reason.message}`);
    }
  }, []);

  function submitRequest(event) {
    event.preventDefault();
    if (!requestText.trim()) return;
    const next = [{ id: crypto.randomUUID(), text: requestText.trim(), createdAt: new Date().toISOString() }, ...requests];
    try {
      localStorage.setItem("nexion.policy-change-requests.v1", JSON.stringify(next));
      setRequests(next);
      setRequestText("");
      setRequestError("");
    } catch (reason) {
      setRequestError(`Could not save the policy change request: ${reason.message}`);
    }
  }

  const visibleRules = (data?.rules || []).filter((rule) => `${rule.name} ${rule.condition} ${rule.effect}`.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Decision governance" title="Rules & Policies" description="Inspect active retention eligibility, suppression constraints and action prioritization." />
      {error ? <ErrorState message={error}/> : !data ? <LoadingState label="Loading active backend rules..." /> : <>
        <div className="policy-notice"><ShieldCheck size={17}/><div><strong>Active policy source</strong><span>Rules are enforced by the FastAPI arbitration service. This workspace leaves production decision logic unchanged; proposed edits below are local change requests only.</span></div></div>
        <section className="panel rules-panel">
          <div className="section-heading"><div><span className="eyebrow">Active in production</span><h3>Eligibility and decision rules</h3></div><label className="rule-search"><SlidersHorizontal size={15}/><input aria-label="Filter rules" placeholder="Filter rules..." value={filter} onChange={(event) => setFilter(event.target.value)}/></label></div>
          <div className="rules-list">{visibleRules.map((rule, index) => (
            <article className="rule-row" key={rule.name}>
              <span className="rule-number">{String(index + 1).padStart(2, "0")}</span>
              <div className="rule-content"><strong>{rule.name}</strong><p>{rule.condition}</p><small>{rule.effect}</small></div>
              <span className="policy-state"><i/>Enforced</span>
            </article>
          ))}</div>
          <div className="section-heading action-catalog-heading"><div><span className="eyebrow">Arbitration action catalog</span><h3>Configured actions</h3></div><ArrowDownWideNarrow size={17}/></div>
          <div className="action-catalog">{data.actions.map((action) => <div className="catalog-row" key={action.action_id}><div><strong>{action.label}</strong><span>{action.action_type} · {action.action_id}</span></div><span>Cost ${Number(action.estimated_cost).toFixed(2)}</span><span>Revenue Δ ${Number(action.expected_revenue_delta).toFixed(2)}</span></div>)}</div>
          <p className="rule-source">Current source: {data.source}</p>
        </section>

        <section className="panel change-request-panel">
          <div className="section-heading"><div><span className="eyebrow">Policy governance</span><h3>Propose a policy change</h3></div><CircleAlert size={17}/></div>
          <p className="request-helper">Requests are saved in this browser for review. They do not update active eligibility or ranking behavior.</p>
          <form className="request-form" onSubmit={submitRequest}><textarea aria-label="Policy change proposal" value={requestText} onChange={(event) => setRequestText(event.target.value)} placeholder="Describe the policy, constraint or prioritization change you want reviewed..." rows={3}/><button type="submit" className="primary-button" disabled={!requestText.trim()}>Save proposal</button></form>
          {requestError && <ErrorState message={requestError}/>}
          {requests.length > 0 && <div className="change-request-list">{requests.map((request) => <div key={request.id}><strong>Proposed change</strong><p>{request.text}</p><small>{new Date(request.createdAt).toLocaleString()} · Local draft</small></div>)}</div>}
        </section>
      </>}
    </div>
  );
}
