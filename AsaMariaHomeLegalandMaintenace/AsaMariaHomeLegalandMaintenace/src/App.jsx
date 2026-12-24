import { useState } from "react";
import heroImg from "./assets/hero.png";
import reactLogo from "./assets/react.svg";
import viteLogo from "./assets/vite.svg";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AsaMariaWorkerRegisterPage } from "./Components/Access/AsaMariaWorkerRegisterPage";
import { AsaMariaWorkerLoginPage } from "./Components/Access/AsaMariaWorkerLoginPage";
import ForgotPasswordFlow from "./Components/forgot-password/ForgotPasswordFlow";
import { AuthProvider } from "./Components/context/AuthContext";
import { AsaMariaPartnerLandingPage } from "./Components/Access/AsaMariaPartnerLandingPage";
import { AsaMariaLegalLayout } from "./Components/Legal/AsaMariaLegalLayout";
import { AsaMariaLegalDashboardPage } from "./Components/Legal/AsaMariaLegalDashboardPage";
import { AsaMariaAssignedDirectivesPage } from "./Components/Legal/AsaMariaAssignedDirectivesPage";
import { AsaMariaTitleSearchPage } from "./Components/Legal/AsaMariaTitleSearchPage";
import { AsaMariaLegalStudioMailer } from "./Components/Legal/AsaMariaLegalStudioMailer";
import { AsaMariaEscrowPayoutPage } from "./Components/Legal/AsaMariaEscrowPayoutPage";
import FirmIdentitySCNSettings from "./Components/Legal/FirmIdentitySCNSettings";
import AccountSecuritySettings from "./Components/Legal/AccountSecuritySettings";
import { AsaMariaFieldworkWorkerLayout } from "./Components/Maintenance/AsaMariaFieldworkWorkerLayout";
import { AsaMariaFieldworkDashboard } from "./Components/Maintenance/AsaMariaFieldworkDashboard";
import { AsaMariaDispatchedJobs } from "./Components/Maintenance/AsaMariaDispatchedJobs";
import { AsaMariaMaterialCollation } from "./Components/Maintenance/AsaMariaMaterialCollation";
import { ArtisanWalletDashboard } from "./Components/Maintenance/ArtisanWalletDashboard";
import { AsaMariaFieldworkProfile } from "./Components/Maintenance/AsaMariaFieldworkProfile";
import { useIdleLogout } from "./hooks/useIdleLogout";

function App() {
  const [count, setCount] = useState(0);
  const hasToken = Boolean(
    localStorage.getItem("legal_token") ||
      localStorage.getItem("asamaria_partner_auth_token") ||
      localStorage.getItem("asamariahome_token") ||
      localStorage.getItem("token")
  );

  useIdleLogout({
    timeoutMs: 60 * 60 * 1000,
    loginPath: "/partner/login",
    enabled: hasToken,
  });

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<AsaMariaPartnerLandingPage></AsaMariaPartnerLandingPage>}
        ></Route>
        <Route
          path="/partner/register"
          element={<AsaMariaWorkerRegisterPage></AsaMariaWorkerRegisterPage>}
        ></Route>
        <Route
          path="/partner/login"
          element={<AsaMariaWorkerLoginPage></AsaMariaWorkerLoginPage>}
        ></Route>
        <Route
          path="/forgot-password"
          element={<ForgotPasswordFlow roleLabel="Legal / Field Ops" />}
        ></Route>

        {/* LEGAL LAYOUT */}
        <Route element={<AsaMariaLegalLayout></AsaMariaLegalLayout>}>
          <Route
            path="/legal/dashboard"
            element={
              <AsaMariaLegalDashboardPage></AsaMariaLegalDashboardPage>
            }
          ></Route>
          <Route
            path="/legal/title-searches"
            element={<AsaMariaTitleSearchPage></AsaMariaTitleSearchPage>}
          ></Route>
          <Route
            path="/legal/assigned-jobs"
            element={
              <AsaMariaAssignedDirectivesPage></AsaMariaAssignedDirectivesPage>
            }
          ></Route>
          <Route
            path="/legal/deeds"
            element={<AsaMariaLegalStudioMailer></AsaMariaLegalStudioMailer>}
          ></Route>
          <Route
            path="/legal/wallet"
            element={<AsaMariaEscrowPayoutPage></AsaMariaEscrowPayoutPage>}
          ></Route>
          <Route
            path="/legal/profile"
            element={<FirmIdentitySCNSettings></FirmIdentitySCNSettings>}
          ></Route>
          <Route
            path="/legal/settings"
            element={<AccountSecuritySettings></AccountSecuritySettings>}
          ></Route>
        </Route>

        {/* FIELDWORK LAYOUT */}
        <Route element={<AsaMariaFieldworkWorkerLayout></AsaMariaFieldworkWorkerLayout>}>
          <Route
            path="/fieldwork/dashboard"
            element={<AsaMariaFieldworkDashboard></AsaMariaFieldworkDashboard>}
          ></Route>
          <Route
            path="/fieldwork/jobs"
            element={<AsaMariaDispatchedJobs></AsaMariaDispatchedJobs>}
          ></Route>
          <Route path="/fieldwork/collation" element={<AsaMariaMaterialCollation></AsaMariaMaterialCollation>}></Route>
          <Route path="/fieldwork/wallet" element={<ArtisanWalletDashboard></ArtisanWalletDashboard>}></Route>
          <Route path="/fieldwork/profile" element={<AsaMariaFieldworkProfile></AsaMariaFieldworkProfile>}></Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;