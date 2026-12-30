
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

const Admin = require("./Admin");

async function resetAdminPassword() {
  try {
    const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("Required environment variables are missing.");
    }

    if (ADMIN_PASSWORD.length < 12) {
      throw new Error("Admin password must be at least 12 characters.");
    }

    await mongoose.connect(MONGO_URI);

    const email = ADMIN_EMAIL.trim().toLowerCase();

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    const admin = await Admin.findOneAndUpdate(
      { email },
      {
        $set: {
          name: "Salon Admin",
          password: hashedPassword,
        },
      },
      { new: true }
    );

    if (admin) {
      console.log("Admin password updated successfully!");
    } else {
      await Admin.create({
        name: "Salon Admin",
        email,
        password: hashedPassword,
      });

      console.log("Admin account created successfully!");
    }

    console.log("Admin email:", email);
  } catch (error) {
    console.error("Admin Setup Error:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

resetAdminPassword();
