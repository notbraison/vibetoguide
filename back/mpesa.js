// ── M-Pesa Daraja API ─────────────────────────────────────────────────────────

function baseURL() {
  return process.env.MPESA_ENV === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
}

/** Generate OAuth token. Expires every hour — always fetch fresh. */
async function getAccessToken() {
  const key = process.env.MPESA_CONSUMER_KEY;
  const secret = process.env.MPESA_CONSUMER_SECRET;

  if (!key || !secret) {
    throw new Error("MPESA_CONSUMER_KEY and MPESA_CONSUMER_SECRET must be set in .env");
  }

  const credentials = btoa(`${key}:${secret}`);
  const res = await fetch(
    `${baseURL()}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${credentials}` } }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Token request failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  return data.access_token;
}

/** Timestamp in YYYYMMDDHHmmss format required by Safaricom */
function timestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}` +
    `${pad(d.getMonth() + 1)}` +
    `${pad(d.getDate())}` +
    `${pad(d.getHours())}` +
    `${pad(d.getMinutes())}` +
    `${pad(d.getSeconds())}`
  );
}

/** Base64(shortcode + passkey + timestamp) */
function makePassword(ts) {
  return btoa(`${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${ts}`);
}

/** Normalize any Kenyan phone format → 2547XXXXXXXX */
function normalizePhone(raw) {
  const n = raw.replace(/\D/g, "");
  if (n.startsWith("254")) return n;
  if (n.startsWith("0")) return "254" + n.slice(1);
  if (n.startsWith("+254")) return n.slice(1);
  return n;
}

/**
 * Initiate an STK Push.
 * @param {{ phone: string, amount: number, accountRef: string, description: string }} opts
 * @returns {Promise<{ CheckoutRequestID: string, MerchantRequestID: string, ... }>}
 */
export async function stkPush({ phone, amount, accountRef, description }) {
  const cbURL = process.env.MPESA_CALLBACK_URL;
  if (!cbURL || cbURL.includes("your-domain")) {
    throw new Error(
      "MPESA_CALLBACK_URL must be a real, publicly accessible URL (use ngrok locally)"
    );
  }

  const token = await getAccessToken();
  const ts = timestamp();

  const body = {
    BusinessShortCode: process.env.MPESA_SHORTCODE,
    Password: makePassword(ts),
    Timestamp: ts,
    TransactionType: "CustomerPayBillOnline",
    Amount: Math.round(amount),
    PartyA: normalizePhone(phone),
    PartyB: process.env.MPESA_SHORTCODE,
    PhoneNumber: normalizePhone(phone),
    CallBackURL: cbURL,
    AccountReference: accountRef,
    TransactionDesc: description,
  };

  const res = await fetch(`${baseURL()}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();

  if (!res.ok || data.ResponseCode !== "0") {
    throw new Error(
      data.errorMessage ?? data.ResponseDescription ?? `STK push failed (${res.status})`
    );
  }

  return data;
}

/**
 * Query STK Push transaction status from Safaricom.
 * @returns {{ status: 'PENDING'|'SUCCESS'|'CANCELLED', transactionId?: string, error?: string }}
 */
export async function checkTransactionStatus(checkoutRequestId) {
  const token = await getAccessToken();
  const ts = timestamp();

  const body = {
    BusinessShortCode: process.env.MPESA_SHORTCODE,
    Password: makePassword(ts),
    Timestamp: ts,
    CheckoutRequestID: checkoutRequestId,
  };

  const res = await fetch(`${baseURL()}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();

  // ResultCode 0 = success, 1032 = cancelled, 1037 = timeout, 17 = pending
  const code = Number(data.ResultCode ?? data.errorCode ?? -1);

  if (code === 0) {
    return { status: "SUCCESS", transactionId: data.MpesaReceiptNumber };
  }
  if (code === 1032 || code === 1037) {
    return { status: "CANCELLED", error: data.ResultDesc ?? "Cancelled" };
  }
  // Still in-flight or unknown
  return { status: "PENDING" };
}