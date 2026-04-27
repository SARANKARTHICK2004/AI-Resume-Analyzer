const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");

const router = express.Router();

console.log("paymentRoutes loaded");

router.get("/ping", (req, res) => {
  res.json({ ok: true, message: "payment route working" });
});

const Payment = require("../models/payment");
const User = require("../models/user");

/* =========================
   AUTH CHECK
========================= */
function ensureAuth(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  return res.status(401).json({ message: "Not logged in" });
}

/* =========================
   RAZORPAY INSTANCE
========================= */
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/* =========================
   PLAN PRICES
========================= */
const PLAN_PRICES = {
  pro: 49,
  student: 29
};

/* =========================
   CREATE ORDER
========================= */
router.post("/create-order", ensureAuth, async (req, res) => {
  console.log("==== CREATE ORDER HIT ====");
  console.log("isAuthenticated exists:", !!req.isAuthenticated);
  console.log("isAuthenticated():", req.isAuthenticated ? req.isAuthenticated() : "no method");
  console.log("req.user:", req.user);
  console.log("req.body:", req.body);

  try {
    const { plan } = req.body;

    if (!plan || !PLAN_PRICES[plan]) {
      return res.status(400).json({ message: "Invalid plan selected" });
    }

    if (req.user.premiumUnlocked) {
      return res.status(400).json({
      message: "You already have premium access"
    });
    }

    const amountInRupees = PLAN_PRICES[plan];
    const amountInPaise = amountInRupees * 100;

    const shortUserId = String(req.user._id).slice(-6);
    const shortTime = Date.now().toString().slice(-8);

    const options = {
      amount: amountInPaise,
      currency: "INR",
      receipt: `rcpt_${shortUserId}_${shortTime}`
    };

    console.log("Razorpay options:", options);
    console.log("RAZORPAY_KEY_ID exists:", !!process.env.RAZORPAY_KEY_ID);
    console.log("RAZORPAY_KEY_SECRET exists:", !!process.env.RAZORPAY_KEY_SECRET);

    const order = await razorpay.orders.create(options);
    console.log("Razorpay order created:", order);

    await Payment.create({
      userId: req.user._id,
      plan,
      amount: amountInRupees,
      currency: "INR",
      status: "created",
      razorpayOrderId: order.id
    });

    return res.json({
      success: true,
      key: process.env.RAZORPAY_KEY_ID,
      orderId: order.id,
      amount: amountInPaise,
      currency: "INR",
      plan
    });

  } catch (error) {
    console.error("Create order error FULL:", error);
    console.error("Create order error message:", error?.message);
    console.error("Create order error stack:", error?.stack);

    return res.status(500).json({
      success: false,
      message: error?.error?.description || error.message || "Failed to create payment order"
    });
  }
});

/* =========================
   VERIFY PAYMENT
========================= */
router.post("/verify", ensureAuth, async (req, res) => {
  try {

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "Payment verification failed" });
    }

    if (payment.status === "paid") {
      return res.json({ success: true, message: "Already verified" });
    }

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });

    if (!payment) {
      return res.status(404).json({ message: "Payment record not found" });
    }

    payment.status = "paid";
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;

    await payment.save();

    let update = {
      premiumUnlocked: true
    };

    if (payment.plan === "pro") {
      update.plan = "pro";
      update.scanLimit = 100;
    } else {
      update.plan = "student";
      update.scanLimit = 50;
    }

    await User.findByIdAndUpdate(req.user._id, update);

    res.json({
      success: true,
      message: "Payment verified"
    });


  } catch (error) {
    console.error("Verify error:", error);
    res.status(500).json({ message: "Payment verification failed" });
  }
});

module.exports = router;