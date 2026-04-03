/* ============================= */
/* UPLOAD.JS (CLEAN + BACKEND)   */
/* ============================= */

document.addEventListener("DOMContentLoaded", () => {
  /* ============================= */
  /* ELEMENTS */
  /* ============================= */
  const form = document.getElementById("resumeForm");

  const uploadBox = document.getElementById("uploadBox");
  const uploadCenter = document.querySelector(".upload-center");

  const fileInput = document.getElementById("fileInput");

  const fileInfoBox = document.getElementById("fileInfoBox");
  const fileTypeIcon = document.getElementById("fileTypeIcon");
  const fileInfoName = document.getElementById("fileInfoName");
  const fileInfoSize = document.getElementById("fileInfoSize");
  const deleteBtn = document.getElementById("deleteFileBtn");

  const browseBtn = document.querySelector(".browse-btn");

  const jobCategory = document.getElementById("jobCategory");
  const jobRole = document.getElementById("jobRole");

  const roleTitle = document.getElementById("roleTitle");
  const roleDesc = document.getElementById("roleDesc");
  const skillsText = document.getElementById("skillsText");

  const analyzeBtn = document.querySelector(".analyze-btn");

  // Toggle
  const toggleButtons = document.querySelectorAll(".toggle-btn");
  const aiContent = document.getElementById("aiContent"); // your AI section container
  const aiModel = document.getElementById("aiModel");

  // Error spans
  const categoryError = document.getElementById("categoryError");
  const roleError = document.getElementById("roleError");
  const modelError = document.getElementById("modelError");

  // Navbar scroll button
  const navUploadBtn = document.querySelector(".upload-btn");

  /* ============================= */
  /* JOB DATA (keep yours) */
  /* ============================= */
  const jobData = {
    tech: {
      "Frontend Developer": {
        desc: "Create user interfaces and implement visual elements for modern web applications.",
        skills: ["HTML", "CSS", "JS", "React", "Angular", "Vue.js", "UI/UX", "Responsive Design"]
      },
      "Backend Developer": {
        desc: "Build scalable and secure server-side systems and APIs.",
        skills: ["Node.js", "Databases", "REST APIs", "Authentication", "Cloud Services"]
      },
      "Full Stack Developer": {
        desc: "Handles both frontend and backend development of web applications.",
        skills: ["HTML", "CSS", "JS", "React", "Angular", "Databases", "Deployment (Vercel/AWS)"]
      }
    },
    design: {
      "UI Designer": {
        desc: "Designs visual layouts and interfaces for websites and apps.",
        skills: ["Figma / Adobe XD", "Wireframing", "Typography", "Color Theory", "UI Principles"]
      },
      "UX Designer": {
        desc: "Improves user experience by researching and optimizing product usability.",
        skills: ["User Research", "Prototyping", "Usability Testing", "Interaction Design", "IA"]
      },
      "Graphic Designer": {
        desc: "Creating logos, social media graphics, advertisements, and print layouts (like brochures or magazines).",
        skills: ["Typography", "Branding", "Adobe Creative Suite", "Composition"]
      }
    },
    DigitalMarketing: {
      "SEO Specialist": {
        desc: "Improves website visibility on search engines.",
        skills: ["Keyword Research", "Google Analytics", "On/Off-page SEO", "Content Optimization", "Technical SEO"]
      },
      "SocialMedia Manager": {
        desc: "Manages brand presence across social media platforms.",
        skills: ["Content Creation", "Campaign Strategy", "Analytics", "Canva / Adobe tools", "LinkedIn/Instagram"]
      },
      "Content Marketer/Copywriter": {
        desc: "Writing blogs, newsletters, and video scripts that educate or entertain while subtly promoting a brand.",
        skills: ["Copywriting", "Storytelling", "Content Strategy", "CMS Mastery"]
      }
    },
    Data: {
      "Data Analyst": {
        desc: "Analyzes data to find insights and supports business decisions.",
        skills: ["Excel", "SQL", "Power BI/Tableau", "Python (Pandas)", "Statistics"]
      },
      "Data Scientist": {
        desc: "Builds predictive models and machine learning systems.",
        skills: ["Python/R", "ML", "Scikit-learn", "Data Cleaning", "Deep Learning basics"]
      },
      "AI/ML Engineer": {
        desc: "Designs and deploys machine learning models into production.",
        skills: ["Python", "ML Algorithms", "NLP/CV", "Model Deployment", "API Integration"]
      }
    },
    ITSupport: {
      "System Administrator": {
        desc: "Maintains and manages IT infrastructure and servers.",
        skills: ["Windows/Linux", "Networking", "Cloud Platforms", "Security", "Troubleshooting"]
      },
      "CyberSecurity Analyst": {
        desc: "Protects systems and networks from cyber threats.",
        skills: ["Network Security", "Firewalls", "Risk Assessment", "Incident Response", "Ethical Hacking basics"]
      },
      "Network Engineer": {
        desc: "Designing and maintaining the physical and virtual networks that keep the business connected.",
        skills: ["CCNA/Network+Concepts", "Hardware Configuration", "Monitoring"]
      }
    }
  };

  /* ============================= */
  /* HELPERS */
  /* ============================= */
  const isAIActive = () =>
    document.querySelector(".toggle-btn.active")?.textContent.includes("AI");

  function showError(field, errorSpan) {
    if (!field || !errorSpan) return;
    field.classList.add("field-error");
    errorSpan.style.display = "block";
    field.scrollIntoView({ behavior: "smooth", block: "center" });

    setTimeout(() => {
      const container = field.closest(".field") || field.closest(".form-field");
      if (container) {
        container.classList.add("shake");
        setTimeout(() => container.classList.remove("shake"), 400);
      }
    }, 500);
  }

  function clearErrors() {
    [jobCategory, jobRole, aiModel].forEach(el => el?.classList.remove("field-error"));
    document.querySelectorAll(".error-text").forEach(el => (el.style.display = "none"));
    document.querySelectorAll(".field, .form-field").forEach(el => el.classList.remove("shake"));
  }

  function loadRoles(category) {
    jobRole.innerHTML = "";

    const def = document.createElement("option");
    def.value = "";
    def.textContent = "Select Role";
    def.disabled = true;
    def.selected = true;
    jobRole.appendChild(def);

    if (!jobData[category]) return;

    Object.keys(jobData[category]).forEach(role => {
      const opt = document.createElement("option");
      opt.value = role;
      opt.textContent = role;
      jobRole.appendChild(opt);
    });
  }

  function updatePreview(category, role) {
    if (!jobData[category] || !jobData[category][role]) return;
    const d = jobData[category][role];

    const preview = document.getElementById("jobPreview");
    preview?.classList.add("fade");

    setTimeout(() => {
      if (roleTitle) roleTitle.textContent = role;
      if (roleDesc) roleDesc.textContent = d.desc;
      if (skillsText) skillsText.textContent = d.skills.join(", ");
      preview?.classList.remove("fade");
    }, 200);
  }

  function popupError(message) {
    // Simple safe popup (you can replace with your custom modal UI)
    alert(message || "Something went wrong while analyzing resume.");
  }

  // =============================
// FILE ICON SVGs (YOUR PDF SVG)
// =============================
const PDF_SVG = `
<svg width="34" height="34" viewBox="-4 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M25.6686 26.0962C25.1812 26.2401 24.4656 26.2563 23.6984 26.145C22.875 26.0256 22.0351 25.7739 21.2096 25.403C22.6817 25.1888 23.8237 25.2548 24.8005 25.6009C25.0319 25.6829 25.412 25.9021 25.6686 26.0962ZM17.4552 24.7459C17.3953 24.7622 17.3363 24.7776 17.2776 24.7939C16.8815 24.9017 16.4961 25.0069 16.1247 25.1005L15.6239 25.2275C14.6165 25.4824 13.5865 25.7428 12.5692 26.0529C12.9558 25.1206 13.315 24.178 13.6667 23.2564C13.9271 22.5742 14.193 21.8773 14.468 21.1894C14.6075 21.4198 14.7531 21.6503 14.9046 21.8814C15.5948 22.9326 16.4624 23.9045 17.4552 24.7459ZM14.8927 14.2326C14.958 15.383 14.7098 16.4897 14.3457 17.5514C13.8972 16.2386 13.6882 14.7889 14.2489 13.6185C14.3927 13.3185 14.5105 13.1581 14.5869 13.0744C14.7049 13.2566 14.8601 13.6642 14.8927 14.2326ZM9.63347 28.8054C9.38148 29.2562 9.12426 29.6782 8.86063 30.0767C8.22442 31.0355 7.18393 32.0621 6.64941 32.0621C6.59681 32.0621 6.53316 32.0536 6.44015 31.9554C6.38028 31.8926 6.37069 31.8476 6.37359 31.7862C6.39161 31.4337 6.85867 30.8059 7.53527 30.2238C8.14939 29.6957 8.84352 29.2262 9.63347 28.8054ZM27.3706 26.1461C27.2889 24.9719 25.3123 24.2186 25.2928 24.2116C24.5287 23.9407 23.6986 23.8091 22.7552 23.8091C21.7453 23.8091 20.6565 23.9552 19.2582 24.2819C18.014 23.3999 16.9392 22.2957 16.1362 21.0733C15.7816 20.5332 15.4628 19.9941 15.1849 19.4675C15.8633 17.8454 16.4742 16.1013 16.3632 14.1479C16.2737 12.5816 15.5674 11.5295 14.6069 11.5295C13.948 11.5295 13.3807 12.0175 12.9194 12.9813C12.0965 14.6987 12.3128 16.8962 13.562 19.5184C13.1121 20.5751 12.6941 21.6706 12.2895 22.7311C11.7861 24.0498 11.2674 25.4103 10.6828 26.7045C9.04334 27.3532 7.69648 28.1399 6.57402 29.1057C5.8387 29.7373 4.95223 30.7028 4.90163 31.7107C4.87693 32.1854 5.03969 32.6207 5.37044 32.9695C5.72183 33.3398 6.16329 33.5348 6.6487 33.5354C8.25189 33.5354 9.79489 31.3327 10.0876 30.8909C10.6767 30.0029 11.2281 29.0124 11.7684 27.8699C13.1292 27.3781 14.5794 27.011 15.985 26.6562L16.4884 26.5283C16.8668 26.4321 17.2601 26.3257 17.6635 26.2153C18.0904 26.0999 18.5296 25.9802 18.976 25.8665C20.4193 26.7844 21.9714 27.3831 23.4851 27.6028C24.7601 27.7883 25.8924 27.6807 26.6589 27.2811C27.3486 26.9219 27.3866 26.3676 27.3706 26.1461ZM30.4755 36.2428C30.4755 38.3932 28.5802 38.5258 28.1978 38.5301H3.74486C1.60224 38.5301 1.47322 36.6218 1.46913 36.2428L1.46884 3.75642C1.46884 1.6039 3.36763 1.4734 3.74457 1.46908H20.263L20.2718 1.4778V7.92396C20.2718 9.21763 21.0539 11.6669 24.0158 11.6669H30.4203L30.4753 11.7218L30.4755 36.2428ZM28.9572 10.1976H24.0169C21.8749 10.1976 21.7453 8.29969 21.7424 7.92417V2.95307L28.9572 10.1976ZM31.9447 36.2428V11.1157L21.7424 0.871022V0.823357H21.6936L20.8742 0H3.74491C2.44954 0 0 0.785336 0 3.75711V36.2435C0 37.5427 0.782956 40 3.74491 40H28.2001C29.4952 39.9997 31.9447 39.2143 31.9447 36.2428Z"
        fill="#EB5757"/>
</svg>
`;

const DOCX_SVG = `
<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="wordGrad" x1="4.5" y1="8" x2="14" y2="24" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#2368c4"/>
      <stop offset="0.5" stop-color="#1a5dbe"/>
      <stop offset="1" stop-color="#1146ac"/>
    </linearGradient>
  </defs>
  <path d="M28.8 3H9.7A1.2 1.2 0 0 0 8.5 4.2V9.5L19.6 12.8 30 9.5V4.2A1.2 1.2 0 0 0 28.8 3Z" fill="#41a5ee"/>
  <path d="M30 9.5H8.5V16l11.1 2L30 16Z" fill="#2b7cd3"/>
  <path d="M8.5 16v6.5l10.4 1.3L30 22.5V16Z" fill="#185abd"/>
  <path d="M9.7 29h19.1A1.2 1.2 0 0 0 30 27.8V22.5H8.5v5.3A1.2 1.2 0 0 0 9.7 29Z" fill="#103f91"/>

  <path d="M3.2 8.9h11.9a1.2 1.2 0 0 1 1.2 1.2v11.9a1.2 1.2 0 0 1-1.2 1.2H3.2A1.2 1.2 0 0 1 2 22V10.1a1.2 1.2 0 0 1 1.2-1.2Z" fill="url(#wordGrad)"/>

  <path d="M6.9 18c.02.18.04.34.05.48h.03c.01-.13.03-.29.07-.47l.09-.47 1.25-5.4h1.62l1.3 5.33c.07.29.12.63.16 1h.02c.02-.28.06-.6.14-.98l1.04-5.36h1.48l-1.83 7.74h-1.73l-1.24-5.13c-.04-.15-.08-.34-.12-.58-.04-.24-.07-.41-.08-.52h-.02c-.01.19-.04.38-.08.56-.04.25-.07.43-.1.55L7.78 19.87H6.02L4.19 12.13h1.5l1.13 5.42c.04.16.06.31.08.45Z" fill="#fff"/>
</svg>
`;

/* ============================= */
    /* FILE INFO BOX SYSTEM */
/* ============================= */

// Hide initially
if (fileInfoBox) fileInfoBox.style.display = "none";

// Save original upload box content for reset
const defaultUploadHTML = uploadCenter?.innerHTML || "";

// Format file size
function formatFileSize(bytes) {
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;

  const kb = Math.ceil(bytes / 1024);
  return `${kb} KB`;
}

// Get file icon
function getFileIcon(ext) {
  return `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"
            stroke="rgba(255,255,255,0.85)" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M14 2v5h5"
            stroke="rgba(255,255,255,0.85)" stroke-width="1.6" stroke-linejoin="round"/>
      <text x="12" y="13" text-anchor="middle"
            font-size="7" font-family="Inter"
            fill="rgba(255,255,255,0.9)">
            ${ext.toUpperCase()}
      </text>
    </svg>
  `;
}

// Show file info
function showFileInfo(file) {
  if (!file) return;

  const ext = (file.name.split(".").pop() || "").toLowerCase();

  // choose icon
  if (ext === "pdf") {
    fileTypeIcon.innerHTML = PDF_SVG;
  } else {
    fileTypeIcon.innerHTML = DOCX_SVG;
  }

  fileInfoName.textContent = file.name;

  // ✅ correct file size (KB / MB)
  fileInfoSize.textContent = formatFileSize(file.size);

  fileInfoBox.style.display = "flex";
}

// Reset upload UI
function resetUploadUI() {
  fileInput.value = "";
  fileInfoBox.style.display = "none";
  fileTypeIcon.innerHTML = "";
  fileInfoName.textContent = "";
  fileInfoSize.textContent = "";

  uploadCenter.innerHTML = defaultUploadHTML;
}

  /* ============================= */
  /* NAVBAR SCROLL */
  /* ============================= */
  if (navUploadBtn && uploadBox) {
    navUploadBtn.addEventListener("click", (e) => {
      e.preventDefault();
      uploadBox.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  /* ============================= */
  /* DROPDOWN ARROW ROTATE (safe) */
  /* ============================= */
  document.querySelectorAll(".select-box").forEach(select => {
    const wrapper = select.parentElement;
    select.addEventListener("click", (e) => {
      e.stopPropagation();
      document.querySelectorAll(".select-wrapper").forEach(w => {
        if (w !== wrapper) w.classList.remove("active");
      });
      wrapper.classList.toggle("active");
    });
  });

  document.addEventListener("click", () => {
    document.querySelectorAll(".select-wrapper").forEach(w => w.classList.remove("active"));
  });

  /* ============================= */
  /* TOGGLE STANDARD / AI */
  /* ============================= */
  toggleButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      toggleButtons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      if (aiContent) aiContent.style.display = isAIActive() ? "block" : "none";
      clearErrors();
    });
  });

  /* ============================= */
  /* ROLE SYSTEM */
  /* ============================= */
  jobCategory?.addEventListener("change", () => {
    const cat = jobCategory.value;
    if (!cat) return;

    loadRoles(cat);

    if (roleTitle) roleTitle.textContent = "Select a Role";
    if (roleDesc) roleDesc.textContent = "Please choose a specific role to view details.";
    if (skillsText) skillsText.textContent = "";
  });

  jobRole?.addEventListener("change", () => {
    const cat = jobCategory.value;
    const role = jobRole.value;
    if (!cat || !role) return;
    updatePreview(cat, role);
  });

  // auto remove errors on change
  [
    { el: jobCategory, err: categoryError },
    { el: jobRole, err: roleError },
    { el: aiModel, err: modelError }
  ].forEach(({ el, err }) => {
    if (!el) return;
    el.addEventListener("change", () => {
      el.classList.remove("field-error");
      if (err) err.style.display = "none";
      const container = el.closest(".field") || el.closest(".form-field");
      container?.classList.remove("shake");
    });
  });

  /* ============================= */
  /* FILE UPLOAD UI */
  /* ============================= */
  function handleFile(file) {
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];

    if (!allowedTypes.includes(file.type)) {
      popupError("Only PDF and DOCX files are allowed.");
      fileInput.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      popupError("File size must be under 5MB.");
      fileInput.value = "";
      return;
    }

    // Progress UI simulation
    if (!uploadCenter) return;
    uploadCenter.innerHTML = "";

    const progressContainer = document.createElement("div");
    progressContainer.classList.add("upload-status");

    progressContainer.innerHTML = `
      <div class="progress-text">Uploading Resume...</div>
      <div class="progress-bar"><div class="progress-fill"></div></div>
      <div class="progress-text" id="percentText">0%</div>
    `;

    uploadCenter.appendChild(progressContainer);

    const progressFill = progressContainer.querySelector(".progress-fill");
    const percentText = progressContainer.querySelector("#percentText");

    let progress = 0;
    const interval = setInterval(() => {
      progress += 1;
      if (progressFill) progressFill.style.width = progress + "%";
      if (percentText) percentText.textContent = progress + "%";

      if (progress >= 100) {
        clearInterval(interval);

        setTimeout(() => {
          uploadCenter.innerHTML = `
            <div class="upload-success-container">
              <div style="display:flex; flex-direction:column; align-items:center;">
                <div class="success-wrapper">
                  <svg viewBox="0 0 1024 1024" class="success-icon">
                    <path d="M512 64a448 448 0 110 896 448 448 0 010-896zm-55.808 536.384l-99.52-99.584a38.4 38.4 0 10-54.336 54.336l126.72 126.72a38.272 38.272 0 0054.336 0l262.4-262.464a38.4 38.4 0 10-54.272-54.336L456.192 600.384z"/>
                  </svg>
                </div>
                <div class="success-message-text">Resume Uploaded Successfully!</div>
              </div>
            </div>
          `;
          showFileInfo(file);
        }, 250);
      }
    }, 18);
  }

  if (browseBtn) {
    browseBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      fileInput?.click();
    });
  }

  if (uploadBox) {
    uploadBox.addEventListener("click", () => fileInput?.click());
    uploadBox.addEventListener("dragover", (e) => {
      e.preventDefault();
      uploadBox.classList.add("drag-active");
    });
    uploadBox.addEventListener("dragleave", () => uploadBox.classList.remove("drag-active"));
    uploadBox.addEventListener("drop", (e) => {
      e.preventDefault();
      uploadBox.classList.remove("drag-active");
      const file = e.dataTransfer.files?.[0];
      if (file) {
        fileInput.files = e.dataTransfer.files;
        handleFile(file);
      }
    });
  }

  fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) handleFile(file);
  });
  
  /* ============================= */
  /* ANALYZE (SUBMIT) */
  /* ============================= */
let isSubmitting = false; 

async function submitToBackend() {
  if (isSubmitting) return; 
  isSubmitting = true;

  clearErrors();

    const activeMode = isAIActive() ? "ai" : "standard";
    const category = jobCategory?.value;
    const role = jobRole?.value;
    const selectedModel = aiModel?.value;

    // Validation order (top to bottom)
    let ok = true;

    if (activeMode === "ai" && !selectedModel) {
      showError(aiModel, modelError);
      ok = false;
    }

    if (!category) {
      showError(jobCategory, categoryError);
      ok = false;
    }

    if (!role) {
      showError(jobRole, roleError);
      ok = false;
    }

    if (!fileInput?.files?.length) {
      popupError("Please upload your resume first.");
      ok = false;
    }

    if (!ok) return;

    // Loading UI (disable button)
    if (analyzeBtn) {
      analyzeBtn.disabled = true;
      analyzeBtn.classList.add("loading");

      const textSpan = analyzeBtn.querySelector(".btn-text");
      if (textSpan) textSpan.textContent = "Analyzing...";
    }

    try {
    const API_URL = "http://localhost:5000/api/resume/analyze"; 
// change port if your backend runs on 3000

const formData = new FormData();
formData.append("resume", fileInput.files[0]);

formData.append("jobCategory", category);
formData.append("jobRole", role);
formData.append("mode", activeMode);

if (activeMode === "ai") {
  formData.append("aiModel", selectedModel);
}

const response = await fetch(API_URL, {
  method: "POST",
  body: formData,
  credentials: "include" // IMPORTANT because you are using req.isAuthenticated()
});

const payload = await response.json().catch(() => ({}));

if (!response.ok) {
  popupError(payload.message || "Error analyzing resume. Try again.");
  return;
}

const id = payload.resumeId;
if (!id) {
  console.log("Backend payload:", payload);
  popupError("Resume ID missing from backend response.");
  return;
}
window.location.href = `../html/review.html?id=${encodeURIComponent(id)}`;
    } catch (error) {
      console.error("Upload error:", error);
      popupError("Something went wrong while analyzing resume.");
    } finally {
      isSubmitting = false;
      if (analyzeBtn) {
        analyzeBtn.disabled = false;
        analyzeBtn.classList.remove("loading");

        const textSpan = analyzeBtn.querySelector(".btn-text");
        if (textSpan) textSpan.textContent = "Analyze Resume";
      }
    }
  }


  // If analyze button is not submit type, also attach click:
  analyzeBtn?.addEventListener("click", (e) => {
    // prevent double-submit
    e.preventDefault();
    submitToBackend();
  });

  /* ============================= */
  /* DEFAULT INIT */
  /* ============================= */
  if (jobCategory?.value) loadRoles(jobCategory.value);

/* ============================= */
/* DELETE FILE BUTTON */
/* ============================= */

if (deleteBtn) {
  deleteBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();

    // Clear file input
    fileInput.value = "";

    // Hide file info box
    if (fileInfoBox) fileInfoBox.style.display = "none";

    // Clear file info content
    if (fileTypeIcon) fileTypeIcon.innerHTML = "";
    if (fileInfoName) fileInfoName.textContent = "";
    if (fileInfoSize) fileInfoSize.textContent = "";

    // Reset upload box UI
    if (uploadCenter && defaultUploadHTML) {
      uploadCenter.innerHTML = defaultUploadHTML;
    }
  });
}

/* ========= PRICING ========= */
const planMenuItem = document.getElementById("planMenuItem");
const pricingOverlay = document.getElementById("pricingOverlay");

planMenuItem.addEventListener("click", (e) => {
  e.preventDefault();
  pricingOverlay.style.display = "flex";
});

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