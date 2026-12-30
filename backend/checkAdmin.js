
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

const Admin = require("./Admin");

async function checkAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = process.env.ADMIN_EMAIL.trim().toLowerCase();

    const admin = await Admin.findOne({ email });

    console.log("Admin account found:", Boolean(admin));

    if (admin) {
      console.log("Email matches:", admin.email === email);

      const passwordMatches = await bcrypt.compare(
        process.env.ADMIN_PASSWORD,
        admin.password
      );

      console.log("Password matches .env:", passwordMatches);
    }

    console.log("JWT secret configured:", Boolean(process.env.JWT_SECRET));
  } catch (error) {
    console.log("Check Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkAdmin();
