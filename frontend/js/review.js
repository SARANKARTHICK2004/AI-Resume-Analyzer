/* ============================= */
/* REVIEW.JS (CLEAN + BACKEND)   */
/* Source of truth: GET /api/resume/:id */
/* ============================= */

function goBack() {
  window.location.href = "upload.html";
}

/* ---------- Helpers ---------- */
function getScoreColor(score) {
  if (score >= 80) return "#2ba184"; // Strong
  if (score >= 60) return "#2563eb"; // Good
  if (score >= 40) return "#f97316"; // Improve
  return "#b42318";                  // Needs Work
}

function setBadge(card, score) {
  const badge = card.querySelector(".badge");
  const scoreElement = card.querySelector(".score-value");
  if (!badge || !scoreElement) return;

  // reset classes
  badge.classList.remove("strong", "good", "improve", "work");
  scoreElement.classList.remove("score-strong", "score-good", "score-improve", "score-work");

  if (score >= 80) {
    badge.textContent = "Strong";
    badge.classList.add("strong");
    scoreElement.classList.add("score-strong");
  } else if (score >= 60) {
    badge.textContent = "Good";
    badge.classList.add("good");
    scoreElement.classList.add("score-good");
  } else if (score >= 40) {
    badge.textContent = "Needs Improvement";
    badge.classList.add("improve");
    scoreElement.classList.add("score-improve");
  } else {
    badge.textContent = "Needs Work";
    badge.classList.add("work");
    scoreElement.classList.add("score-work");
  }
}

function animateArcAndNumber(overall) {
  const scoreValue = document.getElementById("scoreValue");
  const progressArc = document.getElementById("progressArc");
  if (!scoreValue || !progressArc) return;

  const arcLength = progressArc.getTotalLength();
  progressArc.style.strokeDasharray = arcLength;
  progressArc.style.strokeDashoffset = arcLength;

  const duration = 1600;
  let startTime = null;

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function tick(timestamp) {
    if (!startTime) startTime = timestamp;

    const progress = timestamp - startTime;
    const p = Math.min(progress / duration, 1);
    const eased = easeOutCubic(p);

    const current = Math.round(eased * overall);
    scoreValue.textContent = current;
    scoreValue.style.color = getScoreColor(current);

    const offset = arcLength * (1 - current / 100);
    progressArc.style.strokeDashoffset = offset;

    if (p < 1) requestAnimationFrame(tick);
    else scoreValue.textContent = overall;
  }

  requestAnimationFrame(tick);
}

function setSummaryIcon(overallScore) {
  const summaryStatusIcon = document.getElementById("summaryStatusIcon");
  if (!summaryStatusIcon) return;

  if (overallScore >= 70) {
    summaryStatusIcon.innerHTML = `
<svg width="32" height="32" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="40" height="40" rx="10" fill="url(#bgGradient)"/>
  <path d="M25 11.34C26.508 12.21 27.763 13.46 28.64 14.965C29.517 16.47 29.986 18.178 30 19.919C30.014 21.661 29.573 23.376 28.72 24.895C27.868 26.413 26.633 27.683 25.139 28.578C23.645 29.473 21.943 29.963 20.202 29.998C18.461 30.033 16.741 29.613 15.212 28.779C13.683 27.945 12.398 26.726 11.485 25.243C10.572 23.76 10.061 22.065 10.005 20.324L10 20L10.005 19.676C10.061 17.949 10.564 16.266 11.464 14.791C12.364 13.316 13.631 12.099 15.141 11.26C16.651 10.42 18.353 9.986 20.081 10C21.809 10.014 23.504 10.476 25 11.34ZM23.707 17.293C23.535 17.121 23.306 17.017 23.063 17.002C22.82 16.987 22.58 17.061 22.387 17.21L22.293 17.293L19 20.585L17.707 19.293C17.535 19.121 17.306 19.017 17.063 19.002C16.82 18.987 16.58 19.061 16.387 19.21C16.214 19.383 16.111 19.612 16.096 19.855C16.081 20.098 16.155 20.338 16.304 20.531L18.293 22.707C18.469 22.926 18.778 23 19 23C19.222 23 19.531 22.926 19.707 22.707L23.707 18.707C23.88 18.535 23.983 18.306 23.998 18.063C24.013 17.82 23.939 17.58 23.79 17.387Z"
        fill="white"/>
  <defs>
    <linearGradient id="bgGradient" x1="20" y1="0" x2="20" y2="40">
      <stop stop-color="#68D1BF"/>
      <stop offset="1" stop-color="#35746E"/>
    </linearGradient>
  </defs>
</svg>`;
  } else {
    summaryStatusIcon.innerHTML = `
<svg width="32" height="32" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="40" height="40" rx="10" fill="url(#bgGradientRed)"/>
  <path d="M20 10C25.523 10 30 14.475 30 19.996C30 25.521 25.523 30 20 30C14.477 30 10 25.521 10 19.996C10 14.475 14.477 10 20 10Z"
        fill="white" fill-opacity="25.08"/>
  <rect x="19" y="15" width="2" height="6" rx="1" fill="#F47A75"/>
  <circle cx="20" cy="23.5" r="1.2" fill="#F47A75"/>
  <defs>
    <linearGradient id="bgGradientRed" x1="20" y1="0" x2="20" y2="40">
      <stop stop-color="#F47A75"/>
      <stop offset="1" stop-color="#B52620"/>
    </linearGradient>
  </defs>
</svg>`;
  }
}

/* ============================= */
/* MAIN */
/* ============================= */
document.addEventListener("DOMContentLoaded", async () => {

  const downloadBtn = document.getElementById("downloadReportBtn");

downloadBtn?.addEventListener("click", async () => {

  // get resume id from URL
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  if (!id) {
    alert("Resume ID not found");
    return;
  }

  try {
    const response = await fetch(
      `http://localhost:5000/api/resume/${id}/report.pdf`,
      {
        credentials: "include"
      }
    );

    if (!response.ok) {
      alert("Download failed");
      return;
    }

    const blob = await response.blob();

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resume-report.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);

  } catch (err) {
    console.error(err);
    alert("Network error");
  }
});

  // 1) Accordion (breakdown cards)
  document.querySelectorAll(".breakdown-card .card-header").forEach(header => {
    header.addEventListener("click", () => {
      header.closest(".breakdown-card")?.classList.toggle("active");
    });
  });

  // 2) Detailed accordion
  const detailedCards = document.querySelectorAll(".detailedbreakdown-card");
  detailedCards.forEach(card => {
    const header = card.querySelector(".breakdown-header");
    if (!header) return;
    header.addEventListener("click", () => {
      detailedCards.forEach(c => c !== card && c.classList.remove("active"));
      card.classList.toggle("active");
    });
  });


  // 4) Get resumeId from URL
  const params = new URLSearchParams(window.location.search);
  const resumeId = params.get("id");
  if (!resumeId) {
    alert("Invalid Resume ID");
    return;
  }

  // 5) Fetch from backend (single source of truth)
let data;
try {
  const url = `/api/resume/${encodeURIComponent(resumeId)}`;
  const res = await fetch(url, { credentials: "include" });

  const raw = await res.text();
  console.log("GET", url, "status:", res.status, raw);

  if (!res.ok) {
    alert(`Error loading review page (${res.status})`);
    return;
  }

  data = JSON.parse(raw);
} catch (err) {
  console.error("Review load failed:", err);
  alert("Error loading review page");
  return;
}

  // 6) Normalize values
  const overallScore = Number(data.score ?? 0);
  const breakdown = data.breakdown || {
    toneStyle: overallScore,
    content: overallScore,
    structure: overallScore,
    skills: overallScore
  };
  const summary = data.summary || {
    summaryPrimary: "",
    summarySecondary: ""
  };

  // 7) Fill overall score (number + arc)
  const summaryScoreEl = document.getElementById("summaryScore");
  if (summaryScoreEl) summaryScoreEl.textContent = `${overallScore}/100`;
  animateArcAndNumber(overallScore);
  setSummaryIcon(overallScore);

  // 8) Fill breakdown cards
  const breakdownCards = document.querySelectorAll(".breakdown-card");
  const vals = [
    Number(breakdown.toneStyle ?? overallScore),
    Number(breakdown.content ?? overallScore),
    Number(breakdown.structure ?? overallScore),
    Number(breakdown.skills ?? overallScore)
  ];

  breakdownCards.forEach((card, idx) => {
    const v = vals[idx] ?? overallScore;
    card.dataset.score = String(v);

    const scoreValueEl = card.querySelector(".score-value");
    if (scoreValueEl) scoreValueEl.textContent = String(v);

    setBadge(card, v);
  });

  // 9) AI Insight Summary (from backend)

// 9) Insight Logic (always visible)
let insightPrimaryEl = document.getElementById("insightPrimary");
let insightSecondaryEl = document.getElementById("insightSecondary");

// If missing in HTML, create and append them automatically
const insightWrap = document.querySelector(".insight-summary") 
  || document.querySelector(".ai-summary") 
  || document.querySelector(".summary-right") 
  || document.querySelector(".summary-text") 
  || document.querySelector(".ai-summary-card") 
  || document.querySelector(".summary-card");

if ((!insightPrimaryEl || !insightSecondaryEl) && insightWrap) {
  if (!insightPrimaryEl) {
    insightPrimaryEl = document.createElement("p");
    insightPrimaryEl.id = "insightPrimary";
    insightPrimaryEl.className = "insight-primary";
    insightWrap.appendChild(insightPrimaryEl);
  }
  if (!insightSecondaryEl) {
    insightSecondaryEl = document.createElement("p");
    insightSecondaryEl.id = "insightSecondary";
    insightSecondaryEl.className = "insight-secondary";
    insightWrap.appendChild(insightSecondaryEl);
  }
}

// Compute weakest area from breakdown cards
let lowest = 101;
let weakest = "";

breakdownCards.forEach(card => {
  const s = parseInt(card.dataset.score || "0", 10);
  const title = card.querySelector(".card-title")?.childNodes?.[0]?.textContent?.trim() || "";
  if (s < lowest) {
    lowest = s;
    weakest = title;
  }
});

const gain = Math.round((100 - lowest) * 0.2);

// Set text + force visible
if (insightPrimaryEl) {
  insightPrimaryEl.innerHTML = `Your weakest area is <strong>${weakest} (${lowest}/100)</strong>.`;
  insightPrimaryEl.style.display = "block";
  insightPrimaryEl.style.opacity = "1";
}

if (insightSecondaryEl) {
  insightSecondaryEl.innerHTML = `
    <span class="insight-secondary-content">
      <svg class="insight-icon" viewBox="0 0 24 24" fill="none"
           stroke="#10b981" stroke-width="2"
           stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 5l-7 7-6-3-5 6"></path>
        <path d="M16 5h5v5"></path>
        <line x1="3" y1="19" x2="21" y2="19"></line>
      </svg>
      Improving this section could increase your overall score by approximately +${gain} points.
    </span>
  `;
}

/* ========================================= */
/* FORCE UPDATE BOTTOM DETAILED SCORES      */
/* ========================================= */

setTimeout(() => {
  const topCards = document.querySelectorAll(".breakdown-card");
  const scoreMap = {};

  // Get scores from TOP cards
  topCards.forEach(card => {
    const title = card.querySelector(".card-title")
      ?.childNodes?.[0]?.textContent?.trim();

    const score = parseInt(
      card.querySelector(".score-value")?.textContent || "0",
      10
    );

    if (title) {
      scoreMap[title] = score;
    }
  });

  // Update BOTTOM cards
  document.querySelectorAll(".detailedbreakdown-card").forEach(card => {
    const title = card.querySelector("h3")?.textContent?.trim();
    if (!title) return;

    const score = scoreMap[title];
    if (score == null) return;

    const badge = card.querySelector(".score-badge");
    if (!badge) return;

    const infoIcon = badge.querySelector(".info-icon");

    badge.innerHTML =
      `${infoIcon ? infoIcon.outerHTML : ""}${score}/100`;

    if (score >= 80) {
  badge.classList.add("success");
} else if (score >= 60) {
  badge.classList.add("good");
} else if (score >= 40) {
  badge.classList.add("warning");
} else {
  badge.classList.add("danger");
}
  });

}, 100); // small delay ensures top cards finished updating

});


const scrollBtn = document.getElementById("scrollBtn");

if (scrollBtn) {

  const icon = document.getElementById("scrollIcon");

  function updateArrowDirection() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;

    // If near bottom → show UP arrow
    if (scrollTop > docHeight - 100) {
      scrollBtn.classList.add("up");
    } else {
      scrollBtn.classList.remove("up");
    }
  }

  scrollBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();

    const isGoingUp = scrollBtn.classList.contains("up");

    if (isGoingUp) {
      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    } else {
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "smooth"
      });
    }
  });

  window.addEventListener("scroll", updateArrowDirection);

  // Run once on load
  updateArrowDirection();
}

