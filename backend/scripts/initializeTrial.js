require("dotenv").config({
  path: require("path").join(__dirname, "..", ".env"),
});

const mongoose = require("mongoose");
const Salon = require("../Salon");

async function initializeTrial() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected.");

    const salon = await Salon.findOne({
      slug: "the-blush-room",
    });

    if (!salon) {
      throw new Error("THE BLUSH ROOM salon not found.");
    }

    // Do not reset an existing trial or overwrite an existing end date.
    if (salon.trialUsed === true || salon.trialEndDate) {
      console.log("Trial is already initialized. No changes made.");
      return;
    }

    const startDate =
      salon.subscription?.startDate || salon.createdAt || new Date();

    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 15);

    salon.trialUsed = true;
    salon.trialStartDate = startDate;
    salon.trialEndDate = endDate;
    salon.trialUsedAt = new Date();

    salon.subscription.plan = "trial";
    salon.subscription.startDate = startDate;
    salon.subscription.endDate = endDate;

    if (new Date() >= endDate) {
      salon.subscription.status = "expired";
    } else {
      salon.subscription.status = "trial";
    }

    await salon.save();

    console.log("Trial initialized successfully.");
    console.log({
      salon: salon.name,
      trialStartDate: salon.trialStartDate,
      trialEndDate: salon.trialEndDate,
      trialUsed: salon.trialUsed,
      subscriptionStatus: salon.subscription.status,
    });
  } catch (error) {
    console.error("Initialization failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

initializeTrial();