
require("dotenv").config({
  path: require("path").join(__dirname, ".env"),
});

const mongoose = require("mongoose");
const Booking = require("./Booking");
const Salon = require("./Salon");

async function fixMissingBookingSalonId() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI not found.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    const salon = await Salon.findOne({
      slug: "the-blush-room",
    });

    if (!salon) {
      throw new Error("THE BLUSH ROOM salon not found.");
    }

    const bookingIds = [
      "6b364425be004a248e325fa2",
      "6b3644ddbe004a248e325fa3",
    ];

    const result = await Booking.updateMany(
      {
        _id: { $in: bookingIds },
        $or: [
          { salonId: null },
          { salonId: { $exists: false } },
        ],
      },
      {
        $set: {
          salonId: salon._id,
        },
      }
    );

    console.log("\nBOOKING UPDATE RESULT");
    console.log("Matched:", result.matchedCount);
    console.log("Updated:", result.modifiedCount);

    const remaining = await Booking.countDocuments({
      _id: { $in: bookingIds },
      $or: [
        { salonId: null },
        { salonId: { $exists: false } },
      ],
    });

    console.log("Still missing salonId:", remaining);

    if (result.modifiedCount === 2 && remaining === 0) {
      console.log("Both bookings successfully linked.");
    }

  } catch (error) {
    console.error("Update error:", error.message);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

fixMissingBookingSalonId();
