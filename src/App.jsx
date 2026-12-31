import {
  useMemo,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useParams } from "react-router-dom";
import "./index.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const DEFAULT_SLUG = "the-blush-room";
const DEFAULT_PHONE = "919422587720";

const TIME_SLOTS = [
  "10:00 AM",
  "12:00 PM",
  "02:00 PM",
  "04:00 PM",
  "06:00 PM",
];

const defaultServices = [
  { name: "Bridal Makeup", category: "Makeup", description: "A beautiful look for your special day." },
  { name: "Party Makeup", category: "Makeup", description: "Get ready for every special occasion." },
  { name: "Hair Styling", category: "Hair", description: "Styles that express your personality." },
  { name: "Haircut", category: "Hair", description: "A fresh cut for a fresh look." },
  { name: "Hair Coloring", category: "Hair", description: "Explore a new hair colour." },
  { name: "Hair Spa", category: "Hair", description: "A relaxing hair care experience." },
  { name: "Nail Art", category: "Nails", description: "Creative details for your nails." },
  { name: "Facial", category: "Skin", description: "Enjoy a refreshing skincare session." },
  { name: "Skincare", category: "Skin", description: "Personalized care for your skin." },
];

function redirectToSubscription(salonSlug) {
  window.location.replace(
    `/subscription/${encodeURIComponent(salonSlug)}`
  );
}

function App() {
  const { slug } = useParams();
  const salonSlug = slug || DEFAULT_SLUG;

  const [salon, setSalon] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [salonError, setSalonError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

  const salonName = salon?.name || "Beauty Salon";

  const salonPhone =
    salon?.phone?.replace(/\D/g, "") ||
    (salonSlug === DEFAULT_SLUG ? DEFAULT_PHONE : "");

  const salonAddress = salon?.address || "";

  // FETCH SALON PROFILE
  useEffect(() => {
    let cancelled = false;

    const fetchSalon = async () => {
      setProfileLoading(true);
      setSalonError("");
      setSalon(null);
      setSlots([]);
      setSlotsError("");

      try {
        const response = await fetch(
          `${API_URL}/api/salons/${encodeURIComponent(salonSlug)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          if (data.code === "SUBSCRIPTION_REQUIRED") {
            redirectToSubscription(salonSlug);
            return;
          }

          throw new Error(
            data.message || "Unable to find this salon."
          );
        }

        if (!cancelled) {
          setSalon(data.salon);
        }
      } catch (err) {
        if (!cancelled) {
          setSalonError(
            err.message || "Unable to load salon information."
          );
        }
      } finally {
        if (!cancelled) {
          setProfileLoading(false);
        }
      }
    };

    fetchSalon();

    return () => {
      cancelled = true;
    };
  }, [salonSlug]);

  // FILTER SERVICES
  const filteredServices = useMemo(() => {
    return defaultServices.filter((service) => {
      const matchesSearch = service.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        category === "All" || service.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [search, category]);

  // FETCH AVAILABLE SLOTS
  const fetchAvailableSlots = useCallback(
    async (selectedDate) => {
      if (!selectedDate || !salon) {
        setSlots([]);
        return;
      }

      try {
        setSlotsLoading(true);
        setSlotsError("");

        const response = await fetch(
          `${API_URL}/api/salons/${encodeURIComponent(
            salonSlug
          )}/bookings/availability?date=${encodeURIComponent(
            selectedDate
          )}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          if (data.code === "SUBSCRIPTION_REQUIRED") {
            redirectToSubscription(salonSlug);
            return;
          }

          throw new Error(
            data.message || "Unable to load available slots."
          );
        }

        setSlots(data.slots || []);

        setForm((previous) => {
          const selectedSlot = (data.slots || []).find(
            (slot) => slot.time === previous.time
          );

          if (selectedSlot && !selectedSlot.available) {
            return { ...previous, time: "" };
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
    },
    [salon, salonSlug]
  );

  // FETCH SLOTS WHEN DATE OR SALON CHANGES
  useEffect(() => {
    if (form.date && salon) {
      fetchAvailableSlots(form.date);
    } else {
      setSlots([]);
      setSlotsError("");
    }
  }, [form.date, salon, fetchAvailableSlots]);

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

  // SAVE BOOKING
  const handleBooking = async (event) => {
    event.preventDefault();
    setError("");

    if (!salon) {
      setError("Salon information is unavailable.");
      return;
    }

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

      const response = await fetch(
        `${API_URL}/api/salons/${encodeURIComponent(
          salonSlug
        )}/bookings`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      const data = await response.json();

      if (data.code === "SUBSCRIPTION_REQUIRED") {
        redirectToSubscription(salonSlug);
        return;
      }

      if (response.status === 409 && data.slotFull) {
        setError(
          data.message ||
            "This time slot is fully booked. Please select another time."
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

  // LOADING SCREEN
  if (profileLoading) {
    return (
      <main className="booking-success">
        <h2>Loading Salon...</h2>
        <p>Please wait while we load the salon details.</p>
      </main>
    );
  }

  // SALON NOT FOUND
  if (salonError || !salon) {
    return (
      <main className="booking-success">
        <h2>Salon Unavailable</h2>
        <p>{salonError || "This salon could not be found."}</p>
        <a className="primary-button" href="/">
          Go to Home
        </a>
      </main>
    );
  }

  return (
    <>
      <header className="site-header">
        <a className="logo" href="#home">
          {salonName.toUpperCase()} <span>.</span>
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
        <section className="hero" id="home">
          <div className="hero-content">
            <p className="eyebrow">
              WELCOME TO {salonName.toUpperCase()}
            </p>

            <h1>
              Your Beauty,
              <br />
              Your Signature.
            </h1>

            <p>
              Discover beauty, confidence and a little time just
              for yourself. Your personal beauty experience starts here.
            </p>

            <a className="primary-button" href="#services">
              Explore Services
            </a>
          </div>

          <div className="hero-image">
            <img
              src="/images/homepage.avif"
              alt={`${salonName} beauty salon`}
            />
          </div>
        </section>

        <section className="about-section" id="about">
          <div className="about-image">
            <img
              src="/images/salon interior.jpg"
              alt={`${salonName} interior`}
            />
          </div>

          <div className="about-content">
            <p className="eyebrow">ABOUT US</p>

            <h2>A little beauty, a lot of confidence.</h2>

            <p>
              Welcome to {salonName}, a place where beauty meets
              creativity. We believe everyone deserves to feel
              confident and comfortable in their own style.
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
                  <p className="service-category">
                    {service.category}
                  </p>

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

        <section className="booking-section" id="booking">
          <div className="section-heading">
            <p className="eyebrow">YOUR BEAUTY TIME</p>
            <h2>Book an Appointment</h2>

            <p>
              Fill in your details to request an appointment at {salonName}.
            </p>
          </div>

          {submitted ? (
            <div className="booking-success">
              <h3>Thank you, {form.name}!</h3>

              <p>
                Your appointment request at {salonName} has been
                successfully submitted. Your booking details have
                been saved. The salon will contact you for confirmation.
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
                maxLength={80}
                required
              />

              <input
                name="phone"
                type="tel"
                placeholder="Mobile Number"
                value={form.phone}
                onChange={updateForm}
                maxLength={10}
                required
              />

              <select
                name="service"
                value={form.service}
                onChange={updateForm}
                required
              >
                <option value="">Select a Service</option>

                {defaultServices.map((service) => (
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
                  <p className="slot-error">{slotsError}</p>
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
                maxLength={500}
              />

              {error && (
                <div
                  className="booking-error"
                  role="alert"
                  aria-live="polite"
                >
                  <strong>Appointment issue</strong>
                  <p>{error}</p>
                  <p>
                    Please choose another date or time if needed.
                  </p>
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

        <section className="contact-section" id="contact">
          <p className="eyebrow">COME SAY HELLO</p>
          <h2>Let's make time for you.</h2>

          <p>
            Have questions about our services? Get in touch with us.
          </p>

          {salonAddress && (
            <p className="salon-address">
              <strong>Address:</strong> {salonAddress}
            </p>
          )}

          <div className="salon-hours">
            <h3>Opening Hours</h3>

            <div className="hours-row">
              <span>Monday – Sunday</span>
              <strong>10:00 AM – 8:00 PM</strong>
            </div>

            <p>We look forward to welcoming you!</p>
          </div>

          <div className="contact-actions">
            {salonPhone && (
              <>
                <a
                  className="primary-button"
                  href={`tel:+${salonPhone}`}
                >
                  Call Now
                </a>

                <a
                  className="primary-button"
                  href={`https://wa.me/${salonPhone}`}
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

      <footer className="site-footer">
        <a className="logo" href="#home">
          {salonName.toUpperCase()} <span>.</span>
        </a>

        <p>Your Beauty, Your Signature.</p>

        <p>
          © {new Date().getFullYear()} {salonName}. All rights reserved.
        </p>
      </footer>

      {salonPhone && (
        <a
          className="floating-contact"
          href={`https://wa.me/${salonPhone}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`WhatsApp ${salonName}`}
        >
          WhatsApp
        </a>
      )}
    </>
  );
}

export default App;