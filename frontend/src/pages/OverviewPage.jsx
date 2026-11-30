import { useEffect, useState } from "react";
import { Activity, CircleDollarSign, Users, UserRoundX } from "lucide-react";
import { getOverview, errorMessage } from "../api";
import { ErrorState, LoadingState, MetricCard, PageHeader } from "../components/PageState";

const percent = (value) => `${(value * 100).toFixed(1)}%`;
const activityLabels = { accepted: "Accepted recommendation", rejected: "Declined recommendation" };

export default function OverviewPage() {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getOverview().then(setOverview).catch((reason) => setError(errorMessage(reason)));
  }, []);

  if (error) return <ErrorState message={error} />;
  if (!overview) return <LoadingState />;

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Business overview" title="Retention performance" description="A high-level view of customer health and churn exposure across the imported dataset." />
      <section className="metric-grid">
        <MetricCard label="Total customers" value={overview.total_customers.toLocaleString()} detail="Customers in the source dataset" icon={Users} tone="blue" />
        <MetricCard label="Observed churn rate" value={percent(overview.churn_rate)} detail={`${overview.churned_customers.toLocaleString()} historical churn events`} icon={UserRoundX} tone="red" />
        <MetricCard label="High-risk customers" value={overview.high_risk_customers.toLocaleString()} detail="Predicted churn probability ≥ 65%" icon={Activity} tone="amber" />
        <MetricCard label="Revenue at risk" value={`$${overview.revenue_at_risk.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} detail="Probability-weighted monthly charges" icon={CircleDollarSign} tone="green" />
      </section>

      <section className="panel overview-activity">
        <div className="section-heading"><div><span className="eyebrow">Live workspace activity</span><h3>Recent decisions</h3></div><span className="data-source-note">Persisted feedback</span></div>
        {overview.recent_activity.length ? (
          <div className="activity-list">
            {overview.recent_activity.map((event) => (
              <div className="activity-row" key={event.feedback_id}>
                <span className={`activity-mark ${event.decision}`}><Activity size={15} /></span>
                <div className="activity-description"><strong>{activityLabels[event.decision] || event.decision}</strong><span>{event.action_label} · Customer {event.customer_id}</span></div>
                <time>{new Date(event.timestamp).toLocaleString()}</time>
              </div>
            ))}
          </div>
        ) : <div className="overview-empty">No recommendation decisions have been recorded yet.</div>}
      </section>
    </div>
  );
}
