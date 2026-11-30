import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import { LoadingState } from "./components/PageState";

const OverviewPage = lazy(() => import("./pages/OverviewPage"));
const CustomersPage = lazy(() => import("./pages/CustomersPage"));
const CustomerDetailPage = lazy(() => import("./pages/CustomerDetailPage"));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"));
const ProjectsPage = lazy(() => import("./pages/ProjectsPage"));
const DecisionHistoryPage = lazy(() => import("./pages/DecisionHistoryPage"));
const RulesPage = lazy(() => import("./pages/RulesPage"));

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Suspense fallback={<LoadingState />}><OverviewPage /></Suspense>} />
          <Route path="customers" element={<Suspense fallback={<LoadingState />}><CustomersPage /></Suspense>} />
          <Route path="customers/:customerId" element={<Suspense fallback={<LoadingState />}><CustomerDetailPage /></Suspense>} />
          <Route path="analytics" element={<Suspense fallback={<LoadingState />}><AnalyticsPage /></Suspense>} />
          <Route path="projects" element={<Suspense fallback={<LoadingState />}><ProjectsPage /></Suspense>} />
          <Route path="decisions" element={<Suspense fallback={<LoadingState />}><DecisionHistoryPage /></Suspense>} />
          <Route path="rules" element={<Suspense fallback={<LoadingState />}><RulesPage /></Suspense>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
