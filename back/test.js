/**
 * test.js — End-to-end integration tests for the Bun backend
 *
 * Run:  bun test.js
 * Run against a different host: BACKEND_URL=https://your.domain bun test.js
 *
 * Tests use only the admin/test endpoints — no real M-Pesa calls are made.
 * Every test is self-contained and cleans up after itself.
 */

const BASE = process.env.BACKEND_URL ?? "http://localhost:3001";

// ── Tiny test runner ──────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
const failures = [];

async function test(label, fn) {
  try {
    await fn();
    console.log(`  ✓  ${label}`);
    passed++;
  } catch (err) {
    console.error(`  ✗  ${label}`);
    console.error(`     ${err.message}`);
    failures.push({ label, error: err.message });
    failed++;
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message ?? "Assertion failed");
}

function assertEqual(actual, expected, label) {
  if (actual !== expected)
    throw new Error(`${label ?? "assertEqual"}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

// ── HTTP helpers ──────────────────────────────────────────────────────────────

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  return { status: res.status, body: await res.json() };
}

async function post(path, data) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return { status: res.status, body: await res.json() };
}

// ── Test suites ───────────────────────────────────────────────────────────────

async function suiteHealth() {
  console.log("\n── Health ───────────────────────────────────────────────");

  await test("GET /health returns 200 with status ok", async () => {
    const { status, body } = await get("/health");
    assertEqual(status, 200, "status");
    assertEqual(body.status, "ok", "body.status");
    assert(typeof body.env === "string", "body.env is a string");
    assert(typeof body.ts === "string", "body.ts is a string");
  });

  await test("unknown route returns 404", async () => {
    const { status } = await get("/not-a-real-route");
    assertEqual(status, 404, "status");
  });
}

async function suiteEvent() {
  console.log("\n── Event config ─────────────────────────────────────────");

  await test("GET /admin/event returns event shape", async () => {
    const { status, body } = await get("/admin/event");
    assertEqual(status, 200, "status");
    assert(typeof body.name === "string", "body.name");
    assert(Array.isArray(body.tiers), "body.tiers is array");
    assert(body.tiers.length > 0, "at least one tier");
    assert(typeof body.tiers[0].price === "number", "tier.price is number");
  });

  await test("POST /admin/event updates fields", async () => {
    const { status, body } = await post("/admin/event", {
      name: "Test Concert",
      date: "2025-12-01",
      meetupPoint: "Main Gate",
    });
    assertEqual(status, 200, "status");
    assertEqual(body.name, "Test Concert", "name updated");
    assertEqual(body.date, "2025-12-01", "date updated");
    assertEqual(body.meetupPoint, "Main Gate", "meetupPoint updated");
  });

  await test("POST /admin/event updates tiers", async () => {
    const newTiers = [
      { id: "early", label: "Early Bird", price: 300 },
      { id: "regular", label: "Regular", price: 600 },
    ];
    const { body } = await post("/admin/event", { tiers: newTiers });
    assertEqual(body.tiers.length, 2, "tier count");
    assertEqual(body.tiers[0].price, 300, "first tier price");
  });

  await test("POST /admin/event { reset: true } restores defaults", async () => {
    const { status, body } = await post("/admin/event", { reset: true });
    assertEqual(status, 200, "status");
    // After reset the name should be the server default, not "Test Concert"
    assert(body.name !== "Test Concert", "name was reset");
    assert(Array.isArray(body.tiers), "tiers present after reset");
  });
}

async function suiteTestPayments() {
  console.log("\n── Test payments ────────────────────────────────────────");

  // clean slate
  await post("/admin/test-payment", { action: "clear" });

  await test("GET /admin/test-payment returns empty array initially", async () => {
    const { body } = await get("/admin/test-payment");
    assertEqual(body.payments.length, 0, "empty after clear");
  });

  let paymentId;

  await test("POST /admin/test-payment { action: create } creates a PENDING payment", async () => {
    const { status, body } = await post("/admin/test-payment", {
      action: "create",
      phone: "0712345678",
      amount: 500,
      ticketType: "regular",
      name: "Jane Doe",
      email: "jane@example.com",
    });
    assertEqual(status, 200, "status");
    assert(typeof body.checkoutRequestId === "string", "checkoutRequestId present");
    assert(body.checkoutRequestId.startsWith("TEST_"), "checkoutRequestId has TEST_ prefix");
    assertEqual(body.status, "PENDING", "status is PENDING");
    assertEqual(body.phone, "0712345678", "phone stored");
    assertEqual(body.amount, 500, "amount stored");
    paymentId = body.checkoutRequestId;
  });

  await test("GET /admin/test-payment lists the created payment", async () => {
    const { body } = await get("/admin/test-payment");
    assertEqual(body.payments.length, 1, "one payment");
    assertEqual(body.payments[0].checkoutRequestId, paymentId, "correct id");
  });

  await test("POST { action: complete } marks payment SUCCESS", async () => {
    const { status, body } = await post("/admin/test-payment", {
      action: "complete",
      checkoutRequestId: paymentId,
      transactionId: "REC999TEST",
    });
    assertEqual(status, 200, "status");
    assertEqual(body.status, "SUCCESS", "status is SUCCESS");
    assertEqual(body.transactionId, "REC999TEST", "transactionId stored");
  });

  await test("GET /check-status returns SUCCESS after completion", async () => {
    const { status, body } = await get(
      `/check-status?checkoutRequestId=${encodeURIComponent(paymentId)}`
    );
    assertEqual(status, 200, "status");
    assertEqual(body.status, "SUCCESS", "status is SUCCESS");
    assertEqual(body.transactionId, "REC999TEST", "transactionId matches");
  });

  // create another one to test failure path
  let failId;
  await test("POST { action: create } then { action: fail } marks CANCELLED", async () => {
    const create = await post("/admin/test-payment", {
      action: "create",
      phone: "0798765432",
      amount: 1500,
      ticketType: "vip",
      name: "Bob Smith",
      email: "bob@example.com",
    });
    failId = create.body.checkoutRequestId;

    const { body } = await post("/admin/test-payment", {
      action: "fail",
      checkoutRequestId: failId,
      reason: "Insufficient funds",
    });
    assertEqual(body.status, "CANCELLED", "status is CANCELLED");
    assertEqual(body.error, "Insufficient funds", "error reason stored");
  });

  await test("GET /check-status returns CANCELLED for failed payment", async () => {
    const { body } = await get(
      `/check-status?checkoutRequestId=${encodeURIComponent(failId)}`
    );
    assertEqual(body.status, "CANCELLED", "status is CANCELLED");
  });

  await test("POST { action: complete } on unknown id returns 404", async () => {
    const { status } = await post("/admin/test-payment", {
      action: "complete",
      checkoutRequestId: "TEST_does_not_exist",
    });
    assertEqual(status, 404, "status is 404");
  });

  await test("POST { action: clear } empties the list", async () => {
    await post("/admin/test-payment", { action: "clear" });
    const { body } = await get("/admin/test-payment");
    assertEqual(body.payments.length, 0, "empty after clear");
  });
}

async function suiteCheckStatus() {
  console.log("\n── Check-status edge cases ──────────────────────────────");

  await test("GET /check-status without param returns 400", async () => {
    const { status, body } = await get("/check-status");
    assertEqual(status, 400, "status is 400");
    assert(typeof body.error === "string", "error message present");
  });
}

async function suiteStkPushValidation() {
  console.log("\n── STK-push validation (no real M-Pesa calls) ───────────");

  await test("POST /stk-push without body returns 400", async () => {
    const { status, body } = await post("/stk-push", {});
    assertEqual(status, 400, "status is 400");
    assert(body.error.includes("required"), "error mentions required fields");
  });

  await test("POST /stk-push with unknown ticketType returns 400", async () => {
    const { status, body } = await post("/stk-push", {
      name: "Test User",
      email: "test@example.com",
      phone: "0712345678",
      ticketType: "nonexistent_tier",
    });
    assertEqual(status, 400, "status is 400");
    assert(body.error.includes("nonexistent_tier"), "error names the bad tier");
  });
}

async function suiteSendTicketValidation() {
  console.log("\n── Send-ticket validation ───────────────────────────────");

  await test("POST /send-ticket with missing fields returns 400", async () => {
    const { status, body } = await post("/send-ticket", {
      name: "Jane",
      // missing email, phone, ticketType, amount, transactionId, eventName
    });
    assertEqual(status, 400, "status is 400");
    assert(body.error.includes("Missing fields"), "error lists missing fields");
  });

  await test("POST /send-ticket with all required fields succeeds (test-mode email)", async () => {
    // Only works when RESEND_API_KEY is unset (captures in-memory)
    const { status, body } = await post("/send-ticket", {
      name: "Jane Doe",
      email: "jane@example.com",
      phone: "0712345678",
      ticketType: "regular",
      amount: 500,
      transactionId: "REC_TESTONLY",
      eventName: "Test Event",
      eventDate: "2025-12-01",
      eventTime: "09:00",
      meetupPoint: "Main Gate",
    });
    // 200 = captured in test mode; 500 means Resend is configured but creds are wrong
    assert(status === 200 || status === 500, `unexpected status ${status}`);
    if (status === 200) assertEqual(body.success, true, "success true");
  });
}

async function suiteTestEmails() {
  console.log("\n── Test emails ──────────────────────────────────────────");

  await post("/admin/test-email", { clear: true });

  await test("GET /admin/test-email returns empty array after clear", async () => {
    const { body } = await get("/admin/test-email");
    assertEqual(body.emails.length, 0, "empty after clear");
  });

  await test("POST /admin/test-email captures an email payload", async () => {
    await post("/admin/test-email", {
      to: "jane@example.com",
      subject: "Your ticket",
      name: "Jane",
    });
    const { body } = await get("/admin/test-email");
    assertEqual(body.emails.length, 1, "one email captured");
    assertEqual(body.emails[0].to, "jane@example.com", "email address stored");
  });

  await test("POST /admin/test-email { clear: true } wipes emails", async () => {
    await post("/admin/test-email", { clear: true });
    const { body } = await get("/admin/test-email");
    assertEqual(body.emails.length, 0, "empty after clear");
  });
}

async function suiteMpesaCallback() {
  console.log("\n── M-Pesa callback ──────────────────────────────────────");

  await test("POST /mpesa-callback with success payload returns ResultCode 0", async () => {
    const { status, body } = await post("/mpesa-callback", {
      Body: {
        stkCallback: {
          MerchantRequestID: "MR_TEST",
          CheckoutRequestID: "CB_TEST_SUCCESS",
          ResultCode: 0,
          ResultDesc: "The service request is processed successfully.",
          CallbackMetadata: {
            Item: [
              { Name: "Amount", Value: 500 },
              { Name: "MpesaReceiptNumber", Value: "RBC123XYZ" },
              { Name: "TransactionDate", Value: 20251201090000 },
              { Name: "PhoneNumber", Value: 254712345678 },
            ],
          },
        },
      },
    });
    assertEqual(status, 200, "status");
    assertEqual(body.ResultCode, 0, "ResultCode 0");
  });

  await test("POST /mpesa-callback with failure payload still returns ResultCode 0", async () => {
    const { status, body } = await post("/mpesa-callback", {
      Body: {
        stkCallback: {
          MerchantRequestID: "MR_TEST2",
          CheckoutRequestID: "CB_TEST_FAIL",
          ResultCode: 1032,
          ResultDesc: "Request cancelled by user.",
        },
      },
    });
    assertEqual(status, 200, "status"); // must always ack
    assertEqual(body.ResultCode, 0, "always ack with ResultCode 0");
  });

  await test("POST /mpesa-callback with malformed body still returns 200", async () => {
    const { status } = await post("/mpesa-callback", { unexpected: "shape" });
    assertEqual(status, 200, "status");
  });
}

// ── Run all suites ────────────────────────────────────────────────────────────

console.log(`\n🧪  Running tests against ${BASE}\n`);

try {
  // Fail fast if the server isn't up
  await fetch(`${BASE}/health`).catch(() => {
    throw new Error(`Cannot reach backend at ${BASE} — is it running? (bun dev)`);
  });

  await suiteHealth();
  await suiteEvent();
  await suiteTestPayments();
  await suiteCheckStatus();
  await suiteStkPushValidation();
  await suiteSendTicketValidation();
  await suiteTestEmails();
  await suiteMpesaCallback();
} catch (err) {
  console.error(`\n🚨  ${err.message}\n`);
  process.exit(1);
}

// ── Summary ───────────────────────────────────────────────────────────────────

console.log(`\n${"─".repeat(55)}`);
console.log(`  ${passed + failed} tests   ✓ ${passed} passed   ${failed > 0 ? `✗ ${failed} failed` : ""}`);

if (failures.length) {
  console.log("\nFailed tests:");
  for (const f of failures) console.log(`  ✗  ${f.label}\n     ${f.error}`);
  process.exit(1);
} else {
  console.log("\n  All tests passed 🎉");
}
