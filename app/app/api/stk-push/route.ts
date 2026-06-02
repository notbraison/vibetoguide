import { NextRequest, NextResponse } from 'next/server'
import { initiateStkPush } from '@/lib/daraja'
import { getActiveTier } from '@/lib/pricing'
import { createTestPayment } from '@/lib/test-payments'

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string
      email?: string
      phone?: string
      ticketType?: string
    }

    const { name, email, phone, ticketType } = body

    // Validate inputs
    if (!name || !email || !phone || !ticketType) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Re-derive amount server-side from EVENT_CONFIG
    const tier = getActiveTier()
    if (!tier) {
      return NextResponse.json(
        { error: 'No active event' },
        { status: 400 }
      )
    }

    const amount = tier.price

    // Initiate STK push
    const result = await initiateStkPush(
      phone,
      amount,
      `TICKET-${Date.now()}`,
      `Vibe to Guide Ticket - ${ticketType}`
    )

    if ('error' in result) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      )
    }

    // Log payment for admin testing
    createTestPayment(
      result.checkoutRequestId,
      phone,
      name,
      email,
      amount
    )

    return NextResponse.json({
      checkoutRequestId: result.checkoutRequestId,
      merchantRequestId: result.merchantRequestId,
    })
  } catch (error) {
    console.error('[STK Push] Error:', error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    )
  }
}
