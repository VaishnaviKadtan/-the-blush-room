const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Admin = require("./Admin");
const Booking = require("./Booking");
const Salon = require("./Salon");

const router = express.Router();

// ==============================
// CHECK AND UPDATE SUBSCRIPTION
// ==============================

async function checkSalonSubscription(salon) {
  if (!salon || salon.status !== "active") {
    return false;
  }

  const subscription = salon.subscription;

  if (!subscription) {
    return false;
  }

  const now = new Date();

  if (subscription.status === "trial") {
    const trialEnd = salon.trialEndDate;

    if (!salon.trialUsed || !trialEnd) {
      subscription.status = "expired";
      await salon.save();
      return false;
    }

    if (now >= new Date(trialEnd)) {
      subscription.status = "expired";
      await salon.save();
      return false;
    }

    return true;
  }

  if (subscription.status === "active") {
    if (!subscription.endDate || now >= new Date(subscription.endDate)) {
      subscription.status = "expired";
      await salon.save();
      return false;
    }

    return true;
  }

  return false;
}

// ==============================
// VERIFY ADMIN AND SALON ACCESS
// ==============================

async function verifyAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Please login first.",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication configuration error.",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.id || !decoded.salonId) {
      return res.status(403).json({
        success: false,
        message: "Invalid salon access.",
      });
    }

    const admin = await Admin.findById(decoded.id).select(
      "_id name email role salonId isActive"
    );

    if (!admin || !admin.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive.",
      });
    }

    if (
      !["owner", "manager", "staff"].includes(admin.role) ||
      admin.role !== decoded.role ||
      !admin.salonId ||
      admin.salonId.toString() !== decoded.salonId
    ) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this salon.",
      });
    }

    const salon = await Salon.findById(admin.salonId);

    const hasAccess = await checkSalonSubscription(salon);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        code: "SUBSCRIPTION_EXPIRED",
        message: "Your salon subscription is inactive or expired. Please choose a subscription plan.",
      });
    }

    req.admin = admin;
    req.salon = salon;

    next();
  } catch (error) {
    console.error("Admin Authentication Error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired login. Please login again.",
    });
  }
}

// ==============================
// ADMIN LOGIN
// ==============================

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication configuration error.",
      });
    }

    const admin = await Admin.findOne({
      email: String(email).trim().toLowerCase(),
    });

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      admin.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!admin.salonId) {
      return res.status(403).json({
        success: false,
        message: "Your account is not linked to a salon.",
      });
    }

    if (!["owner", "manager", "staff"].includes(admin.role)) {
      return res.status(403).json({
        success: false,
        message: "Your account does not have salon access.",
      });
    }

    const salon = await Salon.findById(admin.salonId);

    const hasAccess = await checkSalonSubscription(salon);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        code: "SUBSCRIPTION_EXPIRED",
        message: "Your free trial or subscription has expired. Please choose a paid plan.",
      });
    }

    const token = jwt.sign(
      {
        id: admin._id.toString(),
        role: admin.role,
        salonId: salon._id.toString(),
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      success: true,
      message: "Admin login successful.",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        salonId: salon._id,
        salonName: salon.name,
      },
    });
  } catch (error) {
    console.error("Admin Login Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to login. Please try again.",
    });
  }
});

// ==============================
// GET ONLY THIS SALON'S BOOKINGS
// ==============================

router.get("/bookings", verifyAdmin, async (req, res) => {
  try {
    const bookings = await Booking.find({
      salonId: req.admin.salonId,
    })
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return res.json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Fetch Bookings Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch bookings.",
    });
  }
});

// ==============================
// UPDATE ONLY THIS SALON'S BOOKING
// ==============================

router.patch(
  "/bookings/:id/status",
  verifyAdmin,
  async (req, res) => {
    try {
      const { status } = req.body;

      const allowedStatuses = [
        "Pending",
        "Confirmed",
        "Cancelled",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking status.",
        });
      }

      if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking ID.",
        });
      }

      const booking = await Booking.findOneAndUpdate(
        {
          _id: req.params.id,
          salonId: req.admin.salonId,
        },
        { $set: { status } },
        { new: true, runValidators: true }
      );

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found in your salon.",
        });
      }

      return res.json({
        success: true,
        message: "Booking status updated successfully.",
        booking,
      });
    } catch (error) {
      console.error("Update Booking Error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to update booking status.",
      });
    }
  }
);

module.exports = router;