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
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`rounded-2xl border p-5 ${rank === 0 ? "border-slate-300 bg-white shadow-soft" : "border-slate-200 bg-slate-50/70"}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-slate-900 p-2.5 text-white"><Icon size={18}/></div>
          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">#{rank + 1} {meta.label}</span>
              {action.tags.slice(0, 2).map((tag) => <span key={tag} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{tag}</span>)}
            </div>
            <h3 className="text-base font-bold text-slate-900">{action.label}</h3>
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-bold">{action.env == null ? "Suppressed" : `$${action.env.toFixed(2)}`}</div>
          <div className="text-[11px] text-slate-400">Expected net value</div>
        </div>
      </div>

      <p className="mt-4 text-sm leading-6 text-slate-600">{action.reason}</p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-lg bg-slate-50 p-2.5"><div className="text-[10px] uppercase text-slate-400">Revenue Δ</div><div className="text-sm font-semibold">${action.expected_revenue_delta.toFixed(2)}</div></div>
        <div className="rounded-lg bg-slate-50 p-2.5"><div className="text-[10px] uppercase text-slate-400">Churn Δ</div><div className="text-sm font-semibold">{(action.delta_churn_probability * 100).toFixed(1)} pts</div></div>
        <div className="rounded-lg bg-slate-50 p-2.5"><div className="text-[10px] uppercase text-slate-400">Confidence</div><div className="text-sm font-semibold">{(action.confidence * 100).toFixed(0)}%</div></div>
      </div>

      {action.eligible && (
        <div className="mt-4 flex w-full justify-center gap-3">
          <button disabled={busy} onClick={() => onDecision(action, "accepted")} className="flex min-w-32 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50"><Check size={15}/> Accept</button>
          <button disabled={busy} onClick={() => onDecision(action, "rejected")} className="flex min-w-32 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50"><X size={15}/> Decline</button>
        </div>
      )}
    </motion.div>
  );
}
