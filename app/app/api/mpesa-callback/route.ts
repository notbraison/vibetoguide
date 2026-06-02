import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('[M-Pesa Callback] Received:', JSON.stringify(body, null, 2))

    // Always respond with success to acknowledge receipt
    return NextResponse.json({
      ResultCode: 0,
      ResultDesc: 'Accepted',
    })
  } catch (error) {
    console.error('[M-Pesa Callback] Error:', error)
    // Still return success to acknowledge receipt
    return NextResponse.json({
      ResultCode: 0,
      ResultDesc: 'Accepted',
    })
  }
}
