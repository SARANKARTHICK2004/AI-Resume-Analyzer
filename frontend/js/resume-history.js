/* ============================= */
/* RESUME HISTORY (Frontend)     */
/* ============================= */

const API_BASE = "http://localhost:5000"; // change if deployed

const grid = document.getElementById("grid");
const stateBox = document.getElementById("stateBox");
const stateText = document.getElementById("stateText");
const spinner = document.getElementById("spinner");

const searchInput = document.getElementById("searchInput");

// Header elements (from your HTML)
const profileBox = document.getElementById("profileBox");
const profileMenu = document.getElementById("profileMenu"); // ✅ add (exists in your HTML)
const userNameText = document.getElementById("userNameText");
const avatarLetter = document.getElementById("avatarLetter");
const logoutBtn = document.getElementById("logoutBtn");     // ✅ add (exists in your HTML)
const ExitBtn = document.getElementById("ExitBtn");

let allResumes = [];

/* ------------ helpers ------------ */
function setState(message, loading = false) {
  stateBox.style.display = "flex";
  stateText.textContent = message;
  spinner.style.display = loading ? "block" : "none";
}

function hideState() {
  stateBox.style.display = "none";
}

function safeText(v) {
  return (v ?? "").toString();
}

// dd-mm-yyyy • hh:mm AM/PM
function formatDateTime(iso) {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return safeText(iso);

    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();

    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12;
    const hh = String(hours).padStart(2, "0");

    return `${dd}-${mm}-${yyyy} • ${hh}:${minutes} ${ampm}`;
  } catch {
    return safeText(iso);
  }
}

function shortFileType(ft) {
  const t = (ft || "").toLowerCase();
  if (t.includes("pdf")) return "PDF";
  if (t.includes("docx")) return "DOCX";
  if (t.includes("doc")) return "DOC";
  return (ft || "FILE").toUpperCase();
}

function scoreLabel(score) {
  const s = Number(score || 0);
  return `Score: ${isNaN(s) ? 0 : Math.round(s)}/100`;
}

function getAnalysisType(r) {
const mode = safeText(r.mode).toLowerCase();
if (mode) return mode === "ai" ? "ai" : "standard";
return r.aiModel ? "ai" : "standard";
}

function truncateName(name = "") {
  const n = String(name);
  if (n.length <= 6) return n;
  return n.slice(0, 6) + "...";
}

function escapeAttr(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}


/* ------------ render ------------ */
function render(resumes) {
  grid.innerHTML = "";

  if (!resumes.length) {
    setState("No resumes uploaded yet.", false);
    return;
  }

  hideState();

  const html = resumes
    .map((r) => {
      const fileName = safeText(r.originalName || r.fileName || "Resume");
      const jobCategory = safeText(r.jobCategory) || "-";
      const jobRole = safeText(r.jobRole) || "-";

      const type = shortFileType(r.fileType || r.mimetype || "");
      const icon = (type[0] || "F").toUpperCase();

      const analysisType = getAnalysisType(r); // "ai" | "standard"
      const aiModel = safeText(r.aiModel);

      const score = Number(r.overallScore ?? r.score ?? 0);
      const dateTime = formatDateTime(r.createdAt);

      return `
        <div class="card glass" data-card="${safeText(r._id)}">
          <div class="card-top">
            <div class="file">
              <div class="file-icon">
               <svg width="24" height="24" viewBox="-4 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
               <path d="M25.6686 26.0962C25.1812 26.2401 24.4656 26.2563 23.6984 26.145C22.875 26.0256 22.0351 25.7739 21.2096 25.403C22.6817 25.1888 23.8237 25.2548 24.8005 25.6009C25.0319 25.6829 25.412 25.9021 25.6686 26.0962ZM17.4552 24.7459C17.3953 24.7622 17.3363 24.7776 17.2776 24.7939C16.8815 24.9017 16.4961 25.0069 16.1247 25.1005L15.6239 25.2275C14.6165 25.4824 13.5865 25.7428 12.5692 26.0529C12.9558 25.1206 13.315 24.178 13.6667 23.2564C13.9271 22.5742 14.193 21.8773 14.468 21.1894C14.6075 21.4198 14.7531 21.6503 14.9046 21.8814C15.5948 22.9326 16.4624 23.9045 17.4552 24.7459ZM14.8927 14.2326C14.958 15.383 14.7098 16.4897 14.3457 17.5514C13.8972 16.2386 13.6882 14.7889 14.2489 13.6185C14.3927 13.3185 14.5105 13.1581 14.5869 13.0744C14.7049 13.2566 14.8601 13.6642 14.8927 14.2326ZM9.63347 28.8054C9.38148 29.2562 9.12426 29.6782 8.86063 30.0767C8.22442 31.0355 7.18393 32.0621 6.64941 32.0621C6.59681 32.0621 6.53316 32.0536 6.44015 31.9554C6.38028 31.8926 6.37069 31.8476 6.37359 31.7862C6.39161 31.4337 6.85867 30.8059 7.53527 30.2238C8.14939 29.6957 8.84352 29.2262 9.63347 28.8054ZM27.3706 26.1461C27.2889 24.9719 25.3123 24.2186 25.2928 24.2116C24.5287 23.9407 23.6986 23.8091 22.7552 23.8091C21.7453 23.8091 20.6565 23.9552 19.2582 24.2819C18.014 23.3999 16.9392 22.2957 16.1362 21.0733C15.7816 20.5332 15.4628 19.9941 15.1849 19.4675C15.8633 17.8454 16.4742 16.1013 16.3632 14.1479C16.2737 12.5816 15.5674 11.5295 14.6069 11.5295C13.948 11.5295 13.3807 12.0175 12.9194 12.9813C12.0965 14.6987 12.3128 16.8962 13.562 19.5184C13.1121 20.5751 12.6941 21.6706 12.2895 22.7311C11.7861 24.0498 11.2674 25.4103 10.6828 26.7045C9.04334 27.3532 7.69648 28.1399 6.57402 29.1057C5.8387 29.7373 4.95223 30.7028 4.90163 31.7107C4.87693 32.1854 5.03969 32.6207 5.37044 32.9695C5.72183 33.3398 6.16329 33.5348 6.6487 33.5354C8.25189 33.5354 9.79489 31.3327 10.0876 30.8909C10.6767 30.0029 11.2281 29.0124 11.7684 27.8699C13.1292 27.3781 14.5794 27.011 15.985 26.6562L16.4884 26.5283C16.8668 26.4321 17.2601 26.3257 17.6635 26.2153C18.0904 26.0999 18.5296 25.9802 18.976 25.8665C20.4193 26.7844 21.9714 27.3831 23.4851 27.6028C24.7601 27.7883 25.8924 27.6807 26.6589 27.2811C27.3486 26.9219 27.3866 26.3676 27.3706 26.1461ZM30.4755 36.2428C30.4755 38.3932 28.5802 38.5258 28.1978 38.5301H3.74486C1.60224 38.5301 1.47322 36.6218 1.46913 36.2428L1.46884 3.75642C1.46884 1.6039 3.36763 1.4734 3.74457 1.46908H20.263L20.2718 1.4778V7.92396C20.2718 9.21763 21.0539 11.6669 24.0158 11.6669H30.4203L30.4753 11.7218L30.4755 36.2428ZM28.9572 10.1976H24.0169C21.8749 10.1976 21.7453 8.29969 21.7424 7.92417V2.95307L28.9572 10.1976ZM31.9447 36.2428V11.1157L21.7424 0.871022V0.823357H21.6936L20.8742 0H3.74491C2.44954 0 0 0.785336 0 3.75711V36.2435C0 37.5427 0.782956 40 3.74491 40H28.2001C29.4952 39.9997 31.9447 39.2143 31.9447 36.2428Z"
               fill="#EB5757"/>
               </svg>
              </div>
              <div>
               <div class="file-name tip" data-tip="${escapeAttr(fileName)}">
                ${truncateName(fileName)}
               </div>
                <div class="badges">
                  <span class="badge">${type}</span>
                  ${
                    analysisType === "ai"
                      ? `<span class="badge brand">AI</span>`
                      : `<span class="badge">Standard</span>`
                  }
                  ${aiModel ? `<span class="badge">${aiModel}</span>` : ``}
                </div>

                <div class="small">${dateTime}</div>
              </div>
            </div>
            <button class="icon-btn danger" title="Delete" data-del="${safeText(r._id)}">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#ef4444"
     stroke-width="0">
    <path fill="currentColor" d="M14.2792 2c.8609 0 1.6252.55086 1.8974 1.36754L16.7208 5H20a1 1 0 1 1 0 2h-.0025l-.8674 12.2137C19.018 20.7837 17.7117 22 16.1378 22H7.86224c-1.57392 0-2.88024-1.2163-2.99238-2.7863L4.00254 7.07125A1.01 1.01 0 0 1 4 7a1 1 0 0 1 0-2h3.27924l.54415-1.63246C8.09562 2.55086 8.8599 2 9.72076 2h4.55844ZM17.9975 7H6.00255l.86223 12.0712A1 1 0 0 0 7.86224 20h8.27556a1 1 0 0 0 .9974-.9288L17.9975 7ZM10 10a1 1 0 0 1 1 1v5a1 1 0 1 1-2 0v-5a1 1 0 0 1 1-1Zm4 0a1 1 0 0 1 1 1v5a1 1 0 1 1-2 0v-5a1 1 0 0 1 1-1ZM14.2792 4H9.72076l-.33333 1h5.22517l-.3334-1Z"/>
    </svg>
            </button>  
          </div>
           
          <div class="meta">
            <div class="row">
              <div class="k">Job Category</div>
              <div class="v">${jobCategory}</div>
            </div>
            <div class="row">
              <div class="k">Job Role</div>
              <div class="v">${jobRole}</div>
            </div>
          </div>

          <div class="card-bottom">
            <div class="score">${scoreLabel(score)}</div>
            <button class="btn primary" data-id="${safeText(r._id)}">View Report</button>
          </div>
        </div>
      `;
    })
    .join("");

  grid.innerHTML = html;

  // ✅ View Report -> review.html
  grid.querySelectorAll("button[data-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      window.location.href = `../html/review.html?id=${encodeURIComponent(id)}`;
    });
  });
}

/* ------------ search ------------ */
function applySearch() {
  const q = (searchInput.value || "").trim().toLowerCase();
  if (!q) return render(allResumes);

  const filtered = allResumes.filter((r) => {
    const a = safeText(r.originalName || r.fileName).toLowerCase();
    const b = safeText(r.jobCategory).toLowerCase();
    const c = safeText(r.jobRole).toLowerCase();
    return a.includes(q) || b.includes(q) || c.includes(q);
  });

  render(filtered);
}

/* ------------ user header ------------ */
function initUserHeader() {
  const name =
    localStorage.getItem("name") ||
    localStorage.getItem("userName") ||
    localStorage.getItem("username") ||
    "User";

  if (userNameText) userNameText.textContent = name;
  if (avatarLetter) avatarLetter.textContent = (name.trim()[0] || "U").toUpperCase();
}

/* ------------ load resumes ------------ */
async function loadHistory() {
  setState("Loading your resumes...", true);

  try {
    // ✅ IMPORTANT: use cookie session auth
    const res = await fetch(`${API_BASE}/api/resume/my`, {
      method: "GET",
      credentials: "include"
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const msg = data?.message || "Failed to load resume history.";
      setState(msg, false);
      return;
    }

    allResumes = Array.isArray(data?.resumes) ? data.resumes : [];
    render(allResumes);
  } catch (err) {
    console.error(err);
    setState("Network error. Please try again.", false);
  }
}

/* ------------ dropdown ------------ */
function initProfileMenu() {
  if (!profileBox || !profileMenu) return;

  profileBox.addEventListener("click", (e) => {
    e.stopPropagation();
    profileMenu.classList.toggle("show");
  });

  document.addEventListener("click", () => {
    profileMenu.classList.remove("show");
  });
}

/* ------------ init ------------ */
document.addEventListener("DOMContentLoaded", () => {
  initUserHeader();
  initProfileMenu();
  loadHistory();

  window.addEventListener("pageshow", (e) => {
  if (e.persisted) loadHistory();
});

  searchInput?.addEventListener("input", applySearch);

  ExitBtn?.addEventListener("click", () => {
    window.location.href = "../html/upload.html";
  });



  logoutBtn?.addEventListener("click", async () => {
    // Optional: if you have /logout route
    try {
      await fetch(`${API_BASE}/logout`, { credentials: "include" });
    } catch {}
    // clear frontend values
    localStorage.removeItem("name");
    localStorage.removeItem("userName");
    localStorage.removeItem("username");
    window.location.href = "../html/getstart.html";
  });

grid.addEventListener("click", async (e) => {
  const delBtn = e.target.closest("button[data-del]");
  const viewBtn = e.target.closest("button[data-id]");

  // ================= DELETE =================
  if (delBtn) {
    e.preventDefault();
    e.stopPropagation();

    const id = delBtn.getAttribute("data-del"); // ✅ id defined here
    if (!id) return;

    const ok = confirm("Delete this resume from history?");
    if (!ok) return;

    const card = delBtn.closest(".card");
    delBtn.disabled = true;

    if (card) {
      card.classList.add("removing");
      await new Promise(r => setTimeout(r, 260));
    }

    try {
      const res = await fetch(`${API_BASE}/api/resume/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include"
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (card) card.classList.remove("removing");
        delBtn.disabled = false;
        alert(data.message || "Delete failed");
        return;
      }

      // ✅ Now safe to remove locally
      allResumes = allResumes.filter((r) => safeText(r._id) !== safeText(id));
      applySearch();

    } catch (err) {
      console.error(err);
      if (card) card.classList.remove("removing");
      delBtn.disabled = false;
      alert("Network error");
    }

    return;
  }

  // ================= VIEW REPORT =================
  if (viewBtn) {
    const id = viewBtn.getAttribute("data-id");
    window.location.href = `../html/review.html?id=${encodeURIComponent(id)}`;
  }
});
});

