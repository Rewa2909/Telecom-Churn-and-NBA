import { CircleAlert, LoaderCircle } from "lucide-react";

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="page-header">
      <div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
}

export function LoadingState({ label = "Loading workspace data..." }) {
  return <div className="state-card"><LoaderCircle className="spin" size={19} />{label}</div>;
}

export function ErrorState({ message }) {
  return <div className="error-state"><CircleAlert size={18} /><span>{message}</span></div>;
}

export function EmptyState({ title, description }) {
  return <div className="empty-panel"><strong>{title}</strong><p>{description}</p></div>;
}

export function MetricCard({ label, value, detail, icon: Icon, tone = "blue" }) {
  return (
    <div className="metric-card">
      <span className={`metric-icon ${tone}`}><Icon size={18} /></span>
      <div><span className="metric-label">{label}</span><strong>{value}</strong><small>{detail}</small></div>
    </div>
  );
}
