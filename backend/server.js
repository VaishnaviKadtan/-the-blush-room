
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

// ========================================
// MODELS
// ========================================

const Booking = require("./Booking");
const Salon = require("./Salon");

// ========================================
// ROUTES
// ========================================

const adminRoutes = require("./adminRoutes");
const subscriptionRoutes = require("./subscriptionRoutes");
const superAdminRoutes = require("./superAdminRoutes");
const salonRegistrationRoutes = require("./salonRegistrationRoutes");

console.log("SUPER ADMIN ROUTES LOADED:", typeof superAdminRoutes);
console.log("SALON REGISTRATION ROUTES LOADED:", typeof salonRegistrationRoutes);

const app = express();

// ========================================
// MIDDLEWARE
// ========================================

app.use(cors());
app.use(express.json({ limit: "10kb" }));

// ========================================
// BASIC ROUTES
// ========================================

app.get("/", (req, res) => {
  res.send("The Blush Room Multi-Salon Backend is Running!");
});

app.get("/test-api", (req, res) => {
  res.json({
    success: true,
    message: "Multi-salon API is running!",
  });
});

// ========================================
// API ROUTES
// ========================================

app.use("/api/admin", adminRoutes);
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/super-admin", superAdminRoutes);

// NEW SALON REGISTRATION
app.use("/api/salons", salonRegistrationRoutes);

console.log("SUPER ADMIN ROUTE MOUNTED");
console.log("SALON REGISTRATION ROUTE MOUNTED");

// ========================================
// SUPER ADMIN DEBUG ROUTE
// ========================================

app.get("/debug-super-admin", (req, res) => {
  res.json({
    success: true,
    currentDirectory: __dirname,
    routerType: typeof superAdminRoutes,
    registeredRoutes: superAdminRoutes.stack
      .filter((layer) => layer.route)
      .map((layer) => ({
        path: layer.route.path,
        methods: layer.route.methods,
      })),
  });
});

// ========================================
// DATABASE CONNECTION
// ========================================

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

// ========================================
// AUTOMATIC SUBSCRIPTION EXPIRY
// ========================================

let expiryInterval = null;

async function expireSubscriptions() {
  try {
    if (mongoose.connection.readyState !== 1) return;

    const now = new Date();

    const expiredTrials = await Salon.updateMany(
      {
        status: "active",
        "subscription.status": "trial",
        trialUsed: true,
        trialEndDate: { $lte: now },
      },
      {
        $set: {
          "subscription.status": "expired",
        },
      }
    );

    const expiredPaid = await Salon.updateMany(
      {
        status: "active",
        "subscription.status": "active",
        "subscription.endDate": { $lte: now },
      },
      {
        $set: {
          "subscription.status": "expired",
        },
      }
    );

    const totalExpired =
      expiredTrials.modifiedCount +
      expiredPaid.modifiedCount;

    if (totalExpired > 0) {
      console.log(
        `Subscription Scheduler: ${totalExpired} salon(s) expired.`
      );
    }
  } catch (error) {
    console.error(
      "Subscription Scheduler Error:",
      error.message
    );
  }
}

mongoose.connection.once("connected", () => {
  console.log("Subscription expiry scheduler started.");

  expireSubscriptions();

  if (!expiryInterval) {
    expiryInterval = setInterval(
      expireSubscriptions,
      60 * 1000
    );
  }
});

mongoose.connection.on("disconnected", () => {
  if (expiryInterval) {
    clearInterval(expiryInterval);
    expiryInterval = null;
  }

  console.log(
    "Subscription scheduler paused: database disconnected."
  );
});

// ========================================
// APPOINTMENT SETTINGS
// ========================================

const TIME_SLOTS = [
  "10:00 AM",
  "12:00 PM",
  "02:00 PM",
  "04:00 PM",
  "06:00 PM",
];

const MAX_BOOKINGS_PER_SLOT = 5;

// ========================================
// SUBSCRIPTION ACCESS VALIDATION
// ========================================

async function getSalonAccess(slug) {
  const salon = await Salon.findOne({
    slug: String(slug).trim().toLowerCase(),
  });

  if (!salon) {
    return {
      available: false,
      reason: "NOT_FOUND",
    };
  }

  if (salon.status !== "active") {
    return {
      available: false,
      reason: "UNAVAILABLE",
    };
  }

  const subscription = salon.subscription;

  if (!subscription) {
    return {
      available: false,
      reason: "SUBSCRIPTION_REQUIRED",
    };
  }

  const now = new Date();

  if (subscription.status === "trial") {
    if (
      salon.trialUsed !== true ||
      !salon.trialEndDate ||
      now >= new Date(salon.trialEndDate)
    ) {
      subscription.status = "expired";
      await salon.save();

      return {
        available: false,
        reason: "SUBSCRIPTION_REQUIRED",
      };
    }

    return {
      available: true,
      salon,
    };
  }

  if (subscription.status === "active") {
    if (
      !subscription.endDate ||
      now >= new Date(subscription.endDate)
    ) {
      subscription.status = "expired";
      await salon.save();

      return {
        available: false,
        reason: "SUBSCRIPTION_REQUIRED",
      };
    }

    return {
      available: true,
      salon,
    };
  }

  return {
    available: false,
    reason: "SUBSCRIPTION_REQUIRED",
  };
}

// ========================================
// ACCESS ERROR
// ========================================

function sendSalonAccessError(res, access) {
  if (access.reason === "SUBSCRIPTION_REQUIRED") {
    return res.status(403).json({
      success: false,
      code: "SUBSCRIPTION_REQUIRED",
      message:
        "Your salon subscription has expired. Please choose a subscription plan.",
    });
  }

  if (access.reason === "NOT_FOUND") {
    return res.status(404).json({
      success: false,
      code: "SALON_NOT_FOUND",
      message: "Salon not found.",
    });
  }

  return res.status(404).json({
    success: false,
    code: "SALON_UNAVAILABLE",
    message: "Salon is currently unavailable.",
  });
}

// ========================================
// BOOKING VALIDATION
// ========================================

function validateBooking(body) {
  const { name, phone, service, date, time } = body;

  if (!name || !phone || !service || !date || !time) {
    return "Please fill all required fields.";
  }

  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.trim().length > 80
  ) {
    return "Please enter a valid customer name.";
  }

  if (!/^[6-9]\d{9}$/.test(String(phone).trim())) {
    return "Please enter a valid 10-digit Indian mobile number.";
  }

  if (
    typeof service !== "string" ||
    service.trim().length < 2 ||
    service.trim().length > 100
  ) {
    return "Please select a valid salon service.";
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date).trim())) {
    return "Please select a valid appointment date.";
  }

  if (!TIME_SLOTS.includes(String(time).trim())) {
    return "Please select a valid appointment time.";
  }

  if (
    body.message !== undefined &&
    typeof body.message !== "string"
  ) {
    return "Invalid booking message.";
  }

  if (body.message && body.message.length > 500) {
    return "Booking message must be under 500 characters.";
  }

  return null;
}

// ========================================
// GET BOOKING AVAILABILITY
// ========================================

async function getAvailability(req, res, salon) {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Please select an appointment date.",
      });
    }

    const cleanDate = String(date).trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment date.",
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: "Database is not connected.",
      });
    }

    const bookings = await Booking.aggregate([
      {
        $match: {
          salonId: salon._id,
          date: cleanDate,
          status: {
            $in: ["Pending", "Confirmed"],
          },
          time: {
            $in: TIME_SLOTS,
          },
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
        remaining: Math.max(
          0,
          MAX_BOOKINGS_PER_SLOT - booked
        ),
        available: booked < MAX_BOOKINGS_PER_SLOT,
      };
    });

    return res.status(200).json({
      success: true,
      salon: salon.name,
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
}

// ========================================
// CREATE BOOKING
// ========================================

async function createBooking(req, res, salon) {
  try {
    const validationError = validateBooking(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: "Database is not connected.",
      });
    }

    const {
      name,
      phone,
      service,
      date,
      time,
      message,
    } = req.body;

    const cleanDate = String(date).trim();
    const cleanTime = String(time).trim();

    const existingBookings = await Booking.countDocuments({
      salonId: salon._id,
      date: cleanDate,
      time: cleanTime,
      status: {
        $in: ["Pending", "Confirmed"],
      },
    });

    if (existingBookings >= MAX_BOOKINGS_PER_SLOT) {
      return res.status(409).json({
        success: false,
        slotFull: true,
        message:
          `Sorry! This time slot at ${salon.name} is fully booked. Please select another date or time.`,
      });
    }

    const booking = await Booking.create({
      salonId: salon._id,
      name: name.trim(),
      phone: String(phone).trim(),
      service: service.trim(),
      date: cleanDate,
      time: cleanTime,
      message: message ? message.trim() : "",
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
}

// ========================================
// PUBLIC SALON PROFILE
// ========================================

app.get("/api/salons/:slug", async (req, res) => {
  try {
    const access = await getSalonAccess(req.params.slug);

    if (!access.available) {
      return sendSalonAccessError(res, access);
    }

    const salon = access.salon;

    return res.json({
      success: true,
      salon: {
        id: salon._id,
        name: salon.name,
        slug: salon.slug,
        phone: salon.phone,
        address: salon.address,
      },
    });
  } catch (error) {
    console.error("Salon Profile Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load salon profile.",
    });
  }
});

// ========================================
// SALON AVAILABILITY
// ========================================

app.get(
  "/api/salons/:slug/bookings/availability",
  async (req, res) => {
    try {
      const access = await getSalonAccess(req.params.slug);

      if (!access.available) {
        return sendSalonAccessError(res, access);
      }

      return getAvailability(req, res, access.salon);
    } catch (error) {
      console.error("Salon Availability Error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to check availability.",
      });
    }
  }
);

// ========================================
// SALON BOOKING
// ========================================

app.post(
  "/api/salons/:slug/bookings",
  async (req, res) => {
    try {
      const access = await getSalonAccess(req.params.slug);

      if (!access.available) {
        return sendSalonAccessError(res, access);
      }

      return createBooking(req, res, access.salon);
    } catch (error) {
      console.error("Salon Booking Error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to process booking.",
      });
    }
  }
);

// ========================================
// LEGACY AVAILABILITY
// ========================================

app.get("/api/bookings/availability", async (req, res) => {
  try {
    const access = await getSalonAccess("the-blush-room");

    if (!access.available) {
      return sendSalonAccessError(res, access);
    }

    return getAvailability(req, res, access.salon);
  } catch (error) {
    console.error("Legacy Availability Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to check available slots.",
    });
  }
});

// ========================================
// LEGACY BOOKING
// ========================================

app.post("/api/bookings", async (req, res) => {
  try {
    const access = await getSalonAccess("the-blush-room");

    if (!access.available) {
      return sendSalonAccessError(res, access);
    }

    return createBooking(req, res, access.salon);
  } catch (error) {
    console.error("Legacy Booking Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to save booking.",
    });
  }
});

// ========================================
// SERVER START
// ========================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
