const express = require("express");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const Salon = require("./Salon");
const Admin = require("./Admin");
const TrialRedemption = require("./TrialRedemption");

const router = express.Router();

const TRIAL_DAYS = 15;

router.post("/register", async (req, res) => {
  const {
    salonName,
    slug,
    ownerName,
    email,
    password,
    phone,
    address,
  } = req.body;

  if (!salonName || !slug || !ownerName || !email || !password) {
    return res.status(400).json({
      success: false,
      message: "Please fill all required fields.",
    });
  }

  const normalizedSlug = String(slug).trim().toLowerCase();
  const normalizedEmail = String(email).trim().toLowerCase();

  // Salon URL validation
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)) {
    return res.status(400).json({
      success: false,
      message:
        "Invalid salon URL. Use lowercase letters, numbers and hyphens.",
    });
  }

  // Strong email validation
  const emailRegex =
    /^[a-z0-9]+(?:[._+-][a-z0-9]+)*@[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+$/;

  if (normalizedEmail.length > 254 || !emailRegex.test(normalizedEmail)) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid email address.",
    });
  }

  // Password validation
  if (String(password).length < 12) {
    return res.status(400).json({
      success: false,
      message: "Password must contain at least 12 characters.",
    });
  }

  let session;

  try {
    // Check existing salon URL
    const existingSalon = await Salon.findOne({
      slug: normalizedSlug,
    });

    if (existingSalon) {
      return res.status(409).json({
        success: false,
        message: "This salon URL is already registered.",
      });
    }

    // Check existing owner email
    const existingAdmin = await Admin.findOne({
      email: normalizedEmail,
    });

    if (existingAdmin) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    }

    // Check previous free trial
    const existingTrial = await TrialRedemption.findOne({
      ownerEmail: normalizedEmail,
    });

    if (existingTrial) {
      return res.status(409).json({
        success: false,
        message: "This email has already used a free trial.",
      });
    }

    const now = new Date();

    const trialEndDate = new Date(
      now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000
    );

    const hashedPassword = await bcrypt.hash(password, 12);

    session = await mongoose.startSession();

    let createdSalon;

    await session.withTransaction(async () => {
      // Create salon
      const salons = await Salon.create(
        [
          {
            name: String(salonName).trim(),
            slug: normalizedSlug,
            email: normalizedEmail,
            phone: phone ? String(phone).trim() : "",
            address: address ? String(address).trim() : "",
            status: "active",
            trialUsed: true,
            trialStartDate: now,
            trialEndDate,
            trialUsedAt: now,
            subscription: {
              plan: "trial",
              status: "trial",
              startDate: now,
              endDate: trialEndDate,
            },
          },
        ],
        { session }
      );

      createdSalon = salons[0];

      // Save permanent trial redemption history
      await TrialRedemption.create(
        [
          {
            normalizedSlug,
            ownerEmail: normalizedEmail,
            salonId: createdSalon._id,
            salonNameAtRedemption: createdSalon.name,
            redeemedAt: now,
            trialStartDate: now,
            trialEndDate,
          },
        ],
        { session }
      );

      // Create salon owner
      await Admin.create(
        [
          {
            name: String(ownerName).trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "owner",
            salonId: createdSalon._id,
            isActive: true,
          },
        ],
        { session }
      );
    });

    return res.status(201).json({
      success: true,
      message:
        "Salon registered successfully. Your 15-day free trial has started.",
      salon: {
        name: createdSalon.name,
        slug: createdSalon.slug,
        trialStartDate: createdSalon.trialStartDate,
        trialEndDate: createdSalon.trialEndDate,
      },
    });
  } catch (error) {
    console.error("Salon registration error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "This salon URL or email is already registered or has used a trial.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Salon registration failed. Please try again.",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

module.exports = router;