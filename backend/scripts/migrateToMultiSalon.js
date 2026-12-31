
const mongoose = require("mongoose");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, "..", ".env"),
});

const Salon = require("../Salon");
const Admin = require("../Admin");
const Booking = require("../Booking");

async function migrate() {
  const dryRun = process.argv.includes("--dry-run");

  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected.");
    console.log("Mode:", dryRun ? "DRY RUN (no changes)" : "LIVE MIGRATION");

    const adminCount = await Admin.countDocuments();
    const bookingCount = await Booking.countDocuments();

    if (adminCount !== 1) {
      throw new Error(
        `Expected exactly 1 existing admin, found ${adminCount}.`
      );
    }

    console.log("Existing admins:", adminCount);
    console.log("Existing bookings:", bookingCount);

    let salon = await Salon.findOne({
      slug: "the-blush-room",
    });

    const admin = await Admin.findOne();

    if (
      admin.salonId &&
      salon &&
      admin.salonId.toString() !== salon._id.toString()
    ) {
      throw new Error("Admin is linked to another salon. Manual review required.");
    }

    const unlinkedBookings = await Booking.countDocuments({
      salonId: null,
    });

    console.log("Existing salon:", salon ? salon.name : "Not created");
    console.log("Bookings needing linking:", unlinkedBookings);
    console.log("Admin currently linked:", Boolean(admin.salonId));

    if (dryRun) {
      console.log("\nDRY RUN COMPLETE. No database records changed.");
      return;
    }

    if (!salon) {
      salon = await Salon.create({
        name: "THE BLUSH ROOM",
        slug: "the-blush-room",
        address: "Ganesh Par Bhat Gali, Ambajogai, Maharashtra",
        status: "active",
        subscription: {
          plan: "trial",
          status: "trial",
          startDate: new Date(),
          endDate: null,
        },
      });

      console.log("Salon created.");
    }

    admin.salonId = salon._id;
    admin.role = "owner";
    await admin.save();

    const result = await Booking.updateMany(
      { salonId: null },
      { $set: { salonId: salon._id } }
    );

    const finalAdmin = await Admin.findById(admin._id);
    const linkedBookings = await Booking.countDocuments({
      salonId: salon._id,
    });

    const remainingBookings = await Booking.countDocuments({
      salonId: null,
    });

    console.log("\nMigration verification:");
    console.log("Salon:", salon.name);
    console.log("Admin role:", finalAdmin.role);
    console.log("Bookings linked in this run:", result.modifiedCount);
    console.log("Total linked bookings:", linkedBookings);
    console.log("Unlinked bookings:", remainingBookings);

    if (
      remainingBookings > 0 ||
      finalAdmin.role !== "owner" ||
      finalAdmin.salonId.toString() !== salon._id.toString()
    ) {
      throw new Error("Migration verification failed.");
    }

    console.log("\nMigration completed successfully.");
  } catch (error) {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

migrate();
