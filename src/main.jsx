import React from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import App from "./App.jsx";
import AdminLogin from "./AdminLogin.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import SubscriptionPage from "./SubscriptionPage.jsx";
import SuperAdminLogin from "./SuperAdminLogin.jsx";
import SuperAdminDashboard from "./SuperAdminDashboard.jsx";
import SalonRegister from "./SalonRegister.jsx";

import "./index.css";

function ProtectedRoute({ children }) {
  const token = sessionStorage.getItem("adminToken");

  if (!token) {
    return <Navigate to="/admin" replace />;
  }

  return children;
}

function SuperAdminProtectedRoute({ children }) {
  const token = sessionStorage.getItem("superAdminToken");

  if (!token) {
    return <Navigate to="/super-admin/login" replace />;
  }

  return children;
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        {/* Customer Website */}
        <Route path="/" element={<App />} />
        <Route path="/s/:slug" element={<App />} />

        {/* Salon Registration */}
        <Route path="/register" element={<SalonRegister />} />

        {/* Subscription */}
        <Route
          path="/subscription/:slug"
          element={<SubscriptionPage />}
        />

        {/* Salon Admin */}
        <Route path="/admin" element={<AdminLogin />} />

        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Super Admin */}
        <Route
          path="/super-admin/login"
          element={<SuperAdminLogin />}
        />

        <Route
          path="/super-admin"
          element={<Navigate to="/super-admin/login" replace />}
        />

        <Route
          path="/super-admin/dashboard"
          element={
            <SuperAdminProtectedRoute>
              <SuperAdminDashboard />
            </SuperAdminProtectedRoute>
          }
        />

        {/* Unknown Routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);