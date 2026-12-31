const express = require("express");
const router = express.Router();

const subscriptionPlans = require("./subscriptionPlans");

// GET all available subscription plans
router.get("/plans", (req, res) => {
  try {
    const plans = subscriptionPlans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      durationMonths: plan.durationMonths,
      enabled: plan.enabled,
      amount: plan.amount,
      currency: "INR",
    }));

    res.status(200).json({
      success: true,
      plans,
    });
  } catch (error) {
    console.error("Subscription plans error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch subscription plans.",
    });
  }
});

module.exports = router;