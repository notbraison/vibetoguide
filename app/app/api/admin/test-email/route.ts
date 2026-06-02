import { NextRequest, NextResponse } from 'next/server'
import {
  getAllTestEmails,
  getTestEmailById,
  clearTestEmails,
  getLatestTestEmail,
} from '@/lib/test-emails'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const emailId = searchParams.get('id')
    const latest = searchParams.get('latest')

    if (emailId) {
      const email = getTestEmailById(emailId)
      return NextResponse.json(email || { error: 'Email not found' })
    }

    if (latest) {
      const email = getLatestTestEmail()
      return NextResponse.json(email || { error: 'No emails sent yet' })
    }

    const allEmails = getAllTestEmails()
    return NextResponse.json(allEmails)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch test emails' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action } = body

    if (action === 'clear') {
      clearTestEmails()
      return NextResponse.json({
        success: true,
        message: 'Test emails cleared',
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to process test email action' },
      { status: 500 }
    )
  }
}
