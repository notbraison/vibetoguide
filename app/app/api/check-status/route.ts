import { NextRequest, NextResponse } from 'next/server'
import { queryStkStatus } from '@/lib/daraja'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const checkoutRequestId = searchParams.get('checkoutRequestId')

    if (!checkoutRequestId) {
      return NextResponse.json(
        { error: 'Missing checkoutRequestId' },
        { status: 400 }
      )
    }

    const result = await queryStkStatus(checkoutRequestId)

    return NextResponse.json(result)
  } catch (error) {
    console.error('[Check Status] Error:', error)
    return NextResponse.json(
      {
        status: 'ERROR',
        message: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    )
  }
}
