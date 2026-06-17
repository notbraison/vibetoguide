import { stmts } from "./db.js";

/** @type {Map<string, object>} */
const testPayments = new Map();
let testPaymentSeq = 1;

export async function createTestPayment({ phone, amount, ticketType, name, email } = {}) {
  const id = `TEST_${Date.now()}_${testPaymentSeq++}`;
  const payment = {
    checkoutRequestId: id,
    merchantRequestId: `MR_${id}`,
    phone,
    amount,
    ticketType,
    name,
    email,
    status: "PENDING",
    createdAt: new Date().toISOString(),
  };

  // Save to database
  try {
    await stmts.insertPayment({
      checkoutRequestId: id,
      merchantRequestId: `MR_${id}`,
      phone: phone,
      amount: amount,
      ticketType: ticketType,
      name: name,
      email: email,
      status: "PENDING",
    });
  } catch (err) {
    console.warn("[store] Failed to insert test payment to db:", err.message);
  }

  testPayments.set(id, payment);
  return payment;
}

export async function getTestPayments() {
  try {
    const rows = await stmts.listPayments();
    return rows.map((row) => ({
      checkoutRequestId: row.checkout_request_id,
      merchantRequestId: row.merchant_request_id,
      phone: row.phone,
      amount: row.amount,
      ticketType: row.ticket_type,
      name: row.name,
      email: row.email,
      status: row.status,
      transactionId: row.transaction_id,
      error: row.error,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  } catch (err) {
    console.warn("[store] Failed to fetch payments from db:", err.message);
    return Array.from(testPayments.values());
  }
}

export async function completeTestPayment(checkoutRequestId, transactionId) {
  const txnId = transactionId ?? `REC${Date.now()}`;

  // Check if payment exists in DB or memory
  const dbRow = await stmts.getPayment(checkoutRequestId);
  const p = testPayments.get(checkoutRequestId);

  if (!dbRow && !p) {
    return null;
  }

  // Update database
  try {
    await stmts.updatePayment({
      checkoutRequestId: checkoutRequestId,
      status: "SUCCESS",
      transactionId: txnId,
      error: null,
    });
  } catch (err) {
    console.warn("[store] Failed to update payment in db:", err.message);
  }

  // Also update in-memory for polling
  if (p) {
    p.status = "SUCCESS";
    p.transactionId = txnId;
    p.completedAt = new Date().toISOString();
  }

  // Resolve any polling waiters
  pendingCallbacks.set(checkoutRequestId, {
    status: "SUCCESS",
    transactionId: txnId,
  });

  return p || { checkoutRequestId, status: "SUCCESS", transactionId: txnId };
}

export async function failTestPayment(checkoutRequestId, reason = "Cancelled by user") {
  // Check if payment exists in DB or memory
  const dbRow = await stmts.getPayment(checkoutRequestId);
  const p = testPayments.get(checkoutRequestId);

  if (!dbRow && !p) {
    return null;
  }

  // Update database
  try {
    await stmts.updatePayment({
      checkoutRequestId: checkoutRequestId,
      status: "CANCELLED",
      transactionId: null,
      error: reason,
    });
  } catch (err) {
    console.warn("[store] Failed to update payment in db:", err.message);
  }

  // Also update in-memory for polling
  if (p) {
    p.status = "CANCELLED";
    p.error = reason;
    p.failedAt = new Date().toISOString();
  }

  // Resolve any polling waiters
  pendingCallbacks.set(checkoutRequestId, { status: "CANCELLED", error: reason });

  return p || { checkoutRequestId, status: "CANCELLED", error: reason };
}

export async function clearTestPayments() {
  try {
    await stmts.clearPayments();
  } catch (err) {
    console.warn("[store] Failed to clear payments from db:", err.message);
  }
  testPayments.clear();
}

// ── Test emails ───────────────────────────────────────────────────────────────

/** @type {object[]} */
const testEmails = [];

export async function addTestEmail(payload) {
  const emailPayload = { ...payload, capturedAt: new Date().toISOString() };

  // Save to database
  try {
    await stmts.insertEmail(JSON.stringify(emailPayload));
  } catch (err) {
    console.warn("[store] Failed to insert email to db:", err.message);
  }

  testEmails.unshift(emailPayload);
}

export async function getTestEmails() {
  try {
    const rows = await stmts.listEmails();
    return rows.map((row) => ({
      id: row.id,
      ...JSON.parse(row.payload),
      capturedAt: row.captured_at,
    }));
  } catch (err) {
    console.warn("[store] Failed to fetch emails from db:", err.message);
    return [...testEmails];
  }
}

export async function clearTestEmails() {
  try {
    await stmts.clearEmails();
  } catch (err) {
    console.warn("[store] Failed to clear emails from db:", err.message);
  }
  testEmails.length = 0;
}

// ── Pending callback resolution ───────────────────────────────────────────────
// When /mpesa-callback fires, we store the result here so /check-status
// can return it without hitting Safaricom's query API again.

/** @type {Map<string, object>} */
const pendingCallbacks = new Map();

/**
 * Store a resolved result for a checkout request (called from callback handler).
 */
export function resolvePendingPayment(checkoutRequestId, result) {
  if (result) {
    pendingCallbacks.set(checkoutRequestId, result);
    return result;
  }
  // Called with no result = just read+remove
  const existing = pendingCallbacks.get(checkoutRequestId);
  if (existing) {
    pendingCallbacks.delete(checkoutRequestId);
    return existing;
  }
  return null;
}

/**
 * Check if a callback result is waiting (does not consume it).
 */
export function getPendingPayment(checkoutRequestId) {
  return pendingCallbacks.get(checkoutRequestId) ?? null;
}