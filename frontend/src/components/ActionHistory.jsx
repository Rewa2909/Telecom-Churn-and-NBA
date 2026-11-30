import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, XCircle } from "lucide-react";

export default function ActionHistory({ items }) {
  return (
    <div className="panel history-panel">
      <div className="panel-heading">
        <div><div className="eyebrow">Agent activity</div><h2>Action history</h2></div>
      </div>
      <div className="history-list">
        <AnimatePresence initial={false}>
          {items.length === 0 ? (
            <div className="empty-history">No decisions recorded in this session.</div>
          ) : items.map((item) => (
            <motion.div key={item.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="history-item">
              {item.decision === "accepted" ? <CheckCircle2 className="history-accepted" size={17}/> : <XCircle className="history-declined" size={17}/>}
              <div><strong>{item.label}</strong><span>{item.decision} · {item.time}</span></div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
