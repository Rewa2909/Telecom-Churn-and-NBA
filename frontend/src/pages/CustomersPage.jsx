import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Users } from "lucide-react";
import { getCustomers, errorMessage } from "../api";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "../components/PageState";

const contracts = ["Month-to-month", "One year", "Two year"];
const riskBands = ["critical", "high", "medium", "low"];

function RiskBadge({ band }) {
  return <span className={`risk-badge ${band}`}>{band}</span>;
}

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const [contract, setContract] = useState("");
  const [riskBand, setRiskBand] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const timer = setTimeout(() => {
      getCustomers({ search, contract, risk_band: riskBand, page, page_size: 20 })
        .then((data) => { if (active) setResult(data); })
        .catch((reason) => { if (active) setError(errorMessage(reason)); })
        .finally(() => { if (active) setLoading(false); });
    }, search ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [search, contract, riskBand, page]);

  function updateFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Customer directory" title="Customers" description="Search and segment customers using model-scored churn risk and source attributes." />
      <section className="panel directory-panel">
        <div className="directory-toolbar">
          <div className="directory-search"><Search size={16}/><input aria-label="Search customer IDs" placeholder="Search customer ID..." value={search} onChange={(event) => updateFilter(setSearch, event.target.value)} /></div>
          <select aria-label="Filter by contract" value={contract} onChange={(event) => updateFilter(setContract, event.target.value)}><option value="">All contract types</option>{contracts.map((item) => <option key={item}>{item}</option>)}</select>
          <select aria-label="Filter by risk status" value={riskBand} onChange={(event) => updateFilter(setRiskBand, event.target.value)}><option value="">All risk levels</option>{riskBands.map((item) => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}</select>
        </div>
        {error ? <ErrorState message={error} /> : loading && !result ? <LoadingState label="Scoring and loading customers..." /> : result?.items.length ? (
          <>
            <div className="table-scroll"><table className="data-table">
              <thead><tr><th>Customer ID</th><th>Tenure</th><th>Monthly charges</th><th>Contract</th><th>Churn probability</th><th>Risk status</th><th></th></tr></thead>
              <tbody>{result.items.map((customer) => (
                <tr key={customer.customer_id}>
                  <td><Link className="customer-link" to={`/customers/${encodeURIComponent(customer.customer_id)}`}>{customer.customer_id}</Link></td>
                  <td>{customer.tenure_months} mo</td>
                  <td>${Number(customer.monthly_charges).toFixed(2)}</td>
                  <td>{customer.contract}</td>
                  <td><div className="probability-cell"><span className="probability-track"><i style={{ width: `${customer.churn_probability * 100}%` }} /></span><strong>{(customer.churn_probability * 100).toFixed(1)}%</strong></div></td>
                  <td><RiskBadge band={customer.risk_band} /></td>
                  <td><Link className="table-action" to={`/customers/${encodeURIComponent(customer.customer_id)}`}>View 360</Link></td>
                </tr>
              ))}</tbody>
            </table></div>
            <div className="table-pagination"><span>{result.total.toLocaleString()} customers · Page {result.page} of {Math.max(1, Math.ceil(result.total / result.page_size))}</span><div><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><button disabled={page >= Math.ceil(result.total / result.page_size)} onClick={() => setPage((value) => value + 1)}>Next</button></div></div>
          </>
        ) : <EmptyState title="No customers found" description="Try a different customer ID, contract type, or risk level." />}
      </section>
      <div className="directory-note"><Users size={15}/> Predictions come from the active XGBoost model. Historical churn labels are retained as source data.</div>
    </div>
  );
}
