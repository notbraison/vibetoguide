import { NextRequest, NextResponse } from 'next/server'
import { getEventData, updateEventData, resetEventData } from '@/lib/admin-events'

export async function GET() {
  try {
    const eventData = getEventData()
    return NextResponse.json(eventData)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch event data' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action } = body

    if (action === 'reset') {
      const reset = resetEventData()
      return NextResponse.json({ success: true, data: reset })
    }

    // Update event
    const updates = {
      ...(body.eventName && { eventName: body.eventName }),
      ...(body.eventDate && { eventDate: body.eventDate }),
      ...(body.eventTime && { eventTime: body.eventTime }),
      ...(body.meetupPoint && { meetupPoint: body.meetupPoint }),
      ...(body.destination && { destination: body.destination }),
      ...(typeof body.isEventActive === 'boolean' && { isEventActive: body.isEventActive }),
      ...(body.earlyBirdPrice && { earlyBirdPrice: parseFloat(body.earlyBirdPrice) }),
      ...(body.earlyBirdCutoff && { earlyBirdCutoff: body.earlyBirdCutoff }),
      ...(body.regularPrice && { regularPrice: parseFloat(body.regularPrice) }),
      ...(body.currency && { currency: body.currency }),
      ...(body.contactPhone && { contactPhone: body.contactPhone }),
      ...(body.tillNumber && { tillNumber: body.tillNumber }),
    }

    const updated = updateEventData(updates)
    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to update event data' },
      { status: 500 }
    )
  }
}
