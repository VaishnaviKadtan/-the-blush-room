import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export default function SuperAdminLogin() {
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
      const response = await fetch(`${API_URL}/api/super-admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Login failed.");
      }

      sessionStorage.setItem("superAdminToken", data.token);
      sessionStorage.setItem(
        "superAdminInfo",
        JSON.stringify(data.admin)
      );

      navigate("/super-admin/dashboard");
    } catch (err) {
      setError(err.message || "Unable to login.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <form onSubmit={handleLogin} style={styles.card}>
        <div style={styles.logo}>TBR</div>

        <h1>Super Admin</h1>
        <p style={styles.subtitle}>THE BLUSH ROOM Platform Management</p>

        {error && <div style={styles.error}>{error}</div>}

        <label>Email Address</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter super admin email"
          required
          style={styles.input}
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password"
          required
          style={styles.input}
        />

        <button type="submit" disabled={loading} style={styles.button}>
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    background: "#fff5f8",
    fontFamily: "Arial, sans-serif",
    padding: "20px",
  },
  card: {
    width: "100%",
    maxWidth: "410px",
    boxSizing: "border-box",
    padding: "38px",
    borderRadius: "18px",
    background: "white",
    boxShadow: "0 10px 40px #65334818",
    display: "flex",
    flexDirection: "column",
    gap: "13px",
  },
  logo: {
    width: "58px",
    height: "58px",
    display: "grid",
    placeItems: "center",
    borderRadius: "15px",
    background: "#542d40",
    color: "white",
    fontWeight: "bold",
    fontSize: "19px",
    margin: "0 auto",
  },
  subtitle: {
    textAlign: "center",
    color: "#927482",
    fontSize: "13px",
    marginTop: "-8px",
    marginBottom: "20px",
  },
  input: {
    padding: "13px",
    border: "1px solid #e6d4dc",
    borderRadius: "8px",
    outlineColor: "#914963",
    fontSize: "14px",
  },
  button: {
    marginTop: "12px",
    padding: "14px",
    border: "none",
    borderRadius: "8px",
    background: "#914963",
    color: "white",
    fontWeight: "bold",
    cursor: "pointer",
  },
  error: {
    padding: "11px",
    background: "#ffe8e8",
    color: "#a32121",
    borderRadius: "7px",
    fontSize: "13px",
  },
};