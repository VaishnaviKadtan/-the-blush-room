
require("dotenv").config({
  path: require("path").join(__dirname, ".env"),
});

const mongoose = require("mongoose");
const Booking = require("./Booking");
const Salon = require("./Salon");

async function auditBookings() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI not found in backend/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected.");

    const salon = await Salon.findOne({
      slug: "the-blush-room",
    }).lean();

    if (!salon) {
      throw new Error("THE BLUSH ROOM salon not found.");
    }

    const missingBookings = await Booking.find({
      $or: [
        { salonId: null },
        { salonId: { $exists: false } },
      ],
    })
      .select(
        "_id name service date time status createdAt salonId"
      )
      .lean();

    console.log("\n========== MISSING SALON ID BOOKINGS ==========");

    if (missingBookings.length === 0) {
      console.log("No bookings with missing salonId.");
    } else {
      console.log(
        JSON.stringify(missingBookings, null, 2)
      );
    }

    console.log("\n========== SUMMARY ==========");
    console.log("Salon:", salon.name);
    console.log("Salon ID:", salon._id);
    console.log("Missing bookings:", missingBookings.length);
    console.log("=============================\n");

  } catch (error) {
    console.error("Audit error:", error.message);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

auditBookings();
