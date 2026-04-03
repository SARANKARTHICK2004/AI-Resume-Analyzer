const proBtn = document.getElementById("proPlanBtn");
const studentBtn = document.getElementById("studentPlanBtn");

let paymentBusy = false;

async function startPayment(plan) {
  if (paymentBusy) return;
  paymentBusy = true;

  try {
    console.log("Starting payment for plan:", plan);

    const res = await fetch("/api/payment/create-order", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ plan })
    });

    console.log("Create order status:", res.status);

    const text = await res.text();
    console.log("Create order raw response:", text);

    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      console.error("JSON parse failed:", e);
      alert("Server returned invalid JSON");
      paymentBusy = false;
      return;
    }

    console.log("Create order response:", data);

    if (!res.ok || !data.success) {
      alert(data.message || "Failed to start payment");
      paymentBusy = false;
      return;
    }

    if (typeof Razorpay === "undefined") {
      alert("Razorpay script not loaded");
      paymentBusy = false;
      return;
    }

    const options = {
      key: data.key,
      amount: data.amount,
      currency: data.currency,
      name: "Resulyze AI",
      description: `${plan} plan`,
      order_id: data.orderId,

      handler: async function (response) {
        try {
          const verifyRes = await fetch("/api/payment/verify", {
            method: "POST",
            credentials: "include",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            })
          });

          const verifyText = await verifyRes.text();
          console.log("Verify raw:", verifyText);

          const verifyData = JSON.parse(verifyText);

          if (!verifyRes.ok || !verifyData.success) {
            alert(verifyData.message || "Payment verification failed");
            paymentBusy = false;
            return;
          }

          alert("Payment successful! Plan activated.");
          window.location.reload();
        } catch (err) {
          console.error("Verify error:", err);
          alert("Payment verification failed");
          paymentBusy = false;
        }
      },

      modal: {
        ondismiss: function () {
          console.log("Checkout closed");
          paymentBusy = false;
        }
      },

      theme: {
        color: "#7c5cff"
      }
    };

    console.log("Opening Razorpay with options:", options);

    const rzp = new Razorpay(options);
    rzp.open();

  } catch (err) {
    console.error("Payment start error full:", err);
    alert("Payment error: " + err.message);
    paymentBusy = false;
  }
}

if (proBtn) {
  proBtn.onclick = () => startPayment("pro");
}

if (studentBtn) {
  studentBtn.onclick = () => startPayment("student");
}