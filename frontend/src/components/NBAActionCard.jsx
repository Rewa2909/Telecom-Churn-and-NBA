import { motion } from "framer-motion";
import { Check, ChevronRight, ShieldAlert, Sparkles, X } from "lucide-react";

const typeMeta = {
  retention: { icon: ShieldAlert, label: "Retention" },
  upsell: { icon: Sparkles, label: "Upsell" },
  service: { icon: ChevronRight, label: "Service" }
};

export default function NBAActionCard({ action, rank, onDecision, busy }) {
  const meta = typeMeta[action.action_type] || typeMeta.service;
  const Icon = meta.icon;

  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`action-card ${rank === 0 ? "primary" : ""}`}>
      <div className="action-card-main">
        <div className="action-card-title">
          <div className="action-icon"><Icon size={17}/></div>
          <div>
            <div className="action-meta">
              <span>#{rank + 1} {meta.label}</span>
              {action.tags.slice(0, 2).map((tag) => <span key={tag} className="tag">{tag}</span>)}
            </div>
            <h3>{action.label}</h3>
          </div>
        </div>
        <div className="action-env">
          <strong>{action.env == null ? "Suppressed" : `$${action.env.toFixed(2)}`}</strong>
          <span>Expected net value</span>
        </div>
      </div>

      <p className="action-reason">{action.reason}</p>

      <div className="action-metrics">
        <div><span>Revenue Δ</span><strong>${action.expected_revenue_delta.toFixed(2)}</strong></div>
        <div><span>Churn Δ</span><strong>{(action.delta_churn_probability * 100).toFixed(1)} pts</strong></div>
        <div><span>Confidence</span><strong>{(action.confidence * 100).toFixed(0)}%</strong></div>
      </div>

      {action.eligible && (
        <div className="action-buttons">
          <button disabled={busy} onClick={() => onDecision(action, "accepted")}><Check size={14}/> Accept</button>
          <button disabled={busy} onClick={() => onDecision(action, "rejected")}><X size={14}/> Decline</button>
        </div>
      )}
    </motion.div>
  );
}
