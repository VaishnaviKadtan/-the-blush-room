
import { useState } from "react";
import { useNavigate } from "react-router-dom";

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
      const response = await fetch(
        "https://the-blush-room.onrender.com/api/admin/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password: password,
          }),
        }
      );

      const data = await response.json();

      console.log("Login API Status:", response.status);
      console.log("Login API Response:", {
        success: data.success,
        message: data.message,
      });

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Invalid email or password."
        );
      }

      sessionStorage.setItem("adminToken", data.token);

      sessionStorage.setItem(
        "adminInfo",
        JSON.stringify(data.admin)
      );

      console.log("Admin login successful!");

      navigate("/admin/dashboard", { replace: true });

    } catch (err) {
      console.error("Login Error:", err);

      setError(
        err.message || "Unable to connect to the server."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">

        <p className="admin-login-brand">
          THE BLUSH ROOM
        </p>

        <h1>Welcome Back</h1>

        <p className="admin-login-subtitle">
          Sign in to manage your salon
        </p>

        <form onSubmit={handleLogin}>

          <label htmlFor="admin-email">
            Email Address
          </label>

          <input
            id="admin-email"
            type="email"
            placeholder="Enter admin email"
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
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />

          {error && (
            <p className="admin-login-error">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Signing in..." : "LOGIN"}
          </button>

        </form>

        <p className="admin-login-footer">
          Your Beauty, Your Signature.
        </p>

      </div>
    </main>
  );
}

export default AdminLogin;
