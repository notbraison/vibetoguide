'use client'

import { useState, useEffect } from 'react'

interface EventData {
  eventName: string
  eventDate: string
  eventTime: string
  meetupPoint: string
  destination: string
  isEventActive: boolean
  earlyBirdPrice: number
  earlyBirdCutoff: string
  regularPrice: number
  currency: string
  contactPhone: string
  tillNumber: string
}

export default function EventManager() {
  const [event, setEvent] = useState<EventData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetchEvent()
  }, [])

  const fetchEvent = async () => {
    try {
      const res = await fetch('/api/admin/event')
      const data = await res.json()
      setEvent(data)
    } catch (error) {
      setMessage('Failed to fetch event data')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (field: keyof EventData, value: any) => {
    if (!event) return
    setEvent({
      ...event,
      [field]: value,
    })
  }

  const handleSave = async () => {
    if (!event) return
    setSaving(true)
    setMessage('')

    try {
      const res = await fetch('/api/admin/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      })

      const result = await res.json()
      if (result.success) {
        setMessage('Event updated successfully')
        setTimeout(() => setMessage(''), 3000)
      } else {
        setMessage('Failed to update event')
      }
    } catch (error) {
      setMessage('Error updating event')
      console.error(error)
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    if (!confirm('Reset event to defaults?')) return

    setSaving(true)
    setMessage('')

    try {
      const res = await fetch('/api/admin/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset' }),
      })

      const result = await res.json()
      if (result.success) {
        setEvent(result.data)
        setMessage('Event reset to defaults')
        setTimeout(() => setMessage(''), 3000)
      }
    } catch (error) {
      setMessage('Failed to reset event')
      console.error(error)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="text-center py-8">Loading event data...</div>
  }

  if (!event) {
    return <div className="text-center py-8">Failed to load event</div>
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold mb-6 text-[#111111]">Event Information</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">Event Name</label>
            <input
              type="text"
              value={event.eventName}
              onChange={(e) => handleChange('eventName', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a5c2e]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Event Date</label>
            <input
              type="text"
              value={event.eventDate}
              onChange={(e) => handleChange('eventDate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a5c2e]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Event Time</label>
            <input
              type="text"
              value={event.eventTime}
              onChange={(e) => handleChange('eventTime', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a5c2e]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Meetup Point</label>
            <input
              type="text"
              value={event.meetupPoint}
              onChange={(e) => handleChange('meetupPoint', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a5c2e]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Destination</label>
            <input
              type="text"
              value={event.destination}
              onChange={(e) => handleChange('destination', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a5c2e]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Contact Phone</label>
            <input
              type="text"
              value={event.contactPhone}
              onChange={(e) => handleChange('contactPhone', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a5c2e]"
            />
          </div>
        </div>

        <div className="border-t pt-4 mt-4">
          <h3 className="font-medium mb-4">Pricing</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Early Bird Price (KES)</label>
              <input
                type="number"
                value={event.earlyBirdPrice}
                onChange={(e) => handleChange('earlyBirdPrice', parseFloat(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a5c2e]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Early Bird Cutoff Date</label>
              <input
                type="text"
                placeholder="YYYY-MM-DD"
                value={event.earlyBirdCutoff}
                onChange={(e) => handleChange('earlyBirdCutoff', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a5c2e]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Regular Price (KES)</label>
              <input
                type="number"
                value={event.regularPrice}
                onChange={(e) => handleChange('regularPrice', parseFloat(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a5c2e]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Till Number</label>
              <input
                type="text"
                value={event.tillNumber}
                onChange={(e) => handleChange('tillNumber', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a5c2e]"
              />
            </div>
          </div>
        </div>

        <div className="border-t pt-4 mt-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={event.isEventActive}
              onChange={(e) => handleChange('isEventActive', e.target.checked)}
              className="w-5 h-5 rounded border-gray-300 text-[#1a5c2e] focus:ring-[#1a5c2e]"
            />
            <span className="font-medium">Event is Active</span>
          </label>
          <p className="text-sm text-gray-500 mt-2">
            {event.isEventActive ? 'Checkout form is visible to users' : 'Checkout form is hidden, no-event page shown'}
          </p>
        </div>

        {message && (
          <div className={`mt-4 p-3 rounded-lg text-sm ${
            message.includes('success') 
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            {message}
          </div>
        )}

        <div className="flex gap-3 mt-6">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 bg-[#1a5c2e] text-white font-medium py-2 rounded-lg hover:bg-[#164d26] disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          <button
            onClick={handleReset}
            disabled={saving}
            className="flex-1 bg-gray-300 text-gray-700 font-medium py-2 rounded-lg hover:bg-gray-400 disabled:opacity-50"
          >
            Reset to Defaults
          </button>
        </div>
      </div>
    </div>
  )
}
