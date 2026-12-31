require("dotenv").config({
  path: require("path").join(__dirname, "..", ".env"),
});

const mongoose = require("mongoose");
const Salon = require("../Salon");

async function check() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const salons = await Salon.find(
      {},
      {
        name: 1,
        slug: 1,
        status: 1,
        trialUsed: 1,
        trialStartDate: 1,
        trialEndDate: 1,
        trialUsedAt: 1,
        subscription: 1,
      }
    ).lean();

    console.log("EXISTING SUBSCRIPTIONS:");
    console.log(JSON.stringify(salons, null, 2));

  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

check();