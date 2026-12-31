
require("dotenv").config();

const mongoose = require("mongoose");
const Salon = require("./Salon");
const Admin = require("./Admin");
const TrialRedemption = require("./TrialRedemption");

async function backfill() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const salons = await Salon.find({ trialUsed: true });

    for (const salon of salons) {
      const owner = await Admin.findOne({
        salonId: salon._id,
        role: "owner",
        isActive: true,
      });

      if (!owner) {
        console.log("Owner not found for:", salon.name);
        continue;
      }

      if (!salon.trialStartDate || !salon.trialEndDate) {
        console.log("Trial dates missing for:", salon.name);
        continue;
      }

      const ownerEmail = owner.email.trim().toLowerCase();
      const normalizedSlug = salon.slug.trim().toLowerCase();

      const existing = await TrialRedemption.findOne({
        $or: [
          { normalizedSlug },
          { ownerEmail },
        ],
      });

      if (existing) {
        console.log("Existing trial record found:", salon.name);
        continue;
      }

      await TrialRedemption.create({
        normalizedSlug,
        ownerEmail,
        salonId: salon._id,
        salonNameAtRedemption: salon.name,
        redeemedAt: salon.trialUsedAt || salon.trialStartDate,
        trialStartDate: salon.trialStartDate,
        trialEndDate: salon.trialEndDate,
      });

      console.log("Historical trial recorded:", salon.name);
    }

    console.log("Backfill completed.");
  } catch (error) {
    console.error("Backfill error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

backfill();
