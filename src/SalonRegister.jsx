import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function SalonRegister() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    salonName: "",
    slug: "",
    ownerName: "",
    email: "",
    password: "",
    phone: "",
    address: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const updateForm = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]:
        name === "slug"
          ? value.toLowerCase().replace(/[^a-z0-9-]/g, "")
          : value,
    }));

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.password.length < 12) {
      setError("Password must contain at least 12 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/salons/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Registration failed.");
      }

      setSuccess(
        "Salon registered successfully! Your 15-day free trial has started."
      );

      setForm({
        salonName: "",
        slug: "",
        ownerName: "",
        email: "",
        password: "",
        phone: "",
        address: "",
      });
    } catch (err) {
      setError(err.message || "Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={registerStyles.page}>
      <div style={registerStyles.card}>
        <div style={registerStyles.brand}>THE BLUSH ROOM</div>

        <h1 style={registerStyles.heading}>Register Your Salon</h1>

        <p style={registerStyles.subtitle}>
          Create your salon account and start your 15-day free trial.
        </p>

        <form onSubmit={handleSubmit} style={registerStyles.form}>
          <label style={registerStyles.label}>Salon Name *</label>
          <input
            style={registerStyles.input}
            name="salonName"
            value={form.salonName}
            onChange={updateForm}
            placeholder="Enter salon name"
            maxLength={100}
            required
          />

          <label style={registerStyles.label}>Salon URL *</label>
          <div style={registerStyles.slugBox}>
            <span style={registerStyles.slugPrefix}>/s/</span>
            <input
              style={registerStyles.slugInput}
              name="slug"
              value={form.slug}
              onChange={updateForm}
              placeholder="your-salon-name"
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              required
            />
          </div>

          <label style={registerStyles.label}>Owner Name *</label>
          <input
            style={registerStyles.input}
            name="ownerName"
            value={form.ownerName}
            onChange={updateForm}
            placeholder="Enter owner name"
            maxLength={80}
            required
          />

          <label style={registerStyles.label}>Email Address *</label>
          <input
            style={registerStyles.input}
            type="email"
            name="email"
            value={form.email}
            onChange={updateForm}
            placeholder="owner@example.com"
            maxLength={254}
            required
          />

          <label style={registerStyles.label}>Password *</label>
          <input
            style={registerStyles.input}
            type="password"
            name="password"
            value={form.password}
            onChange={updateForm}
            placeholder="Minimum 12 characters"
            minLength={12}
            required
          />

          <label style={registerStyles.label}>Phone Number</label>
          <input
            style={registerStyles.input}
            type="tel"
            name="phone"
            value={form.phone}
            onChange={updateForm}
            placeholder="Enter phone number"
            maxLength={20}
          />

          <label style={registerStyles.label}>Salon Address</label>
          <textarea
            style={registerStyles.input}
            name="address"
            value={form.address}
            onChange={updateForm}
            placeholder="Enter salon address"
            maxLength={300}
            rows={3}
          />

          {error && (
            <div style={registerStyles.error} role="alert">
              {error}
            </div>
          )}

          {success && (
            <div style={registerStyles.success} role="status">
              {success}
              <p>
                <Link to="/admin" style={registerStyles.link}>
                  Go to Owner Login
                </Link>
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              ...registerStyles.button,
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? "Creating Account..." : "Start Free Trial"}
          </button>
        </form>

        <p style={registerStyles.footer}>
          Already registered?{" "}
          <Link to="/admin" style={registerStyles.link}>
            Owner Login
          </Link>
        </p>

        <button
          type="button"
          style={registerStyles.homeButton}
          onClick={() => navigate("/")}
        >
          Back to Website
        </button>
      </div>
    </main>
  );
}

const registerStyles = {
  page: {
    minHeight: "100vh",
    background: "#f8f1f2",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "30px 15px",
    fontFamily: "Arial, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: "520px",
    background: "#fff",
    padding: "35px",
    borderRadius: "16px",
    boxShadow: "0 8px 35px rgba(0,0,0,0.08)",
  },
  brand: {
    textAlign: "center",
    color: "#a65d70",
    fontWeight: "bold",
    letterSpacing: "3px",
    marginBottom: "18px",
  },
  heading: {
    textAlign: "center",
    color: "#35252b",
    marginBottom: "10px",
  },
  subtitle: {
    textAlign: "center",
    color: "#777",
    lineHeight: 1.6,
    marginBottom: "28px",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  label: {
    fontWeight: "600",
    color: "#44363b",
    fontSize: "14px",
    marginTop: "7px",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "13px",
    border: "1px solid #e3d6da",
    borderRadius: "8px",
    fontSize: "15px",
    outlineColor: "#a65d70",
    background: "#fff",
  },
  slugBox: {
    display: "flex",
    alignItems: "center",
    border: "1px solid #e3d6da",
    borderRadius: "8px",
    overflow: "hidden",
  },
  slugPrefix: {
    padding: "13px",
    background: "#f8f1f2",
    color: "#a65d70",
  },
  slugInput: {
    flex: 1,
    minWidth: 0,
    border: "none",
    outline: "none",
    padding: "13px",
    fontSize: "15px",
  },
  button: {
    marginTop: "15px",
    padding: "15px",
    border: "none",
    borderRadius: "8px",
    background: "#a65d70",
    color: "#fff",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
  },
  error: {
    background: "#fff0f0",
    color: "#bd3030",
    padding: "12px",
    borderRadius: "7px",
  },
  success: {
    background: "#effaf1",
    color: "#23783a",
    padding: "12px",
    borderRadius: "7px",
  },
  footer: {
    textAlign: "center",
    marginTop: "25px",
    color: "#666",
  },
  link: {
    color: "#a65d70",
    fontWeight: "bold",
  },
  homeButton: {
    display: "block",
    margin: "15px auto 0",
    border: "none",
    background: "none",
    color: "#777",
    cursor: "pointer",
  },
};

export default SalonRegister;