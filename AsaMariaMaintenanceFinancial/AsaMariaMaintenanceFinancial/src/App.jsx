import { useState } from "react";
import "./App.css";
import {
  BrowserRouter,
  Route,
  Routes,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { AsaMariaLandingPage } from "./Component/MainFinan/AsaMariaLandingPage";
import { AsaMariaDualSignIn } from "./Component/MainFinan/AsaMariaDualSignIn";
import { AsaMariaPropertyCareLayout } from "./Component/Maintainence/AsaMariaPropertyCareLayout";
import { AsaMariaPropertyCareDashboard } from "./Component/Maintainence/AsaMariaPropertyCareDashboard";
// import { AsaMariaMaintenanceRequests } from "./Component/Maintainence/AsaMariaMaintenanceRequests";
import { AsaMariaAssignServiceAgent } from "./Component/Maintainence/AsaMariaAssignServiceAgent";
import { AsaMariaConfirmedAssignments } from "./Component/Maintainence/AsaMariaConfirmedAssignments";
import { AsaMariaContactInquiryConsole } from "./Component/Maintainence/AsaMariaContactInquiryConsole";
import { AsaMariaMaintenanceUpdates } from "./Component/Maintainence/AsaMariaMaintenanceUpdates";
// import {AsaMariaMaintenanceUpdates} from "./Component/Maintenance/AsaMariaMaintenanceUpdates"

// Import the Financial Layout
import { AdminLayout } from "./Component/Finance/AsaMariaAdminLayout";
import AsaMariaFinancialDashboard from "./Component/Finance/AsaMariaFinancialDashboard";
import AsaMariaAgentFeePage from "./Component/Finance/AsaMariaAgentFeePage";
import AsaMariaLegalFeePage from "./Component/Finance/AsaMariaLegalFeePage";
import AsaMariaFieldWorkforceFeePage from "./Component/Finance/AsaMariaFieldWorkforceFeePage";
import AsaMariaActiveConstructionPage from "./Component/Finance/AsaMariaActiveConstructionPage";
import AsamankeseConstructionFeePage from "./Component/Finance/AsamankeseConstructionFeePage";
import AsamankeseCautionFeeRefundPage from "./Component/Finance/AsamankeseCautionFeeRefundPage";
import PropertyLedgerManager from "./Component/Finance/PropertyLedgerManager";
import FinancialPayoutHistoryManager from "./Component/Finance/FinancialPayoutHistoryManager";
import { useIdleLogout } from "./hooks/useIdleLogout";

function LandingRouteWrapper() {
  const navigate = useNavigate();

  const handleOpenSignIn = (portal = "OCCUPANT") => {
    const targetPortal = typeof portal === "string" ? portal : "OCCUPANT";
    navigate(`/auth?portal=${targetPortal}`);
  };

  return <AsaMariaLandingPage onOpenSignIn={handleOpenSignIn} />;
}

function DualSignInRouteWrapper() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedPortal =
    searchParams.get("portal") === "PARTNER" ? "PARTNER" : "OCCUPANT";

  return (
    <AsaMariaDualSignIn
      defaultPortal={requestedPortal}
      onClose={() => navigate("/")}
      onSignInSuccess={(user) => {
        if (user.portal === "OCCUPANT") {
          window.location.href = "/dashboard";
        } else {
          window.location.href = "/finance/dashboard";
        }
      }}
    />
  );
}

function App() {
  const hasToken = Boolean(
    localStorage.getItem("asamaria_partner_auth_token") ||
      localStorage.getItem("superbase_token") ||
      localStorage.getItem("asamariahome_token") ||
      localStorage.getItem("token")
  );

  useIdleLogout({
    timeoutMs: 15 * 60 * 1000,
    loginPath: "/auth",
    enabled: hasToken,
  });

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingRouteWrapper />} />
        <Route path="/auth" element={<DualSignInRouteWrapper />} />

        {/* PROPERTY CARE LAYOUT */}
        <Route element={<AsaMariaPropertyCareLayout />}>
          <Route
            path="/dashboard"
            element={<AsaMariaPropertyCareDashboard />}
          />
          {/* <Route path="/requests" element={<AsaMariaMaintenanceUpdates/>} /> */}
          <Route
            path="/maintenance-updates"
            element={<AsaMariaMaintenanceUpdates />}
          />

          <Route path="/assign" element={<AsaMariaAssignServiceAgent />} />
          <Route path="/confirmed" element={<AsaMariaConfirmedAssignments />} />
          <Route path="/contacts" element={<AsaMariaContactInquiryConsole />} />
        </Route>

        {/* FINANCIAL ADMIN LAYOUT */}
        <Route element={<AdminLayout />}>
          <Route
            path="/finance/dashboard"
            element={<AsaMariaFinancialDashboard />}
          />
          <Route
            path="/financials/agent-fee"
            element={<AsaMariaAgentFeePage />}
          />
          <Route
            path="/financials/legal-fee"
            element={<AsaMariaLegalFeePage />}
          />
          <Route
            path="/financials/fieldwork-force"
            element={<AsaMariaFieldWorkforceFeePage />}
          />
          <Route
            path="/financials/active-construction"
            element={<AsaMariaActiveConstructionPage />}
          />
          <Route
            path="/financials/construction-fee"
            element={<AsamankeseConstructionFeePage />}
          />
          <Route
            path="/financials/caution-refund"
            element={<AsamankeseCautionFeeRefundPage />}
          />
          <Route
            path="/financials/property-rentals"
            element={<PropertyLedgerManager />}
          />
          <Route
            path="/financials/transactions"
            element={<FinancialPayoutHistoryManager />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;