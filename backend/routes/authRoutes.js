const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/user");

const router = express.Router();


// =========================
// SIGNUP
// =========================
router.post("/signup", async (req, res) => {
  try {
    console.log("Signup route hit ✅");

    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log("User already exists");
      return res.status(400).json({ message: "User already exists ❌" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      provider: "local"
    });

    console.log("New user saved in MongoDB ✅", newUser.email);

    req.login(newUser, (err) => {
      if (err) return res.status(500).json({ message: "Signup failed ❌" });

      res.status(201).json({
        message: "Signup successful ✅",
        user: {
          name: newUser.name,
          email: newUser.email
        }
      });
    });

  } catch (error) {
    console.error("Signup Error ❌", error);
    res.status(500).json({ message: "Server error ❌" });
  }
});


// =========================
// LOGIN
// =========================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "User not found ❌" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid password ❌" });
    }

    // 🔥 CREATE SESSION AFTER LOGIN
    req.login(user, (err) => {
      if (err) return res.status(500).json({ message: "Login failed ❌" });

      res.status(200).json({
        message: "Login successful ✅",
        user: {
          name: user.name,
          email: user.email
        }
      });
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error ❌" });
  }
});

module.exports = router;