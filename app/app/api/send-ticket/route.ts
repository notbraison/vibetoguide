import { NextRequest, NextResponse } from 'next/server'
import { sendTicketEmail, generateTicketHTML } from '@/lib/resend'
import { addTestEmail } from '@/lib/test-emails'

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string
      email?: string
      phone?: string
      ticketType?: string
      amount?: number
      transactionId?: string
      eventName?: string
      eventDate?: string
      eventTime?: string
      meetupPoint?: string
    }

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
    } = body

    // Validate inputs
    if (
      !name ||
      !email ||
      !phone ||
      !ticketType ||
      amount === undefined ||
      !transactionId ||
      !eventName ||
      !eventDate ||
      !eventTime ||
      !meetupPoint
    ) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Generate HTML for testing/logging
    const ticketHTML = generateTicketHTML({
      name,
      phone,
      ticketType,
      amount,
      transactionId,
      eventName,
      eventDate,
      eventTime,
      meetupPoint,
    })

    // Log email for admin testing
    addTestEmail({
      to: email,
      from: process.env.RESEND_FROM_EMAIL || 'noreply@vibetoguide.com',
      subject: `Your Vibe to Guide Ticket - ${transactionId}`,
      html: ticketHTML,
      status: 'sent',
    })

    const result = await sendTicketEmail(email, {
      name,
      phone,
      ticketType,
      amount,
      transactionId,
      eventName,
      eventDate,
      eventTime,
      meetupPoint,
    })

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to send email' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[Send Ticket] Error:', error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    )
  }
}
