const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Resume = require("../models/resume");
const router = express.Router();
const pdf = require("pdf-parse");
const mammoth = require("mammoth");
const mongoose = require("mongoose");
const puppeteer = require("puppeteer");


const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/"
});

(async () => {
  const models = await openai.models.list();
  console.log(models.data.map(m => m.id));
})();


/* ============================= */
/* ROLE SKILLS (KEYWORD MATCH)   */
/* ============================= */

const roleSkills = {
  "Frontend Developer": ["html", "css", "javascript", "react", "ui", "responsive"],
  "Backend Developer": ["node", "express", "api", "mongodb", "sql", "authentication"],
  "Full Stack Developer": ["html", "css", "javascript", "react", "angular", "database", "deployment"],

  "UI Designer": ["figma", "wireframe", "typography", "prototype", "ui"],
  "UX Designer": ["user research", "prototyping", "usability testing", "interaction design", "information architecture"],
  "Graphic Designer": ["typography", "branding", "adobe", "composition"],

  "SEO Specialist": ["keyword research", "google analytics", "seo", "content optimization", "technical seo"],
  "SocialMedia Manager": ["content creation", "campaign strategy", "analytics", "canva", "instagram", "linkedin"],
  "Content Marketer/Copywriter": ["copywriting", "storytelling", "content strategy", "cms"],

  "Data Analyst": ["excel", "sql", "power bi", "tableau", "python", "statistics"],
  "Data Scientist": ["python", "machine learning", "scikit", "data cleaning", "deep learning"],
  "AI/ML Engineer": ["python", "ml", "nlp", "computer vision", "model deployment", "api"],

  "System Administrator": ["windows", "linux", "dns", "dhcp", "server", "networking", "troubleshooting"],
  "CyberSecurity Analyst": ["network security", "firewall", "risk assessment", "incident response", "ethical hacking"],
  "Network Engineer": ["ccna", "routing", "switching", "network monitoring", "hardware configuration"]
};

/* ============================= */
/* MULTER CONFIG */
/* ============================= */

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = "uploads";
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
    cb(null, uploadDir + "/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: function (req, file, cb) {
    const allowed = [".pdf", ".docx"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error("Only PDF and DOCX allowed"));
  }
});

/* ============================= */
/* HELPERS */
/* ============================= */

async function extractResumeText(filePath, mimetype, originalName = "") {
  const ext = path.extname(originalName || filePath).toLowerCase();

  if (mimetype === "application/pdf" || ext === ".pdf") {
    const buffer = fs.readFileSync(filePath);
    const data = await pdf(buffer);
    return (data.text || "").toLowerCase();
  }

  const isDocx =
    ext === ".docx" ||
    (mimetype || "").includes("officedocument.wordprocessingml.document") ||
    (mimetype || "").includes("msword");

  if (isDocx) {
    const result = await mammoth.extractRawText({ path: filePath });
    return (result.value || "").toLowerCase();
  }

  return "";
}

function clampScore(n) {
  const num = Number(n);
  if (Number.isNaN(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function keywordMatchScore(text, skills = []) {
  if (!text || !skills.length) return { score: 0, matched: [] };

  const matched = [];
  skills.forEach(skill => {
    if (text.includes(skill.toLowerCase())) matched.push(skill);
  });

  const percentage = matched.length / skills.length;
  const score = Math.round(percentage * 100);

  return { score: clampScore(score), matched };
}

/* ============================= */
/* AI ANALYSIS */
/* ============================= */

async function aiAnalyze(resumeText, jobCategory, jobRole) {
const prompt = `
You are a professional ATS (Applicant Tracking System) resume analyzer.

Evaluate the resume based on the target job.

Target Job:
Category: ${jobCategory}
Role: ${jobRole}

Scoring criteria:
- toneStyle: professionalism and clarity of writing
- content: relevance of experience and achievements
- structure: formatting, sections, and readability
- skills: match between resume skills and job role

Scoring rules:
0-30 = poor
31-50 = below average
51-70 = average
71-85 = strong
86-100 = excellent

Return ONLY valid JSON. Do not add explanation.

Required JSON format:
{
  "overallScore": number,
  "toneStyle": number,
  "content": number,
  "structure": number,
  "skills": number,
  "summaryPrimary": "1 sentence ATS summary",
  "summarySecondary": "1 sentence improvement advice"
}

Resume Content:
${resumeText}
`.trim();

  const resp = await openai.chat.completions.create({
    model: "gemini-2.5-flash",
    messages: [{ role: "user", content: prompt }],
    temperature: 0
  });

  const raw = resp.choices?.[0]?.message?.content || "";

  function safeParseAIJson(raw = "") {
    try {
      const cleaned = String(raw)
        .trim()
        .replace(/^```json/i, "")
        .replace(/^```/i, "")
        .replace(/```$/i, "")
        .trim();
      return JSON.parse(cleaned);
    } catch {
      const match = String(raw).match(/\{[\s\S]*\}/);
      if (match) {
        try { return JSON.parse(match[0]); } catch {}
      }
      return {};
    }
  }

  const parsed = safeParseAIJson(raw);

  return {
    overallScore: clampScore(parsed.overallScore),
    toneStyle: clampScore(parsed.toneStyle),
    content: clampScore(parsed.content),
    structure: clampScore(parsed.structure),
    skills: clampScore(parsed.skills),
    summaryPrimary: String(parsed.summaryPrimary || "").trim(),
    summarySecondary: String(parsed.summarySecondary || "").trim()
  };
}


/* ============================= */
/* MY RESUMES (HISTORY) */
/* ============================= */
router.get("/my", async (req, res) => {
  try {
    if (!req.isAuthenticated())
      return res.status(401).json({ message: "Not logged in" });

    const resumes = await Resume.find({ userId: req.user._id })
      .sort({ createdAt: -1 });

    res.json({ resumes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});


router.get("/:id/report.pdf", async (req, res) => {
  try {
    if (!req.isAuthenticated())
      return res.status(401).json({ message: "Not logged in" });

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ message: "Invalid resume id" });

    // ✅ owner-only
    const resume = await Resume.findOne({ _id: id, userId: req.user._id });
    if (!resume) return res.status(404).json({ message: "Resume not found" });

    // ✅ Escape HTML to avoid breaking PDF if text contains < > etc.
// ✅ Escape HTML
const esc = (v = "") =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const score = Number(resume.score ?? 0);
const tone = Number(resume.breakdown?.toneStyle ?? 0);
const content = Number(resume.breakdown?.content ?? 0);
const structure = Number(resume.breakdown?.structure ?? 0);
const skills = Number(resume.breakdown?.skills ?? 0);

const created = resume.createdAt ? new Date(resume.createdAt).toLocaleString() : "";

const fileTypeLabel = (resume.fileType || "").includes("pdf") ? "PDF" : "DOCX";
const modeLabel = (resume.mode || "standard").toUpperCase();

const scoreTag =
  score >= 80 ? "Excellent" :
  score >= 65 ? "Good" :
  score >= 45 ? "Average" : "Needs Work";

const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Resume Report</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      padding: 26px;
      color: #0f172a;
      background: #ffffff;
    }

/* Header layout */
.header{
  display:flex;
  align-items:center;          /* ✅ vertical align */
  justify-content: space-between;
  gap: 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid #e5e7eb;
  margin-bottom: 14px;
}

/* Gradient logo like your website */
.logoBox{
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: linear-gradient(135deg, #7a4bff, #4dbfff);
  display:flex;
  align-items:center;
  justify-content:center;
}
.logoBox svg{
  width: 26px;
  height: 26px;
  fill:#ffffff;
  display:block;
}

.brandText{ min-width: 0; } /* allow ellipsis behavior */
.brandName{
  white-space: nowrap;
  line-height: 1.1;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.3px;
  background: linear-gradient(90deg, #7646ff, #039aef);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

/* You use barWrap in HTML, so define it */
.barWrap{
  flex: 1;
  height: 10px;
  border-radius: 999px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  overflow: hidden;
}

.barVal{
  text-align:right;
  font-size: 12px;
  font-weight: 900;
}

/* Brand block */
.brand{ min-width: 0; }        /* ✅ allow ellipsis instead of ugly wrap */
.brandRow{
  display:flex;
  align-items:center;
  gap: 10px;
}

/* Keep brand text aligned + not breaking */
.brandName{
  display:inline-block;
  white-space:nowrap;   
  font-family: 'inter';
  font-weight: 600;       /* ✅ stop ResumeAI breaking */
  line-height: 1.1;
}

.brandSub{
  margin-top: 2px;
  line-height: 1.2;
}

/* File name + date line: prevent messy wrap */
.sub{
  margin-top: 6px;
  font-size: 12px;
  color:#64748b;
  white-space:nowrap;          /* ✅ keep in one line */
  overflow:hidden;
  text-overflow:ellipsis;      /* ✅ if too long, show ... */
}

/* Pills row alignment */
.pillrow{
  margin-top: 8px;
  display:flex;
  flex-wrap:wrap;
  gap: 6px;
}
.pill{ white-space:nowrap; } 
  
    .pill {
      display:inline-block;
      font-size: 11px;
      color:#0f172a;
      background:#f1f5f9;
      border:1px solid #e2e8f0;
      padding: 4px 10px;
      border-radius: 999px;
    }

    .scoreBox{
  width: 190px;                /* ✅ consistent width */
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  padding: 12px 14px;
  text-align: left;
  flex: 0 0 auto;
}

.scoreTop{
  display:flex;
  align-items: baseline;
  gap: 8px;
}

.scoreValue{
  font-size: 34px;
  font-weight: 900;
  line-height: 1;
}

.scoreOutOf{
  font-size: 12px;
  color:#64748b;
  font-weight: 800;
}

    .scoreTag{
      margin-top: 8px;
      font-size: 12px;
      font-weight: 800;
      color:#0f172a;
      background:#eef2ff;
      border: 1px solid #e0e7ff;
      padding: 6px 10px;
      border-radius: 999px;
      display:inline-block;
    }

    .grid {
      display:grid;
      grid-template-columns: 1.4fr 0.6fr;
      gap: 14px;
      margin-top: 14px;
    }

    .card{
      border: 1px solid #e5e7eb;
      border-radius: 14px;
      padding: 14px 16px;
      background:#fff;
    }

    .cardTitle{
      font-size: 13px;
      font-weight: 900;
      margin: 0 0 10px;
      color:#0f172a;
    }

    .kv{
      display:grid;
      grid-template-columns: 120px 1fr;
      gap: 8px 12px;
      font-size: 12px;
    }
    .k{ color:#64748b; font-weight: 700; }
    .v{ color:#0f172a; font-weight: 800; }

.barRow{
  display:grid;
  grid-template-columns: 92px 1fr 34px; /* label | bar | value */
  align-items:center;
  gap: 10px;
  margin: 10px 0;
}
.barLabel{
  font-size: 12px;
  color:#334155;
  font-weight: 800;
  white-space:nowrap;          /* ✅ Tone/Style doesn’t break */
}
.barVal{
  text-align:right;
  font-size: 12px;
  font-weight: 900;
}

    .barFill{
      height: 100%;
      width: 0%;
      background:#2563eb; /* single strong blue */
      border-radius: 999px;
    }
    .barVal{
      width: 34px;
      text-align:right;
      font-size: 12px;
      color:#0f172a;
      font-weight: 900;
    }

    .text{
      font-size: 12.5px;
      color:#0f172a;
      line-height: 1.55;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .muted{
      font-size: 11px;
      color:#64748b;
      margin-top: 6px;
    }

    .section{
      margin-top: 14px;
    }

    /* avoid ugly PDF page breaks */
    .card, .section { break-inside: avoid; page-break-inside: avoid; }
  </style>
</head>
<body>

 <div class="header">
  <div class="brand">
    <div class="brandRow">
      <div class="logoBox">
        <svg fill="#FFFFFF" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" transform="rotate(0)">
        <g id="SVGRepo_bgCarrier" stroke-width="0"/>
        <g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/>
        <g id="SVGRepo_iconCarrier">
        <path d="M 13 4 C 11.089844 4 9.542969 5.386719 9.15625 7.1875 C 6.824219 7.605469 5 9.550781 5 12 C 5 12.246094 5.027344 12.464844 5.0625 12.6875 C 4.417969 13.636719 4 14.753906 4 16 C 4 17.796875 4.894531 19.308594 6.15625 20.40625 C 6.066406 20.761719 6 21.117188 6 21.5 C 6 23.972656 8.027344 26 10.5 26 C 10.527344 26 10.539063 26 10.5625 26 C 11.144531 27.128906 12.152344 28 13.5 28 C 14.476563 28 15.363281 27.589844 16 26.9375 C 16.636719 27.589844 17.523438 28 18.5 28 C 19.847656 28 20.855469 27.128906 21.4375 26 C 21.460938 26 21.472656 26 21.5 26 C 23.847656 26 25.773438 24.171875 25.96875 21.875 L 26 21.875 C 26 21.8125 25.972656 21.75 25.96875 21.6875 C 25.972656 21.625 26 21.5625 26 21.5 C 26 21.128906 25.867188 20.8125 25.78125 20.46875 C 27.078125 19.367188 28 17.828125 28 16 C 28 14.753906 27.582031 13.636719 26.9375 12.6875 C 26.972656 12.464844 27 12.246094 27 12 C 27 9.550781 25.175781 7.605469 22.84375 7.1875 C 22.457031 5.386719 20.910156 4 19 4 C 17.800781 4 16.734375 4.558594 16 5.40625 C 15.265625 4.558594 14.199219 4 13 4 Z M 13 6 C 14.117188 6 15 6.882813 15 8 L 15 10 C 15 11.667969 13.667969 13 12 13 L 12 15 C 13.132813 15 14.160156 14.609375 15 13.96875 L 15 24.5 C 15 25.339844 14.339844 26 13.5 26 C 12.753906 26 12.15625 25.484375 12.03125 24.78125 L 11.84375 23.8125 L 10.875 23.96875 C 10.699219 23.996094 10.589844 24 10.5 24 C 9.109375 24 8 22.890625 8 21.5 C 8 21.191406 8.050781 20.902344 8.15625 20.625 C 8.164063 20.601563 8.179688 20.585938 8.1875 20.5625 C 8.496094 19.792969 9.167969 19.230469 10 19.0625 L 9.59375 17.09375 C 8.550781 17.304688 7.644531 17.859375 7 18.65625 C 6.371094 17.953125 6 17.023438 6 16 C 6 15.0625 6.320313 14.226563 6.875 13.53125 L 7.1875 13.15625 L 7.09375 12.65625 C 7.039063 12.421875 7 12.214844 7 12 C 7 10.332031 8.332031 9 10 9 L 11 9 L 11 8 C 11 6.882813 11.882813 6 13 6 Z M 19 6 C 20.117188 6 21 6.882813 21 8 L 21 9 L 22 9 C 23.667969 9 25 10.332031 25 12 C 25 12.214844 24.960938 12.421875 24.90625 12.65625 L 24.8125 13.15625 L 25.125 13.53125 C 25.679688 14.226563 26 15.0625 26 16 C 26 17.199219 25.488281 18.269531 24.65625 19 C 23.972656 18.394531 23.101563 18 22.125 18 C 21.179688 18 20.328125 18.335938 19.65625 18.90625 L 20.9375 20.4375 C 21.261719 20.164063 21.660156 20 22.125 20 C 23.089844 20 23.859375 20.722656 23.96875 21.65625 C 23.886719 22.972656 22.835938 24 21.5 24 C 21.410156 24 21.300781 23.996094 21.125 23.96875 L 20.15625 23.8125 L 19.96875 24.78125 C 19.84375 25.484375 19.246094 26 18.5 26 C 17.660156 26 17 25.339844 17 24.5 L 17 13.96875 C 17.839844 14.609375 18.867188 15 20 15 L 20 13 C 18.332031 13 17 11.667969 17 10 L 17 8 C 17 6.882813 17.882813 6 19 6 Z"/>
        </g> 
        </svg>
      </div>

      <div class="brandText">
        <div class="brandName">ResumeAI</div>
        <div class="brandSub">Resume Analysis Report</div>
      </div>
    </div>

    <div class="sub">${esc(resume.originalName || "Resume")} • ${esc(created)}</div>

    <div class="pillrow">
      <span class="pill">${esc(fileTypeLabel)}</span>
      <span class="pill">${esc(modeLabel)}</span>
      ${resume.aiModel ? `<span class="pill">${esc(resume.aiModel)}</span>` : ``}
      <span class="pill">${esc(resume.jobCategory || "-")}</span>
      <span class="pill">${esc(resume.jobRole || "-")}</span>
    </div>
  </div>

  <div class="scoreBox">
    <div class="scoreTop">
      <div class="scoreValue">${Number.isFinite(score) ? score : 0}</div>
      <div class="scoreOutOf">/100</div>
    </div>
    <div class="scoreTag">${esc(scoreTag)}</div>
    <div class="muted">Overall resume strength</div>
  </div>
</div>

  <div class="grid">
    <div>
      <div class="card">
        <div class="cardTitle">Breakdown</div>

        <div class="barRow">
          <div class="barLabel">Tone/Style</div>
          <div class="barWrap"><div class="barFill" style="width:${Math.max(0, Math.min(100, tone))}%"></div></div>
          <div class="barVal">${Math.max(0, Math.min(100, tone))}</div>
        </div>

        <div class="barRow">
          <div class="barLabel">Content</div>
          <div class="barWrap"><div class="barFill" style="width:${Math.max(0, Math.min(100, content))}%"></div></div>
          <div class="barVal">${Math.max(0, Math.min(100, content))}</div>
        </div>

        <div class="barRow">
          <div class="barLabel">Structure</div>
          <div class="barWrap"><div class="barFill" style="width:${Math.max(0, Math.min(100, structure))}%"></div></div>
          <div class="barVal">${Math.max(0, Math.min(100, structure))}</div>
        </div>

        <div class="barRow">
          <div class="barLabel">Skills</div>
          <div class="barWrap"><div class="barFill" style="width:${Math.max(0, Math.min(100, skills))}%"></div></div>
          <div class="barVal">${Math.max(0, Math.min(100, skills))}</div>
        </div>

        <div class="muted">Scores are 0–100. Higher is better.</div>
      </div>

      <div class="card section">
        <div class="cardTitle">Summary</div>
        <div class="text">${esc(resume.summary?.summaryPrimary || "")}</div>
        <div class="text" style="margin-top:8px">${esc(resume.summary?.summarySecondary || "")}</div>
      </div>

      <div class="card section">
        <div class="cardTitle">Feedback</div>
        <div class="text">${esc(resume.feedback || "")}</div>
      </div>
    </div>

    <div>
      <div class="card">
        <div class="cardTitle">Details</div>
        <div class="kv">
          <div class="k">Job Category</div><div class="v">${esc(resume.jobCategory || "-")}</div>
          <div class="k">Job Role</div><div class="v">${esc(resume.jobRole || "-")}</div>
          <div class="k">Mode</div><div class="v">${esc(resume.mode || "standard")}</div>
          <div class="k">AI Model</div><div class="v">${esc(resume.aiModel || "-")}</div>
          <div class="k">File Type</div><div class="v">${esc(fileTypeLabel)}</div>
          <div class="k">Created</div><div class="v">${esc(created || "-")}</div>
        </div>
      </div>

      <div class="card section">
        <div class="cardTitle">Tips</div>
        <div class="text">• Add measurable achievements (numbers, %, impact).</div>
        <div class="text">• Match keywords from the job description.</div>
        <div class="text">• Keep formatting consistent and ATS-friendly.</div>
      </div>
    </div>
  </div>

</body>
</html>`;

    const browser = await puppeteer.launch({
      headless: "new",
      // (optional later for some hosting): args: ["--no-sandbox", "--disable-setuid-sandbox"]
    });

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });

    const pdfBuffer = await page.pdf({
     format: "A4",
     printBackground: true,
     margin: { top: "12mm", right: "10mm", bottom: "12mm", left: "10mm" }
    });

    await browser.close();

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="resume-report-${id}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    console.error("PDF route error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/* ============================= */
/* DELETE RESUME */
/* ============================= */

router.delete("/:id", async (req, res) => {
  try {
    if (!req.isAuthenticated())
      return res.status(401).json({ message: "Not logged in" });

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ message: "Invalid resume id" });

    const resume = await Resume.findOne({ _id: id, userId: req.user._id });
    if (!resume) return res.status(404).json({ message: "Resume not found" });

    // delete file from uploads folder (optional)
    if (resume.filePath && fs.existsSync(resume.filePath)) {
      fs.unlinkSync(resume.filePath);
    }

    await Resume.deleteOne({ _id: resume._id });

    return res.json({ message: "Deleted successfully" });
  } catch (err) {
    console.error("DELETE /api/resume/:id error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!req.isAuthenticated())
      return res.status(401).json({ message: "Not logged in" });

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ message: "Invalid resume id" });

    const resume = await Resume.findOne({ _id: id, userId: req.user._id });
    if (!resume) return res.status(404).json({ message: "Resume not found" });

    return res.json(resume);
  } catch (err) {
    console.error("GET /api/resume/:id error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/* ============================= */
/* ANALYZE ROUTE */
/* ============================= */

router.post("/analyze", upload.single("resume"), async (req, res) => {
  try {
    if (!req.isAuthenticated())
      return res.status(401).json({ message: "Not logged in" });

    if (!req.file)
      return res.status(400).json({ message: "Resume file is required" });

    const { jobCategory, jobRole, mode, aiModel } = req.body;

    if (!jobCategory || !jobRole)
      return res.status(400).json({ message: "Job category and role are required" });

    const selectedMode = (mode || "standard").toLowerCase();

    let score = 0;
    let breakdown = null;
    let summary = null;
    let feedback = "";

    const resumeText = await extractResumeText(req.file.path, req.file.mimetype, req.file.originalname);

    if (selectedMode === "ai") {
      const ai = await aiAnalyze(resumeText, jobCategory, jobRole);

      score = ai.overallScore;
      breakdown = {
        toneStyle: ai.toneStyle,
        content: ai.content,
        structure: ai.structure,
        skills: ai.skills
      };
      summary = {
        summaryPrimary: ai.summaryPrimary,
        summarySecondary: ai.summarySecondary
      };
      feedback = "AI analysis completed";
} else {
  const text = resumeText.toLowerCase();

  const skillsForRole = roleSkills[jobRole] || [];
  const match = keywordMatchScore(text, skillsForRole);

  /* ============================= */
  /* 1️⃣ SKILLS SCORE (40%) */
  /* ============================= */
  const skillsScore = match.score;

  /* ============================= */
  /* 2️⃣ STRUCTURE SCORE (20%) */
  /* ============================= */
  let structureScore = 30;

  if (text.includes("experience")) structureScore += 20;
  if (text.includes("education")) structureScore += 20;
  if (text.includes("skills")) structureScore += 15;
  if (text.includes("project")) structureScore += 15;

  structureScore = clampScore(structureScore);

  /* ============================= */
  /* 3️⃣ CONTENT QUALITY (20%) */
  /* ============================= */
  const wordCount = text.split(/\s+/).length;
  let contentScore = 40;

  if (wordCount > 250) contentScore = 60;
  if (wordCount > 400) contentScore = 75;
  if (wordCount > 600) contentScore = 90;

  contentScore = clampScore(contentScore);

  /* ============================= */
  /* 4️⃣ PROFESSIONAL TONE (20%) */
  /* ============================= */

  let toneScore = 50;

  // Email detection
  const emailRegex = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
  if (emailRegex.test(text)) toneScore += 10;

  // Phone detection
  const phoneRegex = /\b\d{10}\b/;
  if (phoneRegex.test(text)) toneScore += 10;

  // Bullet points
  if (text.includes("•") || text.includes("- ")) toneScore += 10;

  // Quantified achievements (% or numbers)
  if (text.match(/\d+%/) || text.match(/\d+\s*(users|clients|projects|years)/))
    toneScore += 10;

  toneScore = clampScore(toneScore);

  /* ============================= */
  /* FINAL WEIGHTED SCORE */
  /* ============================= */

  score = clampScore(
    (skillsScore * 0.4) +
    (structureScore * 0.2) +
    (contentScore * 0.2) +
    (toneScore * 0.2)
  );

  breakdown = {
    toneStyle: toneScore,
    content: contentScore,
    structure: structureScore,
    skills: skillsScore
  };

  summary = {
    summaryPrimary: `Matched ${match.matched.length}/${skillsForRole.length} role-specific skills.`,
    summarySecondary: match.matched.length
      ? `Detected strong keywords like: ${match.matched.slice(0, 5).join(", ")}.`
      : "No strong role-specific keywords found. Add more relevant skills."
  };

  feedback = "Standard ATS analysis completed.";
}
    
  
    const newResume = await Resume.create({
      userId: req.user._id,
      jobCategory,
      jobRole,
      mode: selectedMode,
      aiModel: selectedMode === "ai" ? aiModel : undefined,
      originalName: req.file.originalname,
      fileType: req.file.mimetype,
      filePath: req.file.path,
      score,
      feedback,
      breakdown,
      summary
    });

    res.json({
      resumeId: newResume._id,
      score,
      breakdown,
      summary
    });

    

  } 
  catch (err) {
  console.error("POST /analyze error status:", err?.status);
  console.error("POST /analyze error message:", err?.message);
  console.error("POST /analyze error body:", err?.response?.data);
  console.error(err);

  return res.status(500).json({ message: err?.message || "Server error" });
}
});

module.exports = router;