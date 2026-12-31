
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");
require("dotenv").config();

const Admin = require("../Admin");

function ask(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askHidden(question) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;

    stdout.write(question);
    stdin.resume();
    stdin.setRawMode(true);

    let password = "";

    function onData(key) {
      const char = key.toString();

      if (char === "\u0003") {
        stdin.setRawMode(false);
        stdin.pause();
        process.exit(1);
      }

      if (char === "\r" || char === "\n") {
        stdout.write("\n");
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        resolve(password);
        return;
      }

      if (char === "\u007f" || char === "\b") {
        password = password.slice(0, -1);
        return;
      }

      if (char >= " ") {
        password += char;
      }
    }

    stdin.on("data", onData);
  });
}

async function main() {
  try {
    if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
      throw new Error("Check MONGO_URI and JWT_SECRET in backend/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("\nSUPER ADMIN SETUP\n");

    const name = await ask("Super Admin name: ");
    const email = (await ask("Super Admin email: ")).toLowerCase();

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Enter a valid name and email.");
    }

    const existing = await Admin.findOne({ email });

    if (existing) {
      throw new Error("This email already exists. No account changed.");
    }

    const password = await askHidden("Create password (minimum 12 characters): ");

    if (password.length < 12) {
      throw new Error("Password must contain at least 12 characters.");
    }

    const confirmPassword = await askHidden("Confirm password: ");

    if (password !== confirmPassword) {
      throw new Error("Passwords do not match.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await Admin.create({
      name,
      email,
      password: passwordHash,
      role: "superadmin",
      salonId: null,
      isActive: true,
    });

    console.log("\nSuper Admin account created successfully.");
  } catch (error) {
    console.error("\nSetup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
