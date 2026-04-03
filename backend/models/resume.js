const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  jobCategory: String,
  jobRole: String,

  mode: String,        // "standard" or "ai"
  aiModel: String,

originalName: { type: String },
fileType: { type: String },

  filePath: String,

  score: Number,       // overall score

  feedback: String,

  /* ✅ AI Breakdown Scores */
  breakdown: {
    toneStyle: Number,
    content: Number,
    structure: Number,
    skills: Number
  },

  /* ✅ AI Insight Text */
  summary: {
    summaryPrimary: String,
    summarySecondary: String
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Resume", resumeSchema);