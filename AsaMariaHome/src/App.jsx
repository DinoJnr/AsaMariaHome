import { BrowserRouter, Route, Routes, useNavigate } from "react-router-dom";
import "./App.css";

// Components
import { AsaMariaHomeSidebarNavbar } from "./Components/Users/AsaMariaHomeNavbar";
import { AsaMariaHome } from "./Components/Users/AsaMariaHome";
import { AsaMariaHomeAllPropertyListingPage } from "./Components/Users/AsaMariaHomeAllPropertyListingPage";
import { AsaMariaPropertyDetailPage } from "./Components/PropertyTypeViewDetails/AsaMariaPropertyDetailPage";
import { AsaMariaBuildHomeContainer } from "./Components/BuildHome/AsaMariaBuildHomeContainer";
import { AsaMariaWalletPage } from "./Components/Users/AsaMariaWalletPage";
import { AsaMariaActiveRentalsPage } from "./Components/Users/AsaMariaActiveRentalsPage";
import { AsaMariaFavoritesPage } from "./Components/Users/AsaMariaFavoritesPage";
// import { AsaMariaDigitalPassesPage } from "./Components/Users/AsaMariaActivityLedgerPage";
import { AsaMariaHomeNotificationsPage } from "./Components/Users/AsaMariaHomeNotificationsPage";
import { AsaMariaUserProfilePage } from "./Components/Users/AsaMariaUserProfilePage";
import { AsaMariaLoginPage } from "./Components/Users/AsaMariaLoginPage";
import { AsaMariaRegisterPage } from "./Components/Users/AsaMariaRegisterPage";
import ForgotPasswordFlow from "./Components/forgot-password/ForgotPasswordFlow";
import { useIdleLogout } from "./hooks/useIdleLogout";

function ForgotPasswordRoute() {
  const navigate = useNavigate();

  return (
    <ForgotPasswordFlow
      roleLabel="User Account"
      brandName="AsaMaria"
      onBackToLogin={() => navigate("/login")}
    />
  );
}

// Agent Components
import { AsaMariaAgentDashboard } from "./Components/Agents/AsaMariaAgentDashboard";
import { AsaMariaMyProperties } from "./Components/Agents/AsaMariaMyProperties";
import { AsaMariaAddProperty } from "./Components/Agents/AsaMariaAddProperty";
import { AsaMariaLeads } from "./Components/Agents/AsaMariaLeads";
import { AsaMariaEscrowContract } from "./Components/Agents/AsaMariaEscrowContract";
import { AsaMariaGatePass } from "./Components/Agents/AsaMariaGatePass";
import { AsaMariaCommissionEarnings } from "./Components/Agents/AsaMariaCommissionEarnings";
import { AsaMariaInspectionCalendar } from "./Components/Agents/AsaMariaInspectionCalendar";
import { AsaMariaAgentProfilePage } from "./Components/Agents/AsaMariaAgentProfilePage";
import { AsaMariaHomeAboutUs } from "./Components/Users/AsaMariaHomeAboutUs";
import { AsaMariaHomeAgentSidebar } from "./Components/Agents/AsaMariaHomeAgentSidebar";
import { AsaMariaActivityLedgerPage } from "./Components/Users/AsaMariaActivityLedgerPage";

function App() {
  const hasToken = Boolean(
    localStorage.getItem("asamariahome_token") || localStorage.getItem("token")
  );

  useIdleLogout({
    timeoutMs: 60 * 60 * 1000,
    loginPath: "/login",
    enabled: hasToken,
  });

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AsaMariaLoginPage />} />
        <Route path="/signup" element={<AsaMariaRegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordRoute />} />

        {/* Layout Wrapper: User Sidebar/Navbar */}
        <Route element={<AsaMariaHomeSidebarNavbar />}>
          <Route path="/" element={<AsaMariaHome />} />
          <Route path="/about-us" element={<AsaMariaHomeAboutUs />} />
          <Route path="/listings/build" element={<AsaMariaBuildHomeContainer />} />
          <Route path="/alllisting" element={<AsaMariaHomeAllPropertyListingPage />} />
          <Route path="/listings/:category" element={<AsaMariaHomeAllPropertyListingPage />} />
          <Route path="/listings/:category/:id" element={<AsaMariaPropertyDetailPage />} />
          <Route path="/:category/:id" element={<AsaMariaPropertyDetailPage />} />

          {/* User Account & App Routes */}
          <Route path="/wallet" element={<AsaMariaWalletPage />} />
          <Route path="/my-bookings" element={<AsaMariaActiveRentalsPage />} />
          <Route path="/favorites" element={<AsaMariaFavoritesPage />} />
          <Route path="/my-activities" element={<AsaMariaActivityLedgerPage />} />
          <Route path="/notifications" element={<AsaMariaHomeNotificationsPage />} />
          <Route path="/profile" element={<AsaMariaUserProfilePage />} />

          {/* Fallback Route */}
          <Route path="*" element={<AsaMariaHomeAllPropertyListingPage />} />
        </Route>

        {/* Agent Dashboard Routes */}
        <Route element={<AsaMariaHomeAgentSidebar />}>
          <Route path="/agent/dashboard" element={<AsaMariaAgentDashboard />} />
          <Route path="/agent/properties" element={<AsaMariaMyProperties />} />
          <Route path="/agent/properties/new" element={<AsaMariaAddProperty />} />
          {/* Edit / Manage Existing Property Route */}
          <Route path="/agent/properties/edit/:id" element={<AsaMariaAddProperty />} />
          <Route path="/agent/leads" element={<AsaMariaLeads />} />
          <Route path="/agent/escrow" element={<AsaMariaEscrowContract />} />
          <Route path="/agent/passes" element={<AsaMariaGatePass />} />
          <Route path="/agent/finances" element={<AsaMariaCommissionEarnings />} />
          <Route path="/agent/schedule" element={<AsaMariaInspectionCalendar />} />
          <Route path="/agent/settings" element={<AsaMariaAgentProfilePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;