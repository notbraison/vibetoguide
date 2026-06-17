import { addTestEmail } from "./store.js";

/**
 * Send a ticket confirmation email. Uses Resend in production (requires
 * `RESEND_API_KEY`). In dev/sandbox (no API key) we capture emails with
 * `addTestEmail` so test flows don't require credentials.
 */
export async function sendTicketEmail({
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
}) {
  if (!email) throw new Error('Missing recipient email')

  const payload = {
    to: email,
    subject: `Your ticket for ${eventName} 🎟️`,
    name,
    phone,
    ticketType,
    amount,
    transactionId,
    eventName,
    eventDate,
    eventTime,
    meetupPoint,
    sentAt: new Date().toISOString(),
  };

  const apiKey = (process.env.RESEND_API_KEY || '').trim()
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'no-reply@vibetoguide.com'
  const fromName = process.env.RESEND_FROM_NAME || 'Vibe to Guide'
  const replyTo = process.env.RESEND_REPLY_TO

  // Test / sandbox: capture and return early
  if (!apiKey) {
    console.log(`[email] TEST MODE – capturing email to ${email}`)
    try {
      await addTestEmail(payload)
    } catch (err) {
      console.warn('[email] Failed to add test email to store', err)
    }
    return { status: 'captured' }
  }

  const html = buildEmailHtml(payload)
  const text = buildEmailText(payload)

  // Send with simple retries and exponential backoff
  const maxAttempts = 3
  let lastErr = null
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const body = {
        from: `${fromName} <${fromEmail}>`,
        to: [email],
        subject: payload.subject,
        html,
        text,
      }
      if (replyTo) body.reply_to = replyTo

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      })

      const textRes = await res.text()
      let parsed = null
      try {
        parsed = JSON.parse(textRes)
      } catch (e) {
        parsed = { raw: textRes }
      }

      if (!res.ok) {
        lastErr = new Error(`Resend error (${res.status}): ${textRes}`)
        console.warn(`[email] attempt ${attempt} failed: ${res.status}`)
        // retry unless last attempt
        if (attempt < maxAttempts) await wait(attempt * 500)
        continue
      }

      console.log(`[email] Sent ticket to ${email} | txn: ${transactionId}`)
      return { status: 'sent', provider: 'resend', response: parsed }
    } catch (err) {
      lastErr = err
      console.warn(`[email] attempt ${attempt} threw:`, err)
      if (attempt < maxAttempts) await wait(attempt * 500)
    }
  }

  // All attempts failed
  console.error('[email] Failed to send email after retries', lastErr)
  throw lastErr || new Error('Failed to send email')
}

// ── HTML template ─────────────────────────────────────────────────────────────

function buildEmailHtml({
  name,
  ticketType,
  amount,
  transactionId,
  eventName,
  eventDate,
  eventTime,
  meetupPoint,
}) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: sans-serif; background: #f4f4f5; margin: 0; padding: 24px; }
    .card { background: #fff; border-radius: 8px; max-width: 480px; margin: 0 auto; padding: 32px; }
    h1 { margin: 0 0 4px; font-size: 22px; }
    .label { font-size: 12px; color: #71717a; text-transform: uppercase; letter-spacing: .05em; margin: 16px 0 2px; }
    .value { font-size: 16px; font-weight: 600; color: #18181b; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 99px; background: #dcfce7; color: #16a34a; font-size: 13px; font-weight: 600; margin-top: 16px; }
    hr { border: none; border-top: 1px solid #e4e4e7; margin: 24px 0; }
    .footer { font-size: 12px; color: #a1a1aa; text-align: center; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Hi ${name} 👋</h1>
    <p style="color:#52525b;margin:4px 0 0">Your ticket is confirmed.</p>
    <div class="badge">✓ Payment received</div>
    <hr />
    <div class="label">Event</div>
    <div class="value">${eventName}</div>
    ${eventDate ? `<div class="label">Date</div><div class="value">${eventDate}${eventTime ? " · " + eventTime : ""}</div>` : ""}
    ${meetupPoint ? `<div class="label">Meetup point</div><div class="value">${meetupPoint}</div>` : ""}
    <hr />
    <div class="label">Ticket type</div>
    <div class="value">${ticketType}</div>
    <div class="label">Amount paid</div>
    <div class="value">KES ${amount}</div>
    <div class="label">M-Pesa receipt</div>
    <div class="value">${transactionId}</div>
    <div class="footer">Keep this email as proof of payment. See you there!</div>
  </div>
</body>
</html>`;
}

function buildEmailText({ name, ticketType, amount, transactionId, eventName, eventDate, eventTime, meetupPoint }) {
  const lines = []
  lines.push(`Hi ${name},`)
  lines.push('Your ticket is confirmed.')
  lines.push('')
  lines.push(`Event: ${eventName}`)
  if (eventDate) lines.push(`Date: ${eventDate}${eventTime ? ' · ' + eventTime : ''}`)
  if (meetupPoint) lines.push(`Meetup point: ${meetupPoint}`)
  lines.push('')
  lines.push(`Ticket type: ${ticketType}`)
  lines.push(`Amount paid: KES ${amount}`)
  lines.push(`M-Pesa receipt: ${transactionId}`)
  lines.push('')
  lines.push('Keep this email as proof of payment. See you there!')
  return lines.join('\n')
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

/**
 * Verify that the Resend API key is valid by making a test API call.
 * Returns { valid: true, email: string } or { valid: false, error: string }
 */
export async function verifyResendKey() {
  const apiKey = (process.env.RESEND_API_KEY || '').trim()
  if (!apiKey) {
    return { valid: false, error: 'RESEND_API_KEY not configured' }
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    })

    if (res.status === 401 || res.status === 403) {
      return { valid: false, error: 'Invalid or expired API key' }
    }

    if (!res.ok) {
      const text = await res.text()
      return { valid: false, error: `API error ${res.status}: ${text}` }
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'no-reply@vibetoguide.com'
    return { valid: true, email: fromEmail }
  } catch (err) {
    return { valid: false, error: err.message }
  }
}