import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export default function SuperAdminDashboard() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState({
    totalSalons: 0,
    activeSalons: 0,
    suspendedSalons: 0,
    expiredSalons: 0,
    verifiedPayments: 0,
  });

  const [salons, setSalons] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const token = sessionStorage.getItem("superAdminToken");
  const adminInfo = JSON.parse(
    sessionStorage.getItem("superAdminInfo") || "{}"
  );

  const logout = () => {
    sessionStorage.removeItem("superAdminToken");
    sessionStorage.removeItem("superAdminInfo");
    navigate("/super-admin/login");
  };

  const loadDashboard = async () => {
    if (!token) {
      logout();
      return;
    }

    try {
      setLoading(true);
      setError("");

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [dashboardResponse, salonsResponse, paymentsResponse] =
        await Promise.all([
          fetch(`${API_URL}/api/super-admin/dashboard`, { headers }),
          fetch(`${API_URL}/api/super-admin/salons`, { headers }),
          fetch(`${API_URL}/api/super-admin/payments`, { headers }),
        ]);

      const dashboardData = await dashboardResponse.json();
      const salonsData = await salonsResponse.json();
      const paymentsData = await paymentsResponse.json();

      if (
        dashboardResponse.status === 401 ||
        dashboardResponse.status === 403
      ) {
        logout();
        return;
      }

      if (!dashboardResponse.ok || !dashboardData.success) {
        throw new Error(
          dashboardData.message || "Dashboard loading failed."
        );
      }

      if (!salonsResponse.ok || !salonsData.success) {
        throw new Error(salonsData.message || "Salon loading failed.");
      }

      if (!paymentsResponse.ok || !paymentsData.success) {
        throw new Error(
          paymentsData.message || "Payments loading failed."
        );
      }

      setSummary(dashboardData.summary || {});
      setSalons(salonsData.salons || []);
      setPayments(paymentsData.payments || []);
    } catch (err) {
      setError(err.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const updateSalonStatus = async (salonId, status) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${status} this salon?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/api/super-admin/salons/${salonId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update salon.");
      }

      await loadDashboard();
    } catch (err) {
      window.alert(err.message);
    }
  };

  const money = (amount, currency = "INR") => {
    if (amount === null || amount === undefined) {
      return "Not configured";
    }

    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (value) => {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("en-IN");
  };

  if (loading) {
    return <div style={styles.loading}>Loading Super Admin Dashboard...</div>;
  }

  return (
    <div style={styles.page}>
      <aside style={styles.sidebar}>
        <div style={styles.brand}>
          <div style={styles.logo}>TBR</div>
          <div>
            <strong>THE BLUSH ROOM</strong>
            <small>SUPER ADMIN</small>
          </div>
        </div>

        <nav style={styles.nav}>
          {[
            ["overview", "Overview"],
            ["salons", "Salon Management"],
            ["payments", "Payments Ledger"],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              style={{
                ...styles.navButton,
                ...(activeTab === key ? styles.activeNav : {}),
              }}
            >
              {label}
            </button>
          ))}
        </nav>

        <button onClick={logout} style={styles.logout}>
          Logout
        </button>
      </aside>

      <main style={styles.main}>
        <header style={styles.header}>
          <div>
            <h1>
              {activeTab === "overview"
                ? "Dashboard Overview"
                : activeTab === "salons"
                ? "Salon Management"
                : "Payments Ledger"}
            </h1>
            <p>Welcome, {adminInfo.name || "Super Admin"}</p>
          </div>

          <button onClick={loadDashboard} style={styles.refresh}>
            Refresh Data
          </button>
        </header>

        {error && <div style={styles.error}>{error}</div>}

        {activeTab === "overview" && (
          <>
            <section style={styles.stats}>
              {[
                ["Total Salons", summary.totalSalons],
                ["Active Salons", summary.activeSalons],
                ["Suspended Salons", summary.suspendedSalons],
                ["Expired Salons", summary.expiredSalons],
                ["Verified Payments", summary.verifiedPayments],
              ].map(([label, value]) => (
                <div key={label} style={styles.statCard}>
                  <span>{label}</span>
                  <strong>{value ?? 0}</strong>
                </div>
              ))}
            </section>

            <section style={styles.panel}>
              <h2>Recent Salons</h2>
              <SalonTable
                salons={salons.slice(0, 5)}
                onStatusChange={updateSalonStatus}
              />
            </section>

            <section style={styles.panel}>
              <h2>Recent Payments</h2>
              <PaymentTable
                payments={payments.slice(0, 5)}
                money={money}
                formatDate={formatDate}
              />
            </section>
          </>
        )}

        {activeTab === "salons" && (
          <section style={styles.panel}>
            <h2>All Registered Salons</h2>
            <SalonTable
              salons={salons}
              onStatusChange={updateSalonStatus}
            />
          </section>
        )}

        {activeTab === "payments" && (
          <section style={styles.panel}>
            <h2>Subscription Payment History</h2>
            <PaymentTable
              payments={payments}
              money={money}
              formatDate={formatDate}
            />
          </section>
        )}
      </main>
    </div>
  );
}

function SalonTable({ salons, onStatusChange }) {
  if (!salons.length) {
    return <p>No salons found.</p>;
  }

  return (
    <div style={styles.tableWrap}>
      <table style={styles.table}>
        <thead>
          <tr>
            <th>Salon</th>
            <th>Slug</th>
            <th>Status</th>
            <th>Subscription</th>
            <th>Trial End</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {salons.map((salon) => (
            <tr key={salon._id}>
              <td>{salon.name}</td>
              <td>{salon.slug}</td>
              <td>
                <span style={styles.status}>{salon.status}</span>
              </td>
              <td>{salon.subscription?.status || "—"}</td>
              <td>
                {salon.trialEndDate
                  ? new Date(salon.trialEndDate).toLocaleDateString("en-IN")
                  : "—"}
              </td>
              <td>
                {salon.status === "active" ? (
                  <button
                    style={styles.actionButton}
                    onClick={() =>
                      onStatusChange(salon._id, "suspended")
                    }
                  >
                    Suspend
                  </button>
                ) : (
                  <button
                    style={styles.actionButton}
                    onClick={() =>
                      onStatusChange(salon._id, "active")
                    }
                  >
                    Activate
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PaymentTable({ payments, money, formatDate }) {
  if (!payments.length) {
    return <p>No payment records found yet.</p>;
  }

  return (
    <div style={styles.tableWrap}>
      <table style={styles.table}>
        <thead>
          <tr>
            <th>Salon</th>
            <th>Plan</th>
            <th>Duration</th>
            <th>Amount</th>
            <th>Status</th>
            <th>Verified</th>
            <th>Date</th>
          </tr>
        </thead>

        <tbody>
          {payments.map((payment, index) => (
            <tr key={payment._id || payment.id || index}>
              <td>{payment.salonName || payment.salon?.name || "—"}</td>
              <td>{payment.plan || "—"}</td>
              <td>{payment.durationMonths ?? "—"} months</td>
              <td>{money(payment.amount, payment.currency)}</td>
              <td>{payment.status || "—"}</td>
              <td>{payment.paymentVerified ? "Yes" : "No"}</td>
              <td>{formatDate(payment.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    background: "#fff7f9",
    fontFamily: "Arial, sans-serif",
    color: "#392833",
  },
  sidebar: {
    width: "245px",
    minHeight: "100vh",
    background: "#542d40",
    padding: "25px 15px",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    color: "white",
    fontSize: "12px",
  },
  logo: {
    width: "45px",
    height: "45px",
    borderRadius: "12px",
    background: "#d99aaf",
    color: "#542d40",
    display: "grid",
    placeItems: "center",
    fontWeight: "bold",
    fontSize: "16px",
  },
  nav: {
    display: "grid",
    gap: "10px",
    marginTop: "55px",
  },
  navButton: {
    padding: "14px",
    textAlign: "left",
    border: "none",
    borderRadius: "8px",
    background: "transparent",
    color: "#f8e9ef",
    cursor: "pointer",
    fontSize: "14px",
  },
  activeNav: {
    background: "#d99aaf",
    color: "#542d40",
    fontWeight: "bold",
  },
  logout: {
    marginTop: "auto",
    padding: "13px",
    border: "1px solid #bd91a4",
    borderRadius: "8px",
    background: "transparent",
    color: "white",
    cursor: "pointer",
  },
  main: {
    flex: 1,
    minWidth: 0,
    padding: "35px",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    marginBottom: "30px",
  },
  refresh: {
    border: "none",
    background: "#914963",
    color: "white",
    padding: "12px 18px",
    borderRadius: "8px",
    cursor: "pointer",
  },
  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
    gap: "18px",
    marginBottom: "25px",
  },
  statCard: {
    background: "white",
    padding: "23px",
    borderRadius: "13px",
    boxShadow: "0 4px 18px #6b354010",
    display: "grid",
    gap: "12px",
  },
  panel: {
    background: "white",
    padding: "22px",
    borderRadius: "14px",
    marginBottom: "24px",
    boxShadow: "0 4px 18px #6b354010",
    overflow: "hidden",
  },
  tableWrap: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "720px",
  },
  status: {
    textTransform: "capitalize",
  },
  actionButton: {
    padding: "8px 12px",
    background: "#914963",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  error: {
    padding: "12px",
    background: "#ffe6e6",
    color: "#a32121",
    borderRadius: "8px",
    marginBottom: "20px",
  },
  loading: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    fontFamily: "Arial, sans-serif",
  },
};