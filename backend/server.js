
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

const Booking = require("./Booking");
const adminRoutes = require("./adminRoutes");

const app = express();

app.use(cors());
app.use(express.json());

// Admin Routes
app.use("/api/admin", adminRoutes);

// MongoDB Connection
if (!process.env.MONGO_URI) {
  console.error("ERROR: MONGO_URI is missing from backend/.env");
} else {
  mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
      console.log("MongoDB Connected Successfully!");
    })
    .catch((error) => {
      console.error("MongoDB Error:", error.message);
    });
}

// Available Appointment Time Slots
const TIME_SLOTS = [
  "10:00 AM",
  "12:00 PM",
  "02:00 PM",
  "04:00 PM",
  "06:00 PM",
];

// Home Test Route
app.get("/", (req, res) => {
  res.send("The Blush Room Backend is Running!");
});

// Temporary Test API
app.get("/test-api", (req, res) => {
  res.json({
    success: true,
    message: "New API code is running!",
  });
});

// Get Available Slots for Selected Date
app.get("/api/bookings/availability", async (req, res) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Please select an appointment date.",
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: "Database is not connected.",
      });
    }

    const cleanDate = String(date).trim();

    const bookings = await Booking.aggregate([
      {
        $match: {
          date: cleanDate,
          status: { $in: ["Pending", "Confirmed"] },
          time: { $in: TIME_SLOTS },
        },
      },
      {
        $group: {
          _id: "$time",
          count: { $sum: 1 },
        },
      },
    ]);

    const bookingCounts = {};

    bookings.forEach((booking) => {
      bookingCounts[booking._id] = booking.count;
    });

    const slots = TIME_SLOTS.map((time) => {
      const booked = bookingCounts[time] || 0;

      return {
        time,
        booked,
        remaining: Math.max(0, 5 - booked),
        available: booked < 5,
      };
    });

    return res.status(200).json({
      success: true,
      date: cleanDate,
      slots,
    });
  } catch (error) {
    console.error("Availability Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to check available slots.",
    });
  }
});

// Create Booking with 5 Appointment Limit
app.post("/api/bookings", async (req, res) => {
  try {
    const { name, phone, service, date, time, message } = req.body;

    // Required Fields Validation
    if (!name || !phone || !service || !date || !time) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields.",
      });
    }

    // Phone Validation
    if (!/^[6-9]\d{9}$/.test(String(phone).trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit Indian mobile number.",
      });
    }

    // Database Connection Check
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: "Database is not connected. Please try again later.",
      });
    }

    const cleanDate = String(date).trim();
    const cleanTime = String(time).trim();

    // Validate Time Slot
    if (!TIME_SLOTS.includes(cleanTime)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid appointment time.",
      });
    }

    // Count Active Bookings
    const existingBookings = await Booking.countDocuments({
      date: cleanDate,
      time: cleanTime,
      status: { $in: ["Pending", "Confirmed"] },
    });

    // Maximum 5 Bookings
    if (existingBookings >= 5) {
      return res.status(409).json({
        success: false,
        slotFull: true,
        message:
          "Sorry! This time slot is fully booked. Please select another date or time for your appointment. Thank you for choosing THE BLUSH ROOM.",
      });
    }

    // Save Booking
    const booking = await Booking.create({
      name: String(name).trim(),
      phone: String(phone).trim(),
      service: String(service).trim(),
      date: cleanDate,
      time: cleanTime,
      message: message ? String(message).trim() : "",
    });

    return res.status(201).json({
      success: true,
      message: "Appointment request submitted successfully!",
      booking,
    });
  } catch (error) {
    console.error("Booking Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to save booking. Please try again.",
    });
  }
});

// Start Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
