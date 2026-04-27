const express = require("express");
const multer = require("multer");
const mongoose = require("mongoose");
const cors = require("cors");
const session = require("express-session");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const path = require("path");
const Resume = require("./models/resume");
const router = express.Router();
require("dotenv").config();

const app = express();

const User = require("./models/user");
const paymentRoutes = require("./routes/paymentRoutes");
const resumeRoutes = require("./routes/resumeRoutes");
const authRoutes = require("./routes/authRoutes");

// =========================
// MIDDLEWARE
// =========================
app.use(cors({
  origin: [
    "http://localhost:3000", // local frontend
    "https://your-frontend.onrender.com" // deployed frontend
  ],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || "secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production"
  }
}));

app.use(passport.initialize());
app.use(passport.session());

// =========================
// ROUTES
// =========================
app.use("/api/auth", authRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/resume", resumeRoutes);

// =========================
// STATIC FILES
// =========================
app.use(express.static(path.join(__dirname, "../frontend")));

// =========================
// MONGODB
// =========================
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected ✅"))
  .catch((err) => console.log("MongoDB Error ❌", err));

// =========================
// PASSPORT GOOGLE STRATEGY
// =========================
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL
},
async (accessToken, refreshToken, profile, done) => {

  try {
    let user = await User.findOne({ email: profile.emails[0].value });

    if (!user) {
      user = await User.create({
        name: profile.displayName,
        email: profile.emails[0].value,
        password: "", // no password for google
        provider: "google",
        profilePic: profile.photos[0]?.value
      });

      console.log("New Google user saved to MongoDB ✅");
    }

    return done(null, user);

  } catch (err) {
    return done(err, null);
  }
}
));

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});

// =========================
// GOOGLE ROUTES
// =========================
app.get("/auth/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

app.get("/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/" }),
  (req, res) => {
    res.redirect("/html/upload.html");
  }
);

// =========================
// CURRENT USER
// =========================
app.get("/api/auth/me", (req, res) => {
  if (req.isAuthenticated()) {
    res.json(req.user);
  } else {
    res.status(401).json({ message: "Not logged in" });
  }
});

// =========================
// LOGOUT
// =========================
app.get("/auth/logout", (req, res) => {
  req.logout(function (err) {
    if (err) return res.status(500).send("Logout failed");

    req.session.destroy(() => {
      res.redirect("/html/getstart.html");
    });
  });
});

// =========================
// PROTECT UPLOAD PAGE
// =========================
function ensureAuth(req, res, next) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect("/html/getstart.html");
}

app.get("/html/upload.html", ensureAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/html/upload.html"));
});

app.get("/html/review.html", ensureAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/html/review.html"));
});

// =========================
// ROOT
// =========================
app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});

// =========================
// SERVER START
// =========================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});