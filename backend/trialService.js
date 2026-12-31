
const TrialRedemption = require("./TrialRedemption");

const TRIAL_DAYS = 15;

async function redeemTrial(salon) {
  if (!salon || !salon._id || !salon.slug) {
    throw new Error("Valid salon information is required.");
  }

  const normalizedSlug = String(salon.slug).trim().toLowerCase();

  if (salon.trialUsed) {
    throw new Error("This salon has already used its free trial.");
  }

  const previousRedemption = await TrialRedemption.findOne({
    normalizedSlug,
  });

  if (previousRedemption) {
    throw new Error("This salon has already used its free trial.");
  }

  const trialStartDate = new Date();
  const trialEndDate = new Date(
    trialStartDate.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000
  );

  // Unique normalizedSlug prevents two simultaneous trial redemptions.
  await TrialRedemption.create({
    normalizedSlug,
    salonId: salon._id,
    salonNameAtRedemption: salon.name,
    redeemedAt: trialStartDate,
    trialStartDate,
    trialEndDate,
  });

  salon.trialUsed = true;
  salon.trialStartDate = trialStartDate;
  salon.trialEndDate = trialEndDate;
  salon.trialUsedAt = trialStartDate;

  salon.subscription = {
    plan: "trial",
    status: "trial",
    startDate: trialStartDate,
    endDate: trialEndDate,
  };

  await salon.save();

  return {
    success: true,
    trialDays: TRIAL_DAYS,
    trialStartDate,
    trialEndDate,
  };
}

module.exports = {
  redeemTrial,
  TRIAL_DAYS,
};
