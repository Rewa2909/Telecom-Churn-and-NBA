import { CalendarDays, CreditCard, FileText, Gauge, ShieldCheck } from "lucide-react";

const Item = ({ icon: Icon, label, value }) => (
  <div className="profile-item">
    <div><Icon size={14}/><span>{label}</span></div>
    <strong>{value ?? "—"}</strong>
  </div>
);

export default function CustomerProfileCard({ customer, model }) {
  const churned = Number(customer?.["Churn Value"]) === 1;
  return (
    <div className="panel profile-panel">
      <div className="panel-heading">
        <div>
          <div className="eyebrow">Customer 360</div>
          <h2>{customer?.customer_id}</h2>
        </div>
        <div className={`customer-status ${churned ? "churned" : ""}`}>{churned ? "Churned" : "Active"}</div>
      </div>
      <div className="profile-grid">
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
