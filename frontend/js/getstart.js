const authLoader = document.getElementById("authLoader");
let loaderShownAt = 0;

function showAuthLoader(title = "Working…", sub = "Please wait") {
  if (!authLoader) return;

  loaderShownAt = Date.now();

  const t = document.getElementById("authLoaderTitle");
  const s = document.getElementById("authLoaderSub");

  if (t) t.textContent = title;
  if (s) s.innerHTML = `${sub} <span class="dots"></span>`;

  authLoader.classList.add("is-show");
}

async function hideAuthLoaderSmooth(minMs = 1000) {
  if (!authLoader) return;

  const diff = Date.now() - loaderShownAt;
  const wait = Math.max(0, minMs - diff);

  if (wait) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }

  authLoader.classList.remove("is-show");
}

/* ========= HELPERS ========= */
function closeOverlay(el) {
  if (el) el.style.display = "none";
}
function openOverlay(el, mode = "flex") {
  if (el) el.style.display = mode;
}

/* ========= PRICING ========= */
const proPill = document.querySelector(".pro-pill");
const pricingOverlay = document.getElementById("pricingOverlay");
const closePricing = document.getElementById("closePricing");

if (closePricing && pricingOverlay) {
  closePricing.addEventListener("click", () => closeOverlay(pricingOverlay));
  pricingOverlay.addEventListener("click", (e) => {
    if (e.target === pricingOverlay) closeOverlay(pricingOverlay);
  });
}

if (proPill && pricingOverlay) {
  proPill.addEventListener("click", () => openOverlay(pricingOverlay, "flex"));
}

/* ========= AUTHENTICATION ========= */
const authOverlay = document.getElementById("authOverlay");
const authClose = document.getElementById("authClose");
const authSwitch = document.getElementById("authSwitch");
const authSubmit = document.getElementById("authSubmit");
const signBtn = document.querySelector(".sign-btn");
const startBtn = document.querySelector(".start-btn");
const authTitle = document.getElementById("authTitle");
const authSub = document.getElementById("authSub");
const authText = document.getElementById("authText");
const authNameWrap = document.querySelector(".auth-name");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const hint = document.querySelector(".password-hint");
const authInputs = document.querySelectorAll(".auth-input input");
const nameError = document.getElementById("nameError");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");

let isLogin = false;

function showFieldError(inputEl, errorEl, msg) {
  if (inputEl) inputEl.classList.add("field-error");
  if (errorEl) {
    errorEl.textContent = msg || "";
    errorEl.classList.add("show");
  }
}

function clearFieldError(inputEl, errorEl) {
  if (inputEl) inputEl.classList.remove("field-error");
  if (errorEl) {
    errorEl.textContent = "";
    errorEl.classList.remove("show");
  }
}

function clearAllAuthErrors() {
  clearFieldError(nameInput, nameError);
  clearFieldError(emailInput, emailError);
  clearFieldError(passwordInput, passwordError);
}

nameInput?.addEventListener("input", () => clearFieldError(nameInput, nameError));
emailInput?.addEventListener("input", () => clearFieldError(emailInput, emailError));
passwordInput?.addEventListener("input", () => clearFieldError(passwordInput, passwordError));

function resetAuthUI() {
  authInputs.forEach((input) => {
    input.value = "";
    input.classList.remove("has-value");
  });
  if (hint) hint.textContent = "";
  clearAllAuthErrors();
}

function setSignup() {
  isLogin = false;
  authTitle && (authTitle.textContent = "Create an account");
  authSub && (authSub.textContent = "Start analyzing resumes with AI");
  authText && (authText.textContent = "Already have an account?");
  authSwitch && (authSwitch.textContent = "Login");
  authSubmit && (authSubmit.querySelector("span").textContent = "Create account");
  authNameWrap && authNameWrap.classList.remove("hide");
  resetAuthUI();
}

function setLogin() {
  isLogin = true;
  authTitle && (authTitle.textContent = "Welcome back");
  authSub && (authSub.textContent = "Login to continue");
  authText && (authText.textContent = "New here?");
  authSwitch && (authSwitch.textContent = "Create account");
  authSubmit && (authSubmit.querySelector("span").textContent = "Login");
  authNameWrap && authNameWrap.classList.add("hide");
  resetAuthUI();
}

function openAuth() {
  if (!authOverlay) return;
  openOverlay(authOverlay, "flex");
  setSignup();
  setTimeout(() => {
    if (!isLogin && nameInput) nameInput.focus();
    else emailInput?.focus();
  }, 120);
}

function closeAuth() {
  closeOverlay(authOverlay);
}

signBtn?.addEventListener("click", openAuth);
startBtn?.addEventListener("click", openAuth);
authClose?.addEventListener("click", closeAuth);
authOverlay?.addEventListener("click", (e) => {
  if (e.target === authOverlay) closeAuth();
});

authSwitch?.addEventListener("click", () => {
  if (isLogin) setSignup();
  else setLogin();
});

authInputs.forEach((input) => {
  input.addEventListener("input", () => {
    if (input.value.trim() !== "") input.classList.add("has-value");
    else input.classList.remove("has-value");
  });
});

if (passwordInput && hint) {
  passwordInput.addEventListener("input", () => {
    if (passwordInput.value.length > 0 && passwordInput.value.length < 6) {
      hint.textContent = "Password must be at least 6 characters";
    } else {
      hint.textContent = "";
    }
  });
}

function setAuthLoading(isLoading) {
  if (!authSubmit) return;
  authSubmit.style.opacity = isLoading ? "0.7" : "1";
  authSubmit.style.pointerEvents = isLoading ? "none" : "auto";
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

authSubmit?.addEventListener("click", async () => {
  clearAllAuthErrors();

  const name = (nameInput?.value || "").trim();
  const email = (emailInput?.value || "").trim();
  const password = passwordInput?.value || "";

  if (isLogin) {
    if (!email) return showFieldError(emailInput, emailError, "Please enter your email address.");
    if (!isValidEmail(email)) return showFieldError(emailInput, emailError, "Enter a valid email address.");
    if (!password) return showFieldError(passwordInput, passwordError, "Please enter your password.");
  }

  else {
    if (!name) return showFieldError(nameInput, nameError, "Please enter your full name.");
    if (!email) return showFieldError(emailInput, emailError, "Please enter your email address.");
    if (!isValidEmail(email)) return showFieldError(emailInput, emailError, "Enter a valid email address.");
    if (!password) return showFieldError(passwordInput, passwordError, "Please create a password.");
  }

  if (password.length < 6) {
    hint && (hint.textContent = "Password must be at least 6 characters");
    return showFieldError(passwordInput, passwordError, "Password must be at least 6 characters.");
  }
  setAuthLoading(true);

  showAuthLoader(
  isLogin ? "Signing you in…" : "Creating your account…",
  isLogin ? "Validating credentials" : "Securing & saving your profile"
);
  try {
    if (isLogin) {
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        showAuthLoader("Redirecting…", "Loading your dashboard");
        setTimeout(() => {
        window.location.href = "../html/upload.html";
      }, 150);
      } else {
        await hideAuthLoaderSmooth(500);
        showFieldError(passwordInput, passwordError, data.message || "Invalid email or password.");
      }
    } else {
      const response = await fetch("http://localhost:5000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        await hideAuthLoaderSmooth(500);
        setLogin();
        showFieldError(emailInput, emailError, "Account created successfully. Please login.");
      } else {
        await hideAuthLoaderSmooth(500);
        // show under email
        showFieldError(emailInput, emailError, data.message || "Signup failed.");
      }
    }
  } catch (err) {
    hideAuthLoader();
    showFieldError(emailInput, emailError, "Server connection failed. Is the backend running?");
  } finally {
    setAuthLoading(false);
  }
});

[nameInput, emailInput, passwordInput].forEach((input, index, arr) => {
  if (!input) return;
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();

    const next = arr[index + 1];
    const nextHidden = next?.parentElement?.classList?.contains("hide");

    if (next && !nextHidden) next.focus();
    else authSubmit?.click();
  });
});

const googleBtn = document.querySelector(".social-btn.google");
if (googleBtn) {
  googleBtn.addEventListener("click", (e) => {
  e.preventDefault();

  showAuthLoader("Connecting to Google…", "Opening secure sign-in");

  setTimeout(() => {
    window.location.href = "http://localhost:5000/auth/google";
  }, 200);
});
}

document.querySelectorAll(".social-btn.github, .social-btn.linkedin").forEach((btn) => {
  btn.addEventListener("click", () => alert("This login method will be available soon 🚀"));
});

/* ========= ANIMATIONS & UI ========= */
const splitSteps = document.querySelectorAll(".step");

let currentStep = 0;
let stepInterval;

function activateStep(index) {
  splitSteps.forEach((s) => s.classList.remove("active"));
  splitSteps[index].classList.add("active");
}
function startAutoSteps() {
  stepInterval = setInterval(() => {
    currentStep++;
    if (currentStep >= splitSteps.length) currentStep = 0;
    activateStep(currentStep);
  }, 1000);
}
activateStep(0);
startAutoSteps();
splitSteps.forEach((step, index) => {
  step.addEventListener("mouseenter", () => {
    clearInterval(stepInterval);
    currentStep = index;
    activateStep(index);
  });

  step.addEventListener("mouseleave", () => {
    startAutoSteps();
  });
});

const labItems = document.querySelectorAll(".lab-item");
if (labItems.length) {
  const labObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          setTimeout(() => entry.target.classList.add("show"), i * 150);
        }
      });
    },
    { threshold: 0.25 }
  );
  labItems.forEach((item) => labObserver.observe(item));
}

const legalModal = document.getElementById("legalModal");
const legalClose = document.getElementById("legalClose");
const sections = document.querySelectorAll(".legal-section");

function openSection(sectionId) {
  sections.forEach((sec) => sec.classList.remove("active"));
  document.getElementById(sectionId)?.classList.add("active");
  openOverlay(legalModal, "flex");
}

function openAbout() { openSection("aboutSection"); }
function openLegal(type) {
  if (type === "Privacy Policy") openSection("privacySection");
  if (type === "Terms of Service") openSection("termsSection");
}

window.openAbout = openAbout;
window.openLegal = openLegal;

if (legalClose) legalClose.addEventListener("click", () => closeOverlay(legalModal));
if (legalModal) {
  legalModal.addEventListener("click", (e) => {
    if (e.target === legalModal) closeOverlay(legalModal);
  });
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && legalModal && legalModal.style.display === "flex") {
    closeOverlay(legalModal);
  }
});

const scrollBtn = document.getElementById("scrollBtn");
if (scrollBtn) {
  function updateArrowDirection() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;

    if (scrollTop > docHeight - 100) scrollBtn.classList.add("up");
    else scrollBtn.classList.remove("up");
  }
  scrollBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();

    const goUp = scrollBtn.classList.contains("up");

    window.scrollTo({
      top: goUp ? 0 : document.documentElement.scrollHeight,
      behavior: "smooth"
    });
  });
  window.addEventListener("scroll", updateArrowDirection);
  updateArrowDirection();
}

const compareBtn = document.querySelector(".compare-btn");
if (compareBtn) {
  compareBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}