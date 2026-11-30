import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const COLORS = ["#24a47a", "#f2a63b", "#e97543", "#d71920"];
const axisStyle = { fill: "var(--chart-label, #98a2b3)", fontSize: 10 };
const money = (value) => `$${Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const percent = (value) => `${(Number(value) * 100).toFixed(1)}%`;

function ChartPanel({ title, subtitle, children }) {
  return <section className="panel chart-panel"><div className="chart-heading"><div><h3>{title}</h3><p>{subtitle}</p></div></div>{children}</section>;
}
function ChartFrame({ children, height = 250 }) {
  return <div className="chart-frame" style={{ height }}><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;
}

export function ChurnDistributionChart({ data }) {
  return (
    <ChartPanel title="Churn distribution" subtitle="Observed churn outcomes in the imported dataset">
      <ChartFrame height={265}>
        <PieChart>
          <Pie data={data} dataKey="customers" nameKey="status" innerRadius={66} outerRadius={94} paddingAngle={4}>
            {data.map((entry) => <Cell key={entry.status} fill={entry.status === "Churned" ? "#d71920" : "#24a47a"} />)}
          </Pie>
          <Tooltip formatter={(value) => Number(value).toLocaleString()} />
          <Legend verticalAlign="bottom" height={28} iconType="circle" />
        </PieChart>
      </ChartFrame>
    </ChartPanel>
  );
}

export function RiskSegmentsChart({ data }) {
  return (
    <ChartPanel title="Risk segmentation" subtitle="Model-scored customers by risk band">
      <ChartFrame>
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid, #eef1f5)" vertical={false} />
          <XAxis dataKey="risk_band" tick={axisStyle} axisLine={false} tickLine={false} />
          <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
          <Tooltip formatter={(value) => Number(value).toLocaleString()} />
          <Bar dataKey="customers" name="Customers" radius={[5, 5, 0, 0]}>
            {data.map((entry, index) => <Cell key={entry.risk_band} fill={COLORS[index]} />)}
          </Bar>
        </BarChart>
      </ChartFrame>
    </ChartPanel>
  );
}

export function ContractChurnChart({ data }) {
  return (
    <ChartPanel title="Churn by contract type" subtitle="Observed churn rate and average model probability">
      <ChartFrame>
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid, #eef1f5)" vertical={false} />
          <XAxis dataKey="contract" tick={axisStyle} axisLine={false} tickLine={false} />
          <YAxis tick={axisStyle} tickFormatter={percent} axisLine={false} tickLine={false} />
          <Tooltip formatter={(value) => percent(value)} />
          <Legend />
          <Bar dataKey="churn_rate" name="Observed churn" fill="#d71920" radius={[5, 5, 0, 0]} />
          <Bar dataKey="average_probability" name="Avg. risk score" fill="#8d73d8" radius={[5, 5, 0, 0]} />
        </BarChart>
      </ChartFrame>
    </ChartPanel>
  );
}

export function TenureChart({ data }) {
  return (
    <ChartPanel title="Tenure analysis" subtitle="Churn rate and average risk by customer tenure">
      <ChartFrame>
        <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid, #eef1f5)" vertical={false} />
          <XAxis dataKey="tenure_group" tick={axisStyle} axisLine={false} tickLine={false} />
          <YAxis tick={axisStyle} tickFormatter={percent} axisLine={false} tickLine={false} />
          <Tooltip formatter={(value) => percent(value)} />
          <Legend />
          <Line type="monotone" dataKey="churn_rate" name="Observed churn" stroke="#d71920" strokeWidth={2.5} dot={{ r: 3 }} />
          <Line type="monotone" dataKey="average_probability" name="Avg. risk score" stroke="#f2a63b" strokeWidth={2.5} dot={{ r: 3 }} />
        </LineChart>
      </ChartFrame>
    </ChartPanel>
  );
}

export function ChargesChart({ data }) {
  return (
    <ChartPanel title="Monthly charges" subtitle="Average churn probability by monthly charge range">
      <ChartFrame>
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid, #eef1f5)" vertical={false} />
          <XAxis dataKey="charge_group" tick={axisStyle} axisLine={false} tickLine={false} />
          <YAxis tick={axisStyle} tickFormatter={percent} axisLine={false} tickLine={false} />
          <Tooltip formatter={(value) => percent(value)} />
          <Bar dataKey="average_probability" name="Avg. churn probability" fill="#f2a63b" radius={[5, 5, 0, 0]} />
        </BarChart>
      </ChartFrame>
    </ChartPanel>
  );
}

export function ValueChart({ data, dataKey, categoryKey, title, subtitle, formatter }) {
  return (
    <ChartPanel title={title} subtitle={subtitle}>
      <ChartFrame>
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid, #eef1f5)" vertical={false} />
          <XAxis dataKey={categoryKey} tick={axisStyle} axisLine={false} tickLine={false} />
          <YAxis tick={axisStyle} tickFormatter={formatter === "money" ? money : undefined} axisLine={false} tickLine={false} />
          <Tooltip formatter={(value) => formatter === "money" ? money(value) : Number(value).toLocaleString()} />
          <Bar dataKey={dataKey} name={title} fill="#24a47a" radius={[5, 5, 0, 0]} />
        </BarChart>
      </ChartFrame>
    </ChartPanel>
  );
}
