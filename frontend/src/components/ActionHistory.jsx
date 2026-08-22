import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, XCircle } from "lucide-react";

export default function ActionHistory({ items }) {
  return (
    <div className="panel p-5">
      <div className="eyebrow">Agent activity</div>
      <h2 className="mt-1 text-lg font-bold">Action History</h2>
      <div className="mt-4 space-y-2">
        <AnimatePresence initial={false}>
          {items.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No decisions recorded in this session.</div>
          ) : items.map((item) => (
            <motion.div key={item.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
              {item.decision === "accepted" ? <CheckCircle2 className="text-emerald-600" size={17}/> : <XCircle className="text-slate-400" size={17}/>}
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{item.label}</div><div className="text-xs text-slate-400">{item.decision} · {item.time}</div></div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
