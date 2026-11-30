import { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { errorMessage, getDecisionHistory } from "../api";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "../components/PageState";

export default function DecisionHistoryPage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getDecisionHistory().then((result) => setItems(result.items)).catch((reason) => setError(errorMessage(reason)));
  }, []);

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Decision audit trail" title="Decision History" description="Review accepted and declined recommendations recorded through the existing feedback API." />
      <section className="panel history-page-panel">
        {error ? <ErrorState message={error}/> : !items ? <LoadingState label="Loading persisted decision events..." /> : items.length ? (
          <div className="table-scroll"><table className="data-table">
            <thead><tr><th>Decision</th><th>Customer</th><th>Action taken</th><th>Expected net value</th><th>Agent</th><th>Recorded at</th></tr></thead>
            <tbody>{items.map((item) => (
              <tr key={item.feedback_id}>
                <td><span className={`decision-label ${item.decision}`}>{item.decision === "accepted" ? <CheckCircle2 size={15}/> : <XCircle size={15}/>} {item.decision}</span></td>
                <td>{item.customer_id}</td><td>{item.action_label}</td>
                <td>{item.expected_net_value == null ? "—" : `$${Number(item.expected_net_value).toFixed(2)}`}</td>
                <td>{item.agent_id}</td><td>{new Date(item.timestamp).toLocaleString()}</td>
              </tr>
            ))}</tbody>
          </table></div>
        ) : <EmptyState title="No decisions recorded" description="Accept or decline a recommended action on a Customer 360 page to add a decision to this audit trail." />}
      </section>
      <p className="analytics-footnote">Expected net value is re-evaluated with the current model and action rules; the feedback record itself remains unchanged.</p>
    </div>
  );
}
