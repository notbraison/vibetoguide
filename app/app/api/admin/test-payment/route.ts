import { NextRequest, NextResponse } from 'next/server'
import {
  getTestPayment,
  completeTestPayment,
  failTestPayment,
  getAllTestPayments,
  clearTestPayments,
} from '@/lib/test-payments'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const checkoutRequestId = searchParams.get('checkoutRequestId')

    if (checkoutRequestId) {
      const payment = getTestPayment(checkoutRequestId)
      return NextResponse.json(payment || { error: 'Payment not found' })
    }

    const allPayments = getAllTestPayments()
    return NextResponse.json(allPayments)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch test payments' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, checkoutRequestId, transactionId, errorMessage } = body

    if (action === 'complete') {
      if (!checkoutRequestId || !transactionId) {
        return NextResponse.json(
          { error: 'Missing required fields' },
          { status: 400 }
        )
      }
      const payment = completeTestPayment(checkoutRequestId, transactionId)
      return NextResponse.json({
        success: !!payment,
        data: payment,
      })
    }

    if (action === 'fail') {
      if (!checkoutRequestId || !errorMessage) {
        return NextResponse.json(
          { error: 'Missing required fields' },
          { status: 400 }
        )
      }
      const payment = failTestPayment(checkoutRequestId, errorMessage)
      return NextResponse.json({
        success: !!payment,
        data: payment,
      })
    }

    if (action === 'clear') {
      clearTestPayments()
      return NextResponse.json({ success: true, message: 'Test payments cleared' })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to process test payment' },
      { status: 500 }
    )
  }
}
