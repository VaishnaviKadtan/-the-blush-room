
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const Admin = require("./Admin");
const Salon = require("./Salon");
const Subscription = require("./Subscription");

const router = express.Router();

// ==================================
// SUPER ADMIN LOGIN
// ==================================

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

    if (
      !admin ||
      !admin.isActive ||
      admin.role !== "superadmin"
    ) {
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

    const token = jwt.sign(
      {
        id: admin._id.toString(),
        role: "superadmin",
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      success: true,
      message: "Super Admin login successful.",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Super Admin Login Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to login. Please try again.",
    });
  }
});

// ==================================
// VERIFY SUPER ADMIN
// ==================================

async function verifySuperAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication configuration error.",
      });
    }

    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.id || decoded.role !== "superadmin") {
      return res.status(403).json({
        success: false,
        message: "Super Admin access required.",
      });
    }

    const admin = await Admin.findById(decoded.id).select(
      "_id name email role isActive"
    );

    if (!admin || !admin.isActive || admin.role !== "superadmin") {
      return res.status(403).json({
        success: false,
        message: "Super Admin access required.",
      });
    }

    req.superAdmin = admin;
    next();
  } catch (error) {
    console.error("Super Admin Authentication Error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
}

// ==================================
// DASHBOARD SUMMARY
// ==================================

router.get("/dashboard", verifySuperAdmin, async (req, res) => {
  try {
    const [
      totalSalons,
      activeSalons,
      suspendedSalons,
      expiredSalons,
      totalPayments,
    ] = await Promise.all([
      Salon.countDocuments(),
      Salon.countDocuments({ status: "active" }),
      Salon.countDocuments({ status: "suspended" }),
      Salon.countDocuments({
        "subscription.status": "expired",
      }),
      Subscription.countDocuments({ paymentVerified: true }),
    ]);

    return res.json({
      success: true,
      summary: {
        totalSalons,
        activeSalons,
        suspendedSalons,
        expiredSalons,
        verifiedPayments: totalPayments,
      },
    });
  } catch (error) {
    console.error("Super Admin Dashboard Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load dashboard.",
    });
  }
});

// ==================================
// LIST ALL SALONS
// ==================================

router.get("/salons", verifySuperAdmin, async (req, res) => {
  try {
    const salons = await Salon.find()
      .select("-__v")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      salons,
    });
  } catch (error) {
    console.error("Salon List Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load salons.",
    });
  }
});

// ==================================
// SUSPEND OR ACTIVATE A SALON
// ==================================

router.patch(
  "/salons/:salonId/status",
  verifySuperAdmin,
  async (req, res) => {
    try {
      const { salonId } = req.params;
      const { status } = req.body;

      if (!mongoose.isValidObjectId(salonId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid salon ID.",
        });
      }

      if (!["active", "suspended"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Status must be active or suspended.",
        });
      }

      const salon = await Salon.findByIdAndUpdate(
        salonId,
        { $set: { status } },
        { new: true, runValidators: true }
      );

      if (!salon) {
        return res.status(404).json({
          success: false,
          message: "Salon not found.",
        });
      }

      return res.json({
        success: true,
        message: "Salon status updated.",
        salon,
      });
    } catch (error) {
      console.error("Salon Status Error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to update salon status.",
      });
    }
  }
);

// ==================================
// PAYMENT LEDGER
// ==================================

router.get("/payments", verifySuperAdmin, async (req, res) => {
  try {
    const payments = await Subscription.find()
      .populate("salonId", "name slug")
      .sort({ createdAt: -1 })
      .lean();

    const ledger = payments.map((payment) => ({
      id: payment._id,
      salonName: payment.salonId?.name || "Unknown Salon",
      salonSlug: payment.salonId?.slug || "",
      amount: payment.amount,
      currency: payment.currency,
      plan: payment.plan,
      durationMonths: payment.durationMonths,
      status: payment.status,
      paymentVerified: payment.paymentVerified,
      paymentId: payment.paymentId,
      paidAt: payment.paidAt,
      createdAt: payment.createdAt,
      endDate: payment.endDate,
    }));

    return res.json({
      success: true,
      payments: ledger,
    });
  } catch (error) {
    console.error("Payment Ledger Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load payment ledger.",
    });
  }
});

module.exports = router;
