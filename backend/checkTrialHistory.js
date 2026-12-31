
require("dotenv").config();

const mongoose = require("mongoose");
const Salon = require("./Salon");
const Admin = require("./Admin");
const TrialRedemption = require("./TrialRedemption");

async function checkTrialHistory() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const salons = await Salon.find()
      .select("name slug trialUsed trialStartDate trialEndDate")
      .lean();

    const owners = await Admin.find({ role: "owner" })
      .select("name email salonId")
      .lean();

    const trials = await TrialRedemption.find()
      .select("normalizedSlug salonId salonNameAtRedemption trialStartDate trialEndDate")
      .lean();

    console.log("\nSALONS:");
    console.log(JSON.stringify(salons, null, 2));

    console.log("\nOWNERS (EMAIL MASKED):");
    console.log(
      JSON.stringify(
        owners.map((owner) => ({
          name: owner.name,
          email: owner.email.replace(/^(.{2}).*(@.*)$/, "$1***$2"),
          salonId: owner.salonId,
        })),
        null,
        2
      )
    );

    console.log("\nTRIAL RECORDS:");
    console.log(JSON.stringify(trials, null, 2));
  } catch (error) {
    console.error("CHECK ERROR:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkTrialHistory();
