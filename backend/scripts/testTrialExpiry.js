
const mongoose = require("mongoose");
const Salon = require("../Salon");

async function checkSalonSubscription(salon) {
  if (!salon || salon.status !== "active") return false;

  const subscription = salon.subscription;
  if (!subscription) return false;

  const now = new Date();

  if (subscription.status === "trial") {
    const trialEnd = salon.trialEndDate;

    if (!salon.trialUsed || !trialEnd) return false;

    if (now >= new Date(trialEnd)) return false;

    return true;
  }

  if (subscription.status === "active") {
    if (!subscription.endDate || now >= new Date(subscription.endDate)) {
      return false;
    }

    return true;
  }

  return false;
}

async function runTest() {
  const now = new Date();

  const activeTrial = {
    status: "active",
    trialUsed: true,
    trialEndDate: new Date(now.getTime() + 24 * 60 * 60 * 1000),
    subscription: { status: "trial" },
  };

  const expiredTrial = {
    status: "active",
    trialUsed: true,
    trialEndDate: new Date(now.getTime() - 24 * 60 * 60 * 1000),
    subscription: { status: "trial" },
  };

  console.log("ACTIVE TRIAL:", await checkSalonSubscription(activeTrial));
  console.log("EXPIRED TRIAL:", await checkSalonSubscription(expiredTrial));

  await mongoose.disconnect();
}

runTest().catch(async (error) => {
  console.error("Test error:", error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
