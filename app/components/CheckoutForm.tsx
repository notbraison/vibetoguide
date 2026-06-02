'use client'

import { useState, useEffect } from 'react'
import { validateAndFormatPhone } from '@/lib/phone-utils'
import { EVENT_CONFIG } from '@/lib/event-config'
import { loadCheckoutData, saveCheckoutData } from '@/lib/checkout-storage'
import TicketBadge from './TicketBadge'
import PriceDisplay from './PriceDisplay'

interface CheckoutFormProps {
  ticketType: string
  price: number
  onSubmit: (data: { name: string; email: string; phone: string; ticketType: string }) => void
  isLoading?: boolean
}

export default function CheckoutForm({
  ticketType,
  price,
  onSubmit,
  isLoading = false,
}: CheckoutFormProps) {
  // Initialize from localStorage immediately
  const initialData = typeof window !== 'undefined' ? loadCheckoutData() : null
  
  const [fullName, setFullName] = useState(initialData?.fullName || '')
  const [email, setEmail] = useState(initialData?.email || '')
  const [phone, setPhone] = useState(initialData?.phone || '')
  const [phoneError, setPhoneError] = useState('')

  // Save form data to localStorage whenever it changes
  useEffect(() => {
    saveCheckoutData({ fullName, email, phone })
  }, [fullName, email, phone])

  const handlePhoneBlur = () => {
    if (!phone) {
      setPhoneError('')
      return
    }

    const validation = validateAndFormatPhone(phone)
    if (!validation.valid) {
      setPhoneError(validation.error || 'Invalid phone number')
    } else {
      setPhoneError('')
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!fullName.trim()) {
      return
    }

    if (!email.trim()) {
      return
    }

    if (!phone.trim()) {
      setPhoneError('Phone number is required')
      return
    }

    const validation = validateAndFormatPhone(phone)
    if (!validation.valid) {
      setPhoneError(validation.error || 'Invalid phone number')
      return
    }

    setPhoneError('')
    onSubmit({ name: fullName, email, phone, ticketType })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Card Header */}
      <div className="border-b border-gray-200 pb-6 mb-6">
        {/* Logo Mark */}
        <div className="flex justify-center mb-3">
          <div className="w-12 h-12 bg-[#1a5c2e] rounded-full flex items-center justify-center">
            <span className="text-xl font-bold italic text-[#c9a84c]">VG</span>
          </div>
        </div>

        {/* Brand Name */}
        <div className="text-center mb-4">
          <div className="text-xl font-bold flex items-center justify-center gap-1">
            <span className="text-[#c9a84c] italic">Vibe</span>
            <span className="text-gray-400">to</span>
            <span className="text-[#1a4f8a]">Guide</span>
          </div>
        </div>

        {/* Tagline */}
        <p className="text-center text-xs text-gray-500 mb-3">Secure your spot</p>

        {/* Event Details */}
        <div className="text-center space-y-1 text-xs">
          <p className="font-semibold text-[#1a5c2e]">{EVENT_CONFIG.eventName}</p>
          <p className="text-gray-600">📅 {EVENT_CONFIG.eventDate}</p>
          <p className="text-gray-600">🕖 {EVENT_CONFIG.eventTime}</p>
          <p className="text-gray-600">📍 {EVENT_CONFIG.meetupPoint}</p>
        </div>
      </div>

      {/* Ticket Type Badge and Price */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
            Ticket Type
          </span>
        </div>
        <TicketBadge label={ticketType} />
        <PriceDisplay amount={price} currency={EVENT_CONFIG.currency} />
      </div>

      {/* Form Inputs */}
      <div className="space-y-4 pt-4">
        {/* Full Name */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
            Full Name
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Enter your full name"
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#1a5c2e] focus:ring-1 focus:ring-[#1a5c2e] text-sm outline-none transition bg-white disabled:bg-gray-50"
            disabled={isLoading}
            required
          />
        </div>

        {/* Email */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#1a5c2e] focus:ring-1 focus:ring-[#1a5c2e] text-sm outline-none transition bg-white disabled:bg-gray-50"
            disabled={isLoading}
            required
          />
        </div>

        {/* M-Pesa Number */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
            M-Pesa Number
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onBlur={handlePhoneBlur}
            placeholder="07XX XXX XXX"
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#1a5c2e] focus:ring-1 focus:ring-[#1a5c2e] text-sm outline-none transition bg-white disabled:bg-gray-50"
            disabled={isLoading}
            required
          />
          {phoneError && <p className="text-xs text-red-600 mt-1">{phoneError}</p>}
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading || !fullName.trim() || !email.trim() || !phone.trim()}
        className="w-full py-4 bg-[#1a5c2e] text-[#c9a84c] font-bold rounded-xl text-sm tracking-wide hover:bg-[#164d26] active:scale-95 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isLoading && (
          <svg
            className="animate-spin h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        )}
        {isLoading ? 'Sending prompt...' : 'Request Payment via M-Pesa'}
      </button>

      {/* Card Footer */}
      <div className="border-t border-gray-200 pt-4 text-center space-y-2">
        <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
          🔒 Payments secured by M-Pesa & Safaricom
        </p>
        <p className="text-xs text-gray-500">
          You will receive an STK push prompt on your phone
        </p>
      </div>
    </form>
  )
}
