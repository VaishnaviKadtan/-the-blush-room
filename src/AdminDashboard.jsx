
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function AdminDashboard() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [selectedBooking, setSelectedBooking] = useState(null);

  const token = sessionStorage.getItem("adminToken");

  let adminInfo = {};

  try {
    adminInfo = JSON.parse(
      sessionStorage.getItem("adminInfo") || "{}"
    );
  } catch {
    adminInfo = {};
  }

  const salonName = adminInfo.salonName || "THE BLUSH ROOM";
  const salonSlug = adminInfo.salonSlug || "the-blush-room";

  const logout = useCallback(() => {
    sessionStorage.removeItem("adminToken");
    sessionStorage.removeItem("adminInfo");
    navigate("/admin", { replace: true });
  }, [navigate]);

  const handleAuthError = useCallback(
    (data) => {
      if (data?.code === "SUBSCRIPTION_EXPIRED" ||
          data?.code === "SUBSCRIPTION_REQUIRED") {
        sessionStorage.removeItem("adminToken");
        navigate(`/subscription/${salonSlug}`, {
          replace: true,
        });
        return true;
      }

      if (data?.code === "INVALID_TOKEN" ||
          data?.message === "Please login first.") {
        logout();
        return true;
      }

      return false;
    },
    [logout, navigate, salonSlug]
  );

  const fetchBookings = useCallback(async () => {
    if (!token) {
      logout();
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/bookings`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (handleAuthError(data)) return;

      if (!response.ok) {
        throw new Error(data.message || "Unable to load bookings.");
      }

      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [token, logout, handleAuthError]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleStatusChange = async (bookingId, status) => {
    try {
      const response = await fetch(
        `${API_URL}/api/admin/bookings/${bookingId}/status`,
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

      if (handleAuthError(data)) return;

      if (!response.ok) {
        throw new Error(data.message || "Status update failed.");
      }

      setBookings((previous) =>
        previous.map((booking) =>
          booking._id === bookingId
            ? { ...booking, status }
            : booking
        )
      );

      setSelectedBooking((previous) =>
        previous && previous._id === bookingId
          ? { ...previous, status }
          : previous
      );
    } catch (err) {
      alert(err.message || "Unable to update status.");
    }
  };

  const handleWhatsAppMessage = (booking) => {
    const phone = String(booking.phone || "").replace(/\D/g, "");

    if (!phone) {
      alert("Customer phone number is not available.");
      return;
    }

    if (phone.length !== 10 && phone.length !== 12) {
      alert("Please check the customer's phone number.");
      return;
    }

    const whatsappNumber =
      phone.length === 10 ? `91${phone}` : phone;

    const isCancelled = booking.status === "Cancelled";

    const message = isCancelled
      ? `Hello ${booking.name || "Customer"}!

We regret to inform you that your appointment at ${salonName} has been CANCELLED.

Appointment Details:
Service: ${booking.service || "Salon Service"}
Date: ${booking.date || "As booked"}
Time: ${booking.time || "As booked"}

We sincerely apologize for the inconvenience.

You can choose another date and time according to your convenience. Please let us know your preferred date and time, and we will be happy to assist you with a new appointment.

Thank you for understanding.
${salonName}`
      : `Hello ${booking.name || "Customer"}!

Your appointment at ${salonName} has been CONFIRMED.

Appointment Details:
Service: ${booking.service || "Salon Service"}
Date: ${booking.date || "As booked"}
Time: ${booking.time || "As booked"}

Thank you for choosing ${salonName}.
We look forward to welcoming you!`;

    const whatsappUrl =
      `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  const filteredBookings = bookings.filter((booking) => {
    const searchText = search.toLowerCase().trim();

    const matchesSearch =
      (booking.name || "").toLowerCase().includes(searchText) ||
      (booking.phone || "").toLowerCase().includes(searchText) ||
      (booking.service || "").toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "All" || booking.status === statusFilter;

    const matchesDate =
      !dateFilter || booking.date === dateFilter;

    return matchesSearch && matchesStatus && matchesDate;
  });

  const pending = bookings.filter(
    (booking) => booking.status === "Pending"
  ).length;

  const confirmed = bookings.filter(
    (booking) => booking.status === "Confirmed"
  ).length;

  const cancelled = bookings.filter(
    (booking) => booking.status === "Cancelled"
  ).length;

  const renderWhatsAppButton = (booking) => {
    if (!["Confirmed", "Cancelled"].includes(booking.status)) {
      return null;
    }

    return (
      <button
        type="button"
        className="booking-whatsapp-btn"
        onClick={() => handleWhatsAppMessage(booking)}
      >
        {booking.status === "Cancelled"
          ? "WhatsApp Cancellation"
          : "WhatsApp Confirmation"}
      </button>
    );
  };

  return (
    <main className="admin-dashboard">
      <header className="dashboard-header">
        <div>
          <p className="dashboard-brand">{salonName}</p>
          <h1>Admin Dashboard</h1>
          <p>Welcome, {adminInfo.name || "Salon Admin"}</p>
          <small>Role: {adminInfo.role || "owner"}</small>
        </div>

        <button className="dashboard-logout" onClick={logout}>
          Logout
        </button>
      </header>

      <section className="dashboard-content">
        <div className="dashboard-section-heading">
          <div>
            <h2>Booking Overview</h2>
            <p>Manage your salon appointments.</p>
          </div>

          <button
            className="dashboard-refresh"
            onClick={fetchBookings}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="dashboard-stats">
          <div className="dashboard-stat">
            <span>Total Bookings</span>
            <h2>{bookings.length}</h2>
          </div>

          <div className="dashboard-stat">
            <span>Pending</span>
            <h2>{pending}</h2>
          </div>

          <div className="dashboard-stat">
            <span>Confirmed</span>
            <h2>{confirmed}</h2>
          </div>

          <div className="dashboard-stat">
            <span>Cancelled</span>
            <h2>{cancelled}</h2>
          </div>
        </div>

        <section className="booking-table-section">
          <h2>All Appointments</h2>

          <div className="booking-toolbar">
            <input
              className="booking-search"
              type="search"
              placeholder="Search name, phone or service..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              className="booking-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            <input
              className="booking-date-filter"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />

            <button
              className="booking-clear-filter"
              onClick={() => {
                setSearch("");
                setStatusFilter("All");
                setDateFilter("");
              }}
            >
              Clear Filters
            </button>
          </div>

          <p className="booking-results">
            Showing {filteredBookings.length} of {bookings.length} bookings
          </p>

          {error && (
            <p className="admin-dashboard-error">{error}</p>
          )}

          {loading ? (
            <p className="dashboard-message">Loading bookings...</p>
          ) : filteredBookings.length === 0 ? (
            <p className="dashboard-message">
              No matching appointments found.
            </p>
          ) : (
            <div className="booking-table-wrapper">
              <table className="booking-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Service</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredBookings.map((booking) => (
                    <tr key={booking._id}>
                      <td>{booking.name}</td>
                      <td>{booking.phone}</td>
                      <td>{booking.service}</td>
                      <td>{booking.date}</td>
                      <td>{booking.time}</td>

                      <td>
                        <span
                          className={`booking-status ${(booking.status || "pending").toLowerCase()}`}
                        >
                          {booking.status}
                        </span>
                      </td>

                      <td>
                        <div className="booking-action-buttons">
                          <button
                            className="booking-view-btn"
                            onClick={() => setSelectedBooking(booking)}
                          >
                            View Details
                          </button>

                          <select
                            value={booking.status}
                            onChange={(e) =>
                              handleStatusChange(
                                booking._id,
                                e.target.value
                              )
                            }
                          >
                            <option value="Pending">Pending</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>

                          {renderWhatsAppButton(booking)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>

      {selectedBooking && (
        <div
          className="booking-modal-overlay"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            className="booking-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="booking-modal-close"
              onClick={() => setSelectedBooking(null)}
              aria-label="Close details"
            >
              &times;
            </button>

            <p className="booking-modal-brand">{salonName}</p>
            <h2>Appointment Details</h2>

            <p className="booking-modal-subtitle">
              Complete customer booking information
            </p>

            <div className="booking-detail-list">
              <div className="booking-detail-item">
                <span>Customer Name</span>
                <strong>{selectedBooking.name}</strong>
              </div>

              <div className="booking-detail-item">
                <span>Phone Number</span>
                <strong>{selectedBooking.phone}</strong>
              </div>

              <div className="booking-detail-item">
                <span>Selected Service</span>
                <strong>{selectedBooking.service}</strong>
              </div>

              <div className="booking-detail-item">
                <span>Appointment Date</span>
                <strong>{selectedBooking.date}</strong>
              </div>

              <div className="booking-detail-item">
                <span>Appointment Time</span>
                <strong>{selectedBooking.time}</strong>
              </div>

              <div className="booking-detail-item">
                <span>Booking Status</span>
                <strong>
                  <span
                    className={`booking-status ${(selectedBooking.status || "pending").toLowerCase()}`}
                  >
                    {selectedBooking.status}
                  </span>
                </strong>
              </div>

              <div className="booking-detail-item booking-detail-message">
                <span>Customer Message</span>
                <strong>
                  {selectedBooking.message?.trim()
                    ? selectedBooking.message
                    : "No additional message provided."}
                </strong>
              </div>
            </div>

            {renderWhatsAppButton(selectedBooking)}

            <button
              className="booking-modal-done"
              onClick={() => setSelectedBooking(null)}
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default AdminDashboard;
