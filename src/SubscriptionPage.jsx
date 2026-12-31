import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function SubscriptionPage() {
  const { slug } = useParams();

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchPlans() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/subscriptions/plans`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load subscription plans."
          );
        }

        if (isMounted) {
          setPlans(
            Array.isArray(data.plans)
              ? data.plans.filter((plan) => plan.enabled === true)
              : []
          );
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.message || "Unable to connect to server."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchPlans();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div style={subscriptionStyles.page}>
      <div style={subscriptionStyles.container}>
        <Link
          to={`/s/${slug}`}
          style={subscriptionStyles.backLink}
        >
          ← Back to Salon
        </Link>

        <h1 style={subscriptionStyles.heading}>
          Choose Your Subscription
        </h1>

        <p style={subscriptionStyles.subtitle}>
          Continue using your salon dashboard and booking services
          by selecting an available subscription plan.
        </p>

        {loading && (
          <p style={subscriptionStyles.info}>
            Loading subscription plans...
          </p>
        )}

        {error && (
          <div style={subscriptionStyles.error} role="alert">
            {error}
          </div>
        )}

        {!loading && !error && plans.length === 0 && (
          <div style={subscriptionStyles.notice}>
            <h2>Subscription Plans Coming Soon</h2>

            <p>
              Paid subscription plans are not available yet.
              Please contact the platform administrator for
              subscription information.
            </p>
          </div>
        )}

        {!loading && !error && plans.length > 0 && (
          <div style={subscriptionStyles.grid}>
            {plans.map((plan) => (
              <div
                key={plan.id}
                style={subscriptionStyles.card}
              >
                <h2>{plan.name}</h2>

                <p>
                  Duration: {plan.durationMonths} month(s)
                </p>

                <h3>
                  {plan.amount !== null &&
                  plan.amount !== undefined
                    ? `₹${plan.amount}`
                    : "Price not configured"}
                </h3>

                <p style={subscriptionStyles.info}>
                  Contact administrator to activate this plan.
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const subscriptionStyles = {
  page: {
    minHeight: "100vh",
    background: "#fff7fa",
    padding: "40px 20px",
    fontFamily: "Arial, sans-serif",
    boxSizing: "border-box",
  },
  container: {
    maxWidth: "900px",
    margin: "0 auto",
    textAlign: "center",
  },
  backLink: {
    display: "inline-block",
    marginBottom: "25px",
    color: "#a33d68",
    textDecoration: "none",
    fontWeight: "bold",
  },
  heading: {
    color: "#74334f",
    fontSize: "32px",
    marginBottom: "12px",
  },
  subtitle: {
    color: "#666",
    lineHeight: 1.6,
    marginBottom: "35px",
  },
  notice: {
    background: "#ffffff",
    border: "1px solid #ead3dd",
    borderRadius: "12px",
    padding: "35px 20px",
    color: "#74334f",
    lineHeight: 1.7,
  },
  info: {
    color: "#666",
    lineHeight: 1.6,
  },
  error: {
    padding: "15px",
    background: "#ffe9e9",
    color: "#a12626",
    borderRadius: "8px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "20px",
  },
  card: {
    background: "#fff",
    border: "1px solid #ead3dd",
    borderRadius: "12px",
    padding: "25px",
    color: "#74334f",
  },
};

export default SubscriptionPage;