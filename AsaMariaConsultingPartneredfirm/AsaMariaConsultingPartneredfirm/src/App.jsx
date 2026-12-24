import { useState, useEffect } from "react";
import "./App.css";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { AsaMariaAdminBuildHomeLanding } from "./Components/ConsultingConstructionFirm/AsaMariaAdminBuildHomeLanding";
import { AsaMariaAdminBuildHomeAuth } from "./Components/ConsultingConstructionFirm/AsaMariaAdminBuildHomeAuth";
import ForgotPasswordFlow from "./Components/forgot-password/ForgotPasswordFlow";
import { AsaMariaAdminBuildHomeLayout } from "./Components/ConsultingConstructionFirm/AsaMariaAdminBuildHomeLayout";
import { AsaMariaDashboardOverview } from "./Components/ConsultingConstructionFirm/AsaMariaDashboardOverview";
import { AsaMariaConsultingRequests } from "./Components/ConsultingConstructionFirm/AsaMariaConsultingRequests";
import AsaMariaTieredQuotations from "./Components/ConsultingConstructionFirm/AsaMariaTieredQuotations";
import { AsaMariaConsultingFirmAwardedProject } from "./Components/ConsultingConstructionFirm/AsaMariaConsultingFirmAwardedProject";
import { AsaMariaActiveConstruction } from "./Components/ConsultingConstructionFirm/AsaMariaActiveConstruction";
import { AsaMariaPartnerSettlementLedger } from "./Components/ConsultingConstructionFirm/AsaMariaPartnerSettlementLedger";
import { AsaMariaCompanyProfileBio } from "./Components/ConsultingConstructionFirm/AsaMariaCompanyProfileBio";
import { AsaMariaPracticingLicensesCAC } from "./Components/ConsultingConstructionFirm/AsaMariaPracticingLicensesCAC";
import { AsaMariaBankPayoutSettings } from "./Components/ConsultingConstructionFirm/AsaMariaBankPayoutSettings";
import { useIdleLogout } from "./hooks/useIdleLogout";

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      ...parsed,
      name:
        parsed.companyName ||
        parsed.name ||
        parsed.fullName ||
        parsed.contactPerson ||
        "Partner Contractor",
      email: parsed.email || parsed.companyEmail || "",
      role: parsed.role || "Partner Contractor",
    };
  } catch {
    return null;
  }
};

function App() {
  const [user, setUser] = useState(getStoredUser);

  // Sync user state if localStorage changes across tabs or login handlers
  useEffect(() => {
    const syncUser = () => setUser(getStoredUser());
    window.addEventListener("storage", syncUser);
    return () => window.removeEventListener("storage", syncUser);
  }, []);

  const handleAuthSuccess = (authResponse) => {
    const rawUser = authResponse?.user || authResponse?.partner || authResponse;
    const normalized = {
      ...rawUser,
      name:
        rawUser?.companyName ||
        rawUser?.name ||
        rawUser?.fullName ||
        rawUser?.contactPerson ||
        "Partner Contractor",
      email: rawUser?.email || rawUser?.companyEmail || "",
      role: rawUser?.role || "Partner Contractor",
    };
    localStorage.setItem("user", JSON.stringify(normalized));
    setUser(normalized);
  };

  const handleLogout = () => {
    localStorage.removeItem("asamaria_partner_auth_token");
    localStorage.removeItem("constructionPartnerToken");
    localStorage.removeItem("partnerToken");
    localStorage.removeItem("superbase_token");
    localStorage.removeItem("asamariahome_token");
    localStorage.removeItem("token");
    localStorage.removeItem("asamaria_partner_user");
    localStorage.removeItem("partnerUser");
    localStorage.removeItem("user");
    localStorage.removeItem("supabase_user");
    setUser(null);
  };

  const hasToken = Boolean(
    localStorage.getItem("asamaria_partner_auth_token") ||
      localStorage.getItem("constructionPartnerToken") ||
      localStorage.getItem("partnerToken") ||
      localStorage.getItem("superbase_token") ||
      localStorage.getItem("asamariahome_token") ||
      localStorage.getItem("token")
  );

  useIdleLogout({
    timeoutMs: 60 * 60 * 1000,
    loginPath: "/auth",
    enabled: Boolean(user || hasToken),
    onLogout: handleLogout,
  });

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<AsaMariaAdminBuildHomeLanding />} />
        <Route
          path="/auth"
          element={
            user && hasToken ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <AsaMariaAdminBuildHomeAuth onAuthSuccess={handleAuthSuccess} />
            )
          }
        />
        <Route
          path="/forgot-password"
          element={
            <ForgotPasswordFlow
              roleLabel="Construction Partner"
              onBackToLogin={() => (window.location.href = "/auth")}
            />
          }
        />

        {/* Protected Dashboard Layout Wrapper */}
        <Route
          element={
            user || hasToken ? (
              <AsaMariaAdminBuildHomeLayout
                user={user}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/auth" replace />
            )
          }
        >
          <Route
            path="/dashboard"
            element={<AsaMariaDashboardOverview user={user} />}
          />
          <Route
            path="/consulting-requests"
            element={<AsaMariaConsultingRequests user={user} />}
          />
          <Route
            path="/quotation-pipeline"
            element={<AsaMariaTieredQuotations user={user} />}
          />
          <Route
            path="/awarded-projects"
            element={<AsaMariaConsultingFirmAwardedProject user={user} />}
          />
          <Route
            path="/active-projects"
            element={<AsaMariaActiveConstruction user={user} />}
          />
          <Route
            path="/partner-wallets"
            element={<AsaMariaPartnerSettlementLedger user={user} />}
          />
          <Route
            path="/profile-bio"
            element={<AsaMariaCompanyProfileBio user={user} />}
          />
          <Route
            path="/licenses-cac"
            element={<AsaMariaPracticingLicensesCAC user={user} />}
          />
          <Route
            path="/settings"
            element={<AsaMariaBankPayoutSettings user={user} />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;