import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (
          data.code === "SUBSCRIPTION_EXPIRED" ||
          data.code === "SUBSCRIPTION_REQUIRED"
        ) {
          navigate(
            `/subscription/${data.salonSlug || "the-blush-room"}`
          );
          return;
        }

        throw new Error(data.message || "Login failed.");
      }

      if (!data.token) {
        throw new Error("Login token was not received.");
      }

      sessionStorage.setItem("adminToken", data.token);

      sessionStorage.setItem(
        "adminInfo",
        JSON.stringify(data.admin)
      );

      navigate("/admin/dashboard");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">

        <p className="admin-login-brand">
          THE BLUSH ROOM
        </p>

        <h1>Welcome Back</h1>

        <p className="admin-login-subtitle">
          Sign in to manage your salon
        </p>

        <form onSubmit={handleLogin}>

          {error && (
            <p className="admin-login-error">
              {error}
            </p>
          )}

          <label htmlFor="admin-email">
            Email Address
          </label>

          <input
            id="admin-email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />

          <label htmlFor="admin-password">
            Password
          </label>

          <input
            id="admin-password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "LOGIN"}
          </button>

        </form>

        <p className="admin-login-footer">
          THE BLUSH ROOM · Salon Management
        </p>

      </div>
    </div>
  );
}

export default AdminLogin;