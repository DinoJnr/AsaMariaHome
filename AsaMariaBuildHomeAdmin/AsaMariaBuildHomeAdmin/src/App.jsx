import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";

import { AsaMariaAdminBuildHomeLanding } from "./Components/AdminBuild/AsaMariaAdminBuildHomeLanding";
import { AsaMariaAdminBuildHomeAuth } from "./Components/AdminBuild/AsaMariaAdminBuildHomeAuth";
import { AsaMariaAdminBuildHomeLayout } from "./Components/AdminBuild/AsaMariaAdminBuildHomeLayout";
import { AsaMariaAdminBuildHomeDashboard } from "./Components/AdminBuild/AsaMariaAdminBuildHomeDashboard";
import { AsaMariaAdminBuildHomeConsultingRequests } from "./Components/AdminBuild/AsaMariaAdminBuildHomeConsultingRequests";
import { AsaMariaAdminBuildHomeQuotationPipeline } from "./Components/AdminBuild/AsaMariaAdminBuildHomeQuotationPipeline";
import { AsaMariaAdminBuildHomeAssignAdmin } from "./Components/AdminBuild/AsaMariaAdminBuildHomeAssignAdmin";
import { AsaMariaAdminAssignConstructingPartners } from "./Components/AdminBuild/AsaMariaAdminAssignConstructingPartners";
import { useIdleLogout } from "./hooks/useIdleLogout";

function App() {
  useIdleLogout({
    timeoutMs: 15 * 60 * 1000,
    loginPath: "/auth",
    enabled: Boolean(
      localStorage.getItem("superbase_token") ||
        localStorage.getItem("staff_token") ||
        localStorage.getItem("token")
    ),
  });

  return (
    <BrowserRouter>
      <Routes>
        {/* PUBLIC ROUTES */}
        <Route path="/" element={<AsaMariaAdminBuildHomeLanding />} />
        <Route path="/auth" element={<AsaMariaAdminBuildHomeAuth />} />

        {/* PROTECTED LAYOUT & SUB-ROUTES */}
        <Route element={<AsaMariaAdminBuildHomeLayout />}>
          <Route path="/dashboard" element={<AsaMariaAdminBuildHomeDashboard />} />
          <Route path="/consulting-requests" element={<AsaMariaAdminBuildHomeConsultingRequests />} />
          <Route path="/quotation-pipeline" element={<AsaMariaAdminBuildHomeQuotationPipeline />} />
          <Route path="/assign-constructing-partners" element={<AsaMariaAdminAssignConstructingPartners />} />
          <Route path="/assignlegal" element={<AsaMariaAdminBuildHomeAssignAdmin />} />
        </Route>

        {/* FALLBACK REDIRECT */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;