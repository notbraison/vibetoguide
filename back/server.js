import { stkPush, checkTransactionStatus } from "./mpesa.js";
import { sendTicketEmail, verifyResendKey } from "./email.js";
import {
  getEvent,
  updateEvent,
  resetEvent,
  getActiveTier,
} from "./event.js";
import {
  createTestPayment,
  getTestPayments,
  completeTestPayment,
  failTestPayment,
  clearTestPayments,
  getTestEmails,
  addTestEmail,
  clearTestEmails,
  getPendingPayment,
  resolvePendingPayment,
} from "./store.js";
import { stmts } from "./db.js";

const PORT = process.env.PORT || 3001;

// ── Router ────────────────────────────────────────────────────────────────────

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function notFound() {
  return json({ error: "Not found" }, 404);
}

function methodNotAllowed() {
  return json({ error: "Method not allowed" }, 405);
}

async function parseBody(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

// ── Handlers ──────────────────────────────────────────────────────────────────

/** POST /stk-push */
async function handleStkPush(req) {
  const { name, email, phone, ticketType } = await parseBody(req);

  if (!name || !email || !phone || !ticketType) {
    return json({ error: "name, email, phone and ticketType are required" }, 400);
  }

  const event = getEvent();
  const tier = getActiveTier(ticketType);
  if (!tier) {
    return json({ error: `Unknown ticket type: ${ticketType}` }, 400);
  }

  try {
    const result = await stkPush({
      phone,
      amount: tier.price,
      accountRef: event.name,
      description: `${ticketType} ticket – ${event.name}`,
    });

    const checkoutRequestId = result.CheckoutRequestID;
    const merchantRequestId = result.MerchantRequestID;

    // Record payment to database
    try {
      await stmts.insertPayment({
        checkoutRequestId: checkoutRequestId,
        merchantRequestId: merchantRequestId,
        phone: phone,
        amount: tier.price,
        ticketType: ticketType,
        name: name,
        email: email,
        status: "PENDING",
      });
    } catch (dbErr) {
      console.warn("[stk-push] Failed to record payment to db:", dbErr.message);
    }

    return json({
      checkoutRequestId,
      merchantRequestId,
    });
  } catch (err) {
    console.error("[stk-push]", err.message);
    return json({ error: err.message }, 500);
  }
}

/** GET /check-status?checkoutRequestId=... */
async function handleCheckStatus(req) {
  const url = new URL(req.url);
  const checkoutRequestId = url.searchParams.get("checkoutRequestId");

  if (!checkoutRequestId) {
    return json({ error: "checkoutRequestId query param is required" }, 400);
  }

  // Check in-memory resolved payments first (set by callback)
  const resolved = resolvePendingPayment(checkoutRequestId);
  if (resolved) return json(resolved);

  // Fall back to querying Safaricom directly
  try {
    const result = await checkTransactionStatus(checkoutRequestId);
    return json(result);
  } catch (err) {
    console.error("[check-status]", err.message);
    return json({ error: err.message }, 500);
  }
}

/** POST /send-ticket */
async function handleSendTicket(req) {
  const body = await parseBody(req);
  const {
    name,
    email,
    phone,
    ticketType,
    amount,
    transactionId,
    eventName,
    eventDate,
    eventTime,
    meetupPoint,
  } = body;

  const event = getEvent();
  const actualEventName = eventName || event.name;
  const actualEventDate = eventDate || event.date;
  const actualEventTime = eventTime || event.time;
  const actualMeetupPoint = meetupPoint || event.meetupLocation || event.meetupPoint;

  const missing = [
    "name", "email", "phone", "ticketType",
    "amount", "transactionId",
  ].filter((k) => !body[k]);

  if (missing.length || !actualEventName) {
    const errorMsg = missing.length
      ? `Missing fields: ${missing.join(", ")}`
      : "Missing eventName (no active event configured)";
    return json({ error: errorMsg }, 400);
  }

  try {
    await sendTicketEmail({
      name,
      email,
      phone,
      ticketType,
      amount,
      transactionId,
      eventName: actualEventName,
      eventDate: actualEventDate,
      eventTime: actualEventTime,
      meetupPoint: actualMeetupPoint,
    });
    return json({ success: true, ok: true });
  } catch (err) {
    console.error("[send-ticket]", err.message);
    return json({ error: err.message }, 500);
  }
}

/** POST /mpesa-callback */
async function handleMpesaCallback(req) {
  // Respond immediately — delay risks duplicate retries from Safaricom
  const body = await parseBody(req);

  // Process async after response is sent (handled by caller)
  queueMicrotask(async () => {
    try {
      const cb = body?.Body?.stkCallback;
      if (!cb) return;

      const { CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = cb;

      if (ResultCode !== 0) {
        console.log(`[callback] Payment failed – ${ResultDesc}`);
        getPendingPayment(CheckoutRequestID); // clean up if stored
        
        // Update database
        try {
          await stmts.updatePayment({
            checkoutRequestId: CheckoutRequestID,
            status: "CANCELLED",
            transactionId: null,
            error: ResultDesc,
          });
        } catch (dbErr) {
          console.warn("[callback] Failed to update payment in db:", dbErr.message);
        }

        resolvePendingPayment(CheckoutRequestID, {
          status: "CANCELLED",
          error: ResultDesc,
        });
        return;
      }

      const meta = {};
      for (const item of CallbackMetadata?.Item ?? []) {
        meta[item.Name] = item.Value;
      }

      console.log(
        `[callback] SUCCESS – KES ${meta.Amount} | Receipt: ${meta.MpesaReceiptNumber}`
      );

      // Update database with success
      try {
        await stmts.updatePayment({
          checkoutRequestId: CheckoutRequestID,
          status: "SUCCESS",
          transactionId: meta.MpesaReceiptNumber,
          error: null,
        });
      } catch (dbErr) {
        console.warn("[callback] Failed to update payment in db:", dbErr.message);
      }

      resolvePendingPayment(CheckoutRequestID, {
        status: "SUCCESS",
        transactionId: meta.MpesaReceiptNumber,
        amount: meta.Amount,
        phone: meta.PhoneNumber,
        date: meta.TransactionDate,
      });
    } catch (err) {
      console.error("[callback] Processing error:", err.message);
    }
  });

  return json({ ResultCode: 0, ResultDesc: "Accepted" });
}

// ── Admin handlers ────────────────────────────────────────────────────────────

/** GET /admin/event  →  current event config
 *  POST /admin/event { ...fields }  →  update event config
 *  POST /admin/event { reset: true }  →  reset to defaults
 */
async function handleAdminEvent(req) {
  if (req.method === "GET") {
    return json(getEvent());
  }
  if (req.method === "POST") {
    const body = await parseBody(req);
    if (body.reset) {
      await resetEvent();
      return json(getEvent());
    }
    await updateEvent(body);
    return json(getEvent());
  }
  return methodNotAllowed();
}

/** GET /admin/test-email  →  list captured test emails
 *  POST /admin/test-email { clear: true }  →  wipe list
 */
async function handleAdminTestEmail(req) {
  if (req.method === "GET") {
    return json({ emails: await getTestEmails() });
  }
  if (req.method === "POST") {
    const body = await parseBody(req);
    if (body.clear) {
      await clearTestEmails();
      return json({ success: true });
    }
    // Accept an email payload to capture (used by email module in test mode)
    await addTestEmail(body);
    return json({ success: true });
  }
  return methodNotAllowed();
}

/** GET  /admin/test-payment  →  list test payments
 *  POST /admin/test-payment { action, ...params }
 *    actions: create | complete | fail | clear
 */
async function handleAdminTestPayment(req) {
  if (req.method === "GET") {
    return json({ payments: await getTestPayments() });
  }
  if (req.method === "POST") {
    const body = await parseBody(req);
    let action = body.action;
    if (!action && body.status) {
      if (body.status === "SUCCESS") {
        action = "complete";
      } else if (body.status === "CANCELLED") {
        action = "fail";
      }
    }
    switch (action) {
      case "create": {
        const p = await createTestPayment(body);
        return json(p);
      }
      case "complete": {
        const p = await completeTestPayment(body.checkoutRequestId, body.transactionId);
        return p ? json(p) : json({ error: "Payment not found" }, 404);
      }
      case "fail": {
        const reason = body.reason || body.error || "Payment failed";
        const p = await failTestPayment(body.checkoutRequestId, reason);
        return p ? json(p) : json({ error: "Payment not found" }, 404);
      }
      case "clear":
        await clearTestPayments();
        return json({ success: true });
      default:
        return json({ error: "Unknown action" }, 400);
    }
  }
  return methodNotAllowed();
}

/** GET /admin/health  →  check service health (M-Pesa, Resend, etc.) */
async function handleAdminHealth(req) {
  if (req.method !== "GET") return methodNotAllowed();

  const mpesaEnv = process.env.MPESA_ENV ?? "sandbox";
  const mpesaKey = Boolean(process.env.MPESA_CONSUMER_KEY);
  const mpesaSecret = Boolean(process.env.MPESA_CONSUMER_SECRET);
  const resendStatus = await verifyResendKey();

  return json({
    status: "ok",
    timestamp: new Date().toISOString(),
    services: {
      mpesa: {
        env: mpesaEnv,
        configured: mpesaKey && mpesaSecret,
        consumerKey: mpesaKey ? "configured" : "missing",
        consumerSecret: mpesaSecret ? "configured" : "missing",
      },
      resend: {
        valid: resendStatus.valid,
        email: resendStatus.email || null,
        error: resendStatus.error || null,
      },
    },
  });
}

// ── Admin Session Handlers & Helpers ──────────────────────────────────────────

const activeSessions = new Set();

function getSessionToken(req) {
  const cookieHeader = req.headers.get("cookie") || "";
  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((c) => {
      const parts = c.trim().split("=");
      return [parts[0], parts.slice(1).join("=")];
    })
  );
  return cookies["session_token"];
}

async function handleAdminLogin(req) {
  const { password } = await parseBody(req);
  const adminPassword = process.env.ADMIN_PASSWORD || "";
  if (!adminPassword || password === adminPassword) {
    const token = Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
    activeSessions.add(token);
    const response = json({ ok: true });
    response.headers.set("Set-Cookie", `session_token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`);
    return response;
  }
  return json({ error: "Invalid password" }, 401);
}

async function handleAdminLogout(req) {
  const token = getSessionToken(req);
  if (token) activeSessions.delete(token);
  const response = json({ ok: true });
  response.headers.set("Set-Cookie", "session_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
  return response;
}

async function handleAdminMe(req) {
  const adminPassword = process.env.ADMIN_PASSWORD || "";
  if (!adminPassword) {
    return json({ ok: true });
  }
  const token = getSessionToken(req);
  if (token && activeSessions.has(token)) {
    return json({ ok: true });
  }
  return json({ error: "Unauthorized" }, 401);
}

// ── Main fetch handler ────────────────────────────────────────────────────────

Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    let path = url.pathname;
    const method = req.method;

    if (path.startsWith("/api")) {
      path = path.slice(4);
    }

    // CORS preflight
    if (method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(req),
      });
    }

    let response;

    // Admin authentication guard
    const adminPassword = process.env.ADMIN_PASSWORD || "";
    const isAdminRoute = path.startsWith("/admin/") && path !== "/admin/login" && path !== "/admin/logout";
    if (adminPassword && isAdminRoute) {
      const token = getSessionToken(req);
      if (!token || !activeSessions.has(token)) {
        response = json({ error: "Unauthorized" }, 401);
      }
    }

    if (!response) {
      if (path === "/stk-push" && method === "POST")         response = await handleStkPush(req);
      else if (path === "/check-status" && method === "GET") response = await handleCheckStatus(req);
      else if (path === "/send-ticket" && method === "POST") response = await handleSendTicket(req);
      else if (path === "/mpesa-callback")                   response = await handleMpesaCallback(req);
      else if (path === "/admin/login" && method === "POST") response = await handleAdminLogin(req);
      else if (path === "/admin/logout" && method === "POST") response = await handleAdminLogout(req);
      else if (path === "/admin/me" && method === "GET")     response = await handleAdminMe(req);
      else if (path === "/admin/event")                      response = await handleAdminEvent(req);
      else if (path === "/admin/test-email")                 response = await handleAdminTestEmail(req);
      else if (path === "/admin/test-payment")               response = await handleAdminTestPayment(req);
      else if (path === "/admin/health")                     response = await handleAdminHealth(req);
      else if (path === "/event" && method === "GET")        response = json(getEvent());
      else if (path === "/health" && method === "GET") {
        response = json({ status: "ok", env: process.env.MPESA_ENV ?? "sandbox", ts: new Date().toISOString() });
      } else {
        response = notFound();
      }
    }

    // Attach CORS headers to every response
    const headers = new Headers(response.headers);
    for (const [k, v] of Object.entries(corsHeaders(req))) headers.set(k, v);
    return new Response(response.body, { status: response.status, headers });
  },
});

console.log(`\nBackend  →  http://localhost:${PORT}`);
console.log(`   MPESA_ENV : ${process.env.MPESA_ENV ?? "sandbox"}`);
console.log(`   SHORT_CODE: ${process.env.MPESA_SHORTCODE ?? "(not set)"}\n`);

// ── Helpers ───────────────────────────────────────────────────────────────────

function corsHeaders(req) {
  const origin = req?.headers.get("origin") || process.env.FRONTEND_ORIGIN || "http://localhost:3000";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Cookie",
    "Access-Control-Allow-Credentials": "true",
  };
}

// ── Automatic ngrok Tunneling ──────────────────────────────────────────────────

function startNgrok() {
  const callbackUrl = process.env.MPESA_CALLBACK_URL;
  if (!callbackUrl) {
    console.log("[ngrok] No MPESA_CALLBACK_URL found in .env. Skipping auto-tunnel.");
    return;
  }

  if (!callbackUrl.includes("ngrok")) {
    console.log("[ngrok] MPESA_CALLBACK_URL is not an ngrok URL. Skipping auto-tunnel.");
    return;
  }

  if (process.env.NODE_ENV === "production" || process.env.DISABLE_NGROK === "true") {
    console.log("[ngrok] Disabled or in production environment. Skipping auto-tunnel.");
    return;
  }

  try {
    const url = new URL(callbackUrl);
    const domain = url.hostname;

    console.log(`[ngrok] Auto-starting ngrok tunnel: http://localhost:${PORT} ──> ${callbackUrl}`);

    const ngrokProcess = Bun.spawn(["npx", "ngrok", "http", String(PORT), "--domain", domain], {
      stdout: "ignore",
      stderr: "ignore",
    });

    const cleanup = () => {
      try {
        console.log("[ngrok] Killing ngrok process...");
        ngrokProcess.kill();
      } catch (e) {}
    };

    // Clean up process on exit
    process.on("exit", cleanup);
    process.on("SIGINT", () => {
      cleanup();
      process.exit(0);
    });
    process.on("SIGTERM", () => {
      cleanup();
      process.exit(0);
    });
  } catch (err) {
    console.error("[ngrok] Error starting ngrok tunnel:", err.message);
  }
}

startNgrok();