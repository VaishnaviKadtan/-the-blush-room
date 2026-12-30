import { useMemo, useState, useEffect } from "react";
import "./index.css";

// SALON CONTACT SETTINGS
const SALON_PHONE = "919422587720";
const phoneConfigured = /^\d{12}$/.test(SALON_PHONE);

// PRODUCTION BACKEND URL
const API_URL = "https://the-blush-room.onrender.com";

const TIME_SLOTS = [
  "10:00 AM",
  "12:00 PM",
  "02:00 PM",
  "04:00 PM",
  "06:00 PM",
];

const services = [
  {
    name: "Bridal Makeup",
    category: "Makeup",
    description: "A beautiful look for your special day.",
  },
  {
    name: "Party Makeup",
    category: "Makeup",
    description: "Get ready for every special occasion.",
  },
  {
    name: "Hair Styling",
    category: "Hair",
    description: "Styles that express your personality.",
  },
  {
    name: "Haircut",
    category: "Hair",
    description: "A fresh cut for a fresh look.",
  },
  {
    name: "Hair Coloring",
    category: "Hair",
    description: "Explore a new hair colour.",
  },
  {
    name: "Hair Spa",
    category: "Hair",
    description: "A relaxing hair care experience.",
  },
  {
    name: "Nail Art",
    category: "Nails",
    description: "Creative details for your nails.",
  },
  {
    name: "Facial",
    category: "Skin",
    description: "Enjoy a refreshing skincare session.",
  },
  {
    name: "Skincare",
    category: "Skin",
    description: "Personalized care for your skin.",
  },
];

function App() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // SLOT AVAILABILITY STATES
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    service: "",
    date: "",
    time: "",
    message: "",
  });

  // FILTER SERVICES
  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesSearch = service.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        category === "All" || service.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [search, category]);

  // FETCH AVAILABLE SLOTS
  const fetchAvailableSlots = async (selectedDate) => {
    if (!selectedDate) {
      setSlots([]);
      return;
    }

    try {
      setSlotsLoading(true);
      setSlotsError("");

      const response = await fetch(
        `${API_URL}/api/bookings/availability?date=${encodeURIComponent(
          selectedDate
        )}`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load available slots."
        );
      }

      setSlots(data.slots || []);

      // Reset selected time if it has become full
      setForm((previous) => {
        const selectedSlot = (data.slots || []).find(
          (slot) => slot.time === previous.time
        );

        if (selectedSlot && !selectedSlot.available) {
          return {
            ...previous,
            time: "",
          };
        }

        return previous;
      });
    } catch (err) {
      setSlots([]);
      setSlotsError(
        err.message || "Unable to load available slots."
      );
    } finally {
      setSlotsLoading(false);
    }
  };

  // FETCH SLOTS WHEN DATE CHANGES
  useEffect(() => {
    if (form.date) {
      fetchAvailableSlots(form.date);
    } else {
      setSlots([]);
      setSlotsError("");
    }
  }, [form.date]);

  // UPDATE FORM
  const updateForm = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "date" ? { time: "" } : {}),
    }));

    setError("");
  };

  // SAVE BOOKING TO MONGODB
  const handleBooking = async (event) => {
    event.preventDefault();
    setError("");

    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (!form.date || !form.time) {
      setError("Please select an appointment date and time.");
      return;
    }

    const selectedSlot = slots.find(
      (slot) => slot.time === form.time
    );

    if (!selectedSlot || !selectedSlot.available) {
      setError(
        "This time slot is not available. Please select another time."
      );
      await fetchAvailableSlots(form.date);
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (response.status === 409 && data.slotFull) {
        setError(
          data.message ||
            "Sorry! This time slot is fully booked. Please select another date or time."
        );

        await fetchAvailableSlots(form.date);
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Booking failed. Please try again."
        );
      }

      setSubmitted(true);
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // RESET BOOKING FORM
  const resetBooking = () => {
    setSubmitted(false);
    setError("");
    setSlots([]);
    setSlotsError("");

    setForm({
      name: "",
      phone: "",
      service: "",
      date: "",
      time: "",
      message: "",
    });
  };

  return (
    <>
      {/* HEADER */}
      <header className="site-header">
        <a className="logo" href="#home">
          THE BLUSH <span>ROOM.</span>
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#services">Services</a>
          <a href="#booking">Book Now</a>
          <a href="#contact">Contact</a>
        </nav>

        <a className="header-button" href="#booking">
          Book Appointment
        </a>
      </header>

      <main>
        {/* HERO SECTION */}
        <section className="hero" id="home">
          <div className="hero-content">
            <p className="eyebrow">WELCOME TO THE BLUSH ROOM</p>

            <h1>
              Your Beauty,
              <br />
              Your Signature.
            </h1>

            <p>
              Discover beauty, confidence and a little time just for yourself.
              Your personal beauty experience starts here.
            </p>

            <a className="primary-button" href="#services">
              Explore Services
            </a>
          </div>

          <div className="hero-image">
            <img
              src="/images/homepage.avif"
              alt="The Blush Room beauty salon"
            />
          </div>
        </section>

        {/* ABOUT SECTION */}
        <section className="about-section" id="about">
          <div className="about-image">
            <img
              src="/images/salon interior.jpg"
              alt="Beauty salon interior"
            />
          </div>

          <div className="about-content">
            <p className="eyebrow">ABOUT US</p>

            <h2>A little beauty, a lot of confidence.</h2>

            <p>
              Welcome to The Blush Room, a place where beauty meets creativity.
              We believe every person deserves to feel confident and
              comfortable in their own style.
            </p>

            <p>
              From makeup and hair styling to nail art and skincare,
              explore services designed to make your moments special.
            </p>

            <a className="text-link" href="#services">
              Discover Our Services →
            </a>
          </div>
        </section>

        {/* SERVICES SECTION */}
        <section className="services-section" id="services">
          <div className="section-heading">
            <p className="eyebrow">WHAT WE OFFER</p>

            <h2>Our Beauty Services</h2>

            <p>
              Find the right service for your next beauty experience.
            </p>
          </div>

          <div className="service-filters">
            <input
              type="search"
              placeholder="Search a service..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            {["All", "Makeup", "Hair", "Nails", "Skin"].map((item) => (
              <button
                key={item}
                className={category === item ? "filter active" : "filter"}
                onClick={() => setCategory(item)}
                type="button"
              >
                {item}
              </button>
            ))}
          </div>

          <div className="services-grid">
            {filteredServices.map((service, index) => (
              <article
                className="service-card text-only-card"
                key={service.name}
              >
                <div className="service-number">
                  {String(index + 1).padStart(2, "0")}
                </div>

                <div className="service-info">
                  <p className="service-category">{service.category}</p>

                  <h3>{service.name}</h3>

                  <p>{service.description}</p>

                  <span className="service-price">
                    Price on Request
                  </span>

                  <a
                    href="#booking"
                    className="text-link"
                    onClick={() =>
                      setForm((previous) => ({
                        ...previous,
                        service: service.name,
                      }))
                    }
                  >
                    Book This Service →
                  </a>
                </div>
              </article>
            ))}
          </div>

          {filteredServices.length === 0 && (
            <p className="no-results">
              No services found. Try another search.
            </p>
          )}
        </section>

        {/* BOOKING SECTION */}
        <section className="booking-section" id="booking">
          <div className="section-heading">
            <p className="eyebrow">YOUR BEAUTY TIME</p>

            <h2>Book an Appointment</h2>

            <p>
              Fill in your details to request an appointment.
            </p>
          </div>

          {submitted ? (
            <div className="booking-success">
              <h3>Thank you, {form.name}!</h3>

              <p>
                Your appointment request has been successfully submitted.
                Your booking details have been saved.
                The salon will contact you for confirmation.
              </p>

              <button
                className="primary-button"
                onClick={resetBooking}
                type="button"
              >
                Book Another Appointment
              </button>
            </div>
          ) : (
            <form className="booking-form" onSubmit={handleBooking}>
              <input
                name="name"
                type="text"
                placeholder="Your Name"
                value={form.name}
                onChange={updateForm}
                required
              />

              <input
                name="phone"
                type="tel"
                placeholder="Mobile Number"
                value={form.phone}
                onChange={updateForm}
                maxLength="10"
                required
              />

              <select
                name="service"
                value={form.service}
                onChange={updateForm}
                required
              >
                <option value="">Select a Service</option>

                {services.map((service) => (
                  <option key={service.name} value={service.name}>
                    {service.name}
                  </option>
                ))}
              </select>

              <input
                name="date"
                type="date"
                value={form.date}
                onChange={updateForm}
                min={new Date().toLocaleDateString("en-CA")}
                required
              />

              {/* AVAILABLE TIME SLOTS */}
              <div className="slot-selection">
                <label htmlFor="appointment-time">
                  Select Appointment Time
                </label>

                {!form.date && (
                  <p className="slot-info">
                    Please select a date first to see available time slots.
                  </p>
                )}

                {form.date && slotsLoading && (
                  <p className="slot-info">
                    Checking available time slots...
                  </p>
                )}

                {form.date && slotsError && (
                  <p className="slot-error">
                    {slotsError}
                  </p>
                )}

                {form.date &&
                  !slotsLoading &&
                  !slotsError &&
                  slots.length > 0 && (
                    <div className="available-slots">
                      {TIME_SLOTS.map((time) => {
                        const slot = slots.find(
                          (item) => item.time === time
                        );

                        if (!slot) return null;

                        return (
                          <button
                            key={time}
                            type="button"
                            disabled={!slot.available}
                            className={[
                              "slot-button",
                              form.time === time ? "selected" : "",
                              !slot.available ? "full" : "",
                            ].join(" ")}
                            onClick={() => {
                              setForm((previous) => ({
                                ...previous,
                                time,
                              }));
                              setError("");
                            }}
                          >
                            <strong>{time}</strong>

                            <span>
                              {slot.available
                                ? `${slot.remaining} slots available`
                                : "Fully Booked"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                <input
                  id="appointment-time"
                  type="hidden"
                  name="time"
                  value={form.time}
                  required
                />
              </div>

              <textarea
                name="message"
                placeholder="Additional Message (Optional)"
                value={form.message}
                onChange={updateForm}
                rows="4"
              />

              {/* ERROR MESSAGE */}
              {error && (
                <div
                  className="booking-error"
                  role="alert"
                  aria-live="polite"
                >
                  <strong>Appointment slot unavailable</strong>
                  <p>{error}</p>
                  <p>Please choose another date or time.</p>
                </div>
              )}

              <button
                type="submit"
                className="primary-button"
                disabled={
                  loading ||
                  slotsLoading ||
                  !form.date ||
                  !form.time ||
                  slotsError !== ""
                }
              >
                {loading ? "Submitting..." : "Request Appointment"}
              </button>
            </form>
          )}
        </section>

        {/* CONTACT SECTION */}
        <section className="contact-section" id="contact">
          <p className="eyebrow">COME SAY HELLO</p>

          <h2>Let's make time for you.</h2>

          <p>
            Have questions about our services? Get in touch with us.
          </p>

          <div className="salon-hours">
            <h3>Opening Hours</h3>

            <div className="hours-row">
              <span>Monday – Sunday</span>
              <strong>10:00 AM – 8:00 PM</strong>
            </div>

            <p>We look forward to welcoming you!</p>
          </div>

          <div className="contact-actions">
            {phoneConfigured && (
              <>
                <a
                  className="primary-button"
                  href={`tel:+${SALON_PHONE}`}
                >
                  Call Now
                </a>

                <a
                  className="primary-button"
                  href={`https://wa.me/${SALON_PHONE}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp Us
                </a>
              </>
            )}
          </div>

          <a className="primary-button" href="#booking">
            Book Appointment
          </a>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="site-footer">
        <a className="logo" href="#home">
          THE BLUSH <span>ROOM.</span>
        </a>

        <p>Your Beauty, Your Signature.</p>

        <p>
          © {new Date().getFullYear()} The Blush Room. All rights reserved.
        </p>
      </footer>

      {/* FLOATING WHATSAPP BUTTON */}
      {phoneConfigured && (
        <a
          className="floating-contact"
          href={`https://wa.me/${SALON_PHONE}`}
          target="_blank"
          rel="noreferrer"
          aria-label="WhatsApp contact"
        >
          WhatsApp
        </a>
      )}
    </>
  );
}

export default App;