
const mongoose = require("mongoose");

const trialRedemptionSchema = new mongoose.Schema(
  {
    normalizedSlug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      immutable: true,
    },

    ownerEmail: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      immutable: true,
    },

    salonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Salon",
      required: true,
      immutable: true,
    },

    salonNameAtRedemption: {
      type: String,
      required: true,
      trim: true,
      immutable: true,
    },

    redeemedAt: {
      type: Date,
      required: true,
      immutable: true,
    },

    trialStartDate: {
      type: Date,
      required: true,
      immutable: true,
    },

    trialEndDate: {
      type: Date,
      required: true,
      immutable: true,
    },
  },
  { timestamps: true }
);

trialRedemptionSchema.pre("findOneAndUpdate", function () {
  throw new Error("Trial history cannot be modified.");
});

trialRedemptionSchema.pre("updateOne", function () {
  throw new Error("Trial history cannot be modified.");
});

trialRedemptionSchema.pre("updateMany", function () {
  throw new Error("Trial history cannot be modified.");
});

module.exports =
  mongoose.models.TrialRedemption ||
  mongoose.model("TrialRedemption", trialRedemptionSchema);
