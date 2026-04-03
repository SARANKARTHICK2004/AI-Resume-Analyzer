const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  provider: { type: String, default: "local" },
  profilePic: String,

  /* ========================= */
  /* PLAN SYSTEM */
  /* ========================= */

  plan: {
    type: String,
    enum: ["free", "student", "pro"],
    default: "free"
  },

  premiumUnlocked: {
    type: Boolean,
    default: false
  },

  scanLimit: {
    type: Number,
    default: 10
  },

  scanUsed: {
    type: Number,
    default: 0
  }

}, { timestamps: true });

module.exports = mongoose.model("user", userSchema);