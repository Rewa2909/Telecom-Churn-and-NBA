import { motion } from "framer-motion";

export default function RiskGauge({ probability = 0, band = "low" }) {
  const pct = Math.round(probability * 100);
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - probability);
  const label = band === "critical" || band === "high" ? "At risk" : band === "medium" ? "Watch" : "Healthy";

  return (
    <div className="relative flex h-44 items-center justify-center">
      <svg width="168" height="168" className="-rotate-90">
        <circle cx="84" cy="84" r={radius} fill="none" stroke="currentColor" strokeWidth="12" className="text-slate-100" />
        <motion.circle
          cx="84" cy="84" r={radius} fill="none" stroke="currentColor" strokeWidth="12"
          strokeLinecap="round" className="text-slate-900"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
          strokeDasharray={circumference}
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-3xl font-bold tracking-tight">{pct}%</div>
        <div className="text-xs font-semibold text-slate-500">{label}</div>
      </div>
    </div>
  );
}
