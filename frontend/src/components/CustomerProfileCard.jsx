import { CalendarDays, CreditCard, FileText, Gauge, ShieldCheck } from "lucide-react";

const Item = ({ icon: Icon, label, value }) => (
  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
    <div className="mb-1 flex items-center gap-2 text-slate-400"><Icon size={14}/><span className="text-[11px] uppercase tracking-wide">{label}</span></div>
    <div className="truncate text-sm font-semibold text-slate-800">{value ?? "—"}</div>
  </div>
);

export default function CustomerProfileCard({ customer, model }) {
  return (
    <div className="panel p-5">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <div className="eyebrow">Customer 360</div>
          <h2 className="mt-1 text-xl font-bold tracking-tight">{customer?.customer_id}</h2>
        </div>
        <div className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{model?.risk_band}</div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Item icon={CalendarDays} label="Tenure" value={`${customer?.tenure ?? 0} months`} />
        <Item icon={FileText} label="Contract" value={customer?.Contract} />
        <Item icon={CreditCard} label="Monthly" value={customer?.MonthlyCharges != null ? `$${Number(customer.MonthlyCharges).toFixed(2)}` : "—"} />
        <Item icon={Gauge} label="CLV" value={model?.clv != null ? `$${Number(model.clv).toFixed(0)}` : "—"} />
        <Item icon={ShieldCheck} label="Security" value={customer?.OnlineSecurity} />
        <Item icon={CreditCard} label="Payment" value={customer?.PaymentMethod} />
      </div>
    </div>
  );
}
