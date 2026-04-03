const express = require("express");
const router = express.Router();
const Resume = require("../models/resume");
const auth = require("../middleware/auth");

// GET /api/resumes/history
router.get("/history", auth, async (req, res) => {
  try {
    const resumes = await Resume.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .select("_id originalName fileType jobCategory jobRole aiModel analysisMode overallScore createdAt");

    res.json({ resumes });
  } catch (err) {
    console.error("History error:", err);
    res.status(500).json({ message: "Server error loading history." });
  }
});

module.exports = router;