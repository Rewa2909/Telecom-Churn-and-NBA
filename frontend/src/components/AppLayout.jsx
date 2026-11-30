import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity, BarChart3, ChevronRight, ClipboardList, FolderKanban,
  LayoutDashboard, Moon, Radar, Search, Settings2, Sun, Users,
} from "lucide-react";
import { getHealth } from "../api";

const navigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/projects", label: "Analysis Projects", icon: FolderKanban },
  { to: "/decisions", label: "Decision History", icon: ClipboardList },
  { to: "/rules", label: "Rules & Policies", icon: Settings2 },
];

function currentTitle(path) {
  if (path.startsWith("/customers/")) return "Customer 360";
  return navigation.find((item) => item.to === path)?.label || "Customer Intelligence";
}

export default function AppLayout() {
  const [customerId, setCustomerId] = useState("");
  const [apiStatus, setApiStatus] = useState("checking");
  const [theme, setTheme] = useState(() => localStorage.getItem("nexion.theme") || "light");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    localStorage.setItem("nexion.theme", theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    getHealth()
      .then((health) => { if (active) setApiStatus(health.model_ready ? "online" : "model unavailable"); })
      .catch(() => { if (active) setApiStatus("offline"); });
    return () => { active = false; };
  }, []);

  function openCustomer(event) {
    event.preventDefault();
    if (customerId.trim()) navigate(`/customers/${encodeURIComponent(customerId.trim())}`);
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <NavLink to="/" className="brand">
          <span className="brand-mark"><Radar size={20} /></span>
          <span className="brand-copy"><strong className="brand-name">Nexion</strong><small className="brand-subtitle">Customer Intelligence</small></span>
        </NavLink>
        <div className="nav-section-label">Workspace</div>
        <nav className="sidebar-nav" aria-label="Primary navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
              <Icon size={17} /><span>{label}</span>
              {label === "Customers" && location.pathname.startsWith("/customers/") && <ChevronRight className="nav-trailing" size={14} />}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="engine-status">
            <span className={`status-dot ${apiStatus === "online" ? "online" : ""}`} />
            <span><strong>{apiStatus === "online" ? "Engine online" : `Engine ${apiStatus}`}</strong><small>FastAPI · XGBoost</small></span>
          </div>
          <div className="sidebar-version">Decision intelligence workspace</div>
        </div>
      </aside>

      <main className="app-main">
        <header className="topbar">
          <div className="topbar-title">
            <span className="topbar-eyebrow">Nexion / Workspace</span>
            <h1>{currentTitle(location.pathname)}</h1>
          </div>
          <div className="topbar-actions">
            <form className="global-search" onSubmit={openCustomer}>
              <Search size={16} />
              <input aria-label="Search a customer by ID" placeholder="Find customer by ID" value={customerId} onChange={(event) => setCustomerId(event.target.value)} />
              <button type="submit">Open</button>
            </form>
            <button
              type="button"
              className="theme-toggle"
              onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>
        <div className="workspace"><Outlet /></div>
      </main>
    </div>
  );
}
