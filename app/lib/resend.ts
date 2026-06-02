import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export function generateTicketHTML(
  ticketData: {
    name: string
    phone: string
    ticketType: string
    amount: number
    transactionId: string
    eventName: string
    eventDate: string
    eventTime: string
    meetupPoint: string
  }
): string {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f7f4; }
          .card { background: white; border-radius: 12px; padding: 30px; margin: 20px 0; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
          .header { background: #1a5c2e; color: white; padding: 20px; border-radius: 12px 12px 0 0; text-align: center; margin: -30px -30px 20px -30px; }
          .brand { font-size: 24px; font-weight: bold; margin: 0; }
          .brand-sub { font-size: 14px; margin-top: 5px; opacity: 0.9; }
          .checkmark { color: #c9a84c; margin-right: 8px; }
          .section { margin-bottom: 20px; }
          .section-title { font-weight: 600; color: #1a5c2e; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; }
          .section-value { font-size: 16px; color: #111111; }
          .divider { border-top: 1px dashed #1a5c2e; margin: 15px 0; }
          .button { display: inline-block; background: #1a5c2e; color: #c9a84c; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; margin-top: 15px; }
          .footer { text-align: center; font-size: 12px; color: #888; margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e5e5; }
          .alert { background: #f0f5f1; border-left: 4px solid #1a5c2e; padding: 15px; border-radius: 4px; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="card">
            <div class="header">
              <div class="brand"><span class="checkmark">✓</span>Your Ticket Confirmed</div>
              <div class="brand-sub">Vibe to Guide - Good Vibes, Good Guide</div>
            </div>

            <div class="section">
              <div class="section-title">Ticket Holder</div>
              <div class="section-value">${ticketData.name}</div>
            </div>

            <div class="divider"></div>

            <div class="section">
              <div class="section-title">Ticket Details</div>
              <div class="section-value">
                <strong>${ticketData.ticketType}</strong><br>
                <span style="color: #c9a84c; font-size: 20px; font-weight: bold;">KES ${ticketData.amount.toLocaleString('en-KE')}</span>
              </div>
            </div>

            <div class="divider"></div>

            <div class="section">
              <div class="section-title">Event Details</div>
              <div style="color: #555; font-size: 14px;">
                <div style="margin-bottom: 8px;"><strong>${ticketData.eventName}</strong></div>
                <div style="margin-bottom: 4px;">📅 ${ticketData.eventDate}</div>
                <div style="margin-bottom: 4px;">🕖 ${ticketData.eventTime}</div>
                <div>📍 ${ticketData.meetupPoint}</div>
              </div>
            </div>

            <div class="divider"></div>

            <div class="section">
              <div class="section-title">Transaction ID</div>
              <div class="section-value" style="font-family: monospace; word-break: break-all;">${ticketData.transactionId}</div>
            </div>

            <div class="alert">
              <strong>Next Steps:</strong><br>
              Download your ticket PDF from the confirmation page and present it at the venue. You'll also receive an SMS confirmation to your phone.
            </div>

            <center>
              <a href="https://vibetoguide.com/tickets" class="button">View Your Ticket</a>
            </center>
          </div>

          <div class="footer">
            <p>© Vibe to Guide 2025 | Good Vibes, Good Guide</p>
            <p>Questions? Contact us at ${ticketData.phone}</p>
          </div>
        </div>
      </body>
    </html>
  `
}

export async function sendTicketEmail(
  to: string,
  ticketData: {
    name: string
    phone: string
    ticketType: string
    amount: number
    transactionId: string
    eventName: string
    eventDate: string
    eventTime: string
    meetupPoint: string
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'noreply@vibetoguide.com'
    const html = generateTicketHTML(ticketData)

    const result = await resend.emails.send({
      from: fromEmail,
      to: to,
      subject: `Your Vibe to Guide Ticket 🎟 - ${ticketData.eventDate}`,
      html: html,
    })

    console.log('[Resend] Email sent:', result)

    if (result.error) {
      return { success: false, error: result.error.message }
    }

    return { success: true }
  } catch (error) {
    console.error('[Resend] sendTicketEmail error:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}
