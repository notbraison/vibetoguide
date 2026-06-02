'use client'

import { useEffect, useRef } from 'react'
import { maskPhoneForDisplay } from '@/lib/phone-utils'
import TicketBadge from './TicketBadge'

interface SuccessTicketProps {
  name: string
  phone: string
  ticketType: string
  amount: number
  transactionId: string
  currency: string
  eventDate: string
  eventTime: string
  onDownloadPdf: () => void
  onShare: () => void
}

export default function SuccessTicket({
  name,
  phone,
  ticketType,
  amount,
  transactionId,
  currency,
  eventDate,
  eventTime,
  onDownloadPdf,
  onShare,
}: SuccessTicketProps) {
  const checkmarkRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    // Animate checkmark on mount
    if (checkmarkRef.current) {
      const path = checkmarkRef.current.querySelector('path')
      if (path) {
        const length = path.getTotalLength()
        path.style.strokeDasharray = String(length)
        path.style.strokeDashoffset = String(length)
        path.style.animation = `drawStroke 0.6s ease-in-out forwards`

        const style = document.createElement('style')
        style.textContent = `
          @keyframes drawStroke {
            to {
              stroke-dashoffset: 0;
            }
          }
        `
        document.head.appendChild(style)
      }
    }
  }, [])

  return (
    <div className="space-y-6">
      {/* Animated Checkmark */}
      <div className="flex justify-center">
        <svg
          ref={checkmarkRef}
          width="80"
          height="80"
          viewBox="0 0 80 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="40" cy="40" r="38" stroke="#1a5c2e" strokeWidth="2" />
          <path
            d="M25 40L35 50L55 30"
            stroke="#1a5c2e"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Success Heading */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-[#111111] mb-2">
          Payment Confirmed! 🎉
        </h1>
        <p className="text-sm text-gray-600">
          Your spot is secured. See you on the trail!
        </p>
      </div>

      {/* Ticket Card */}
      <div className="border-2 border-[#1a5c2e] rounded-2xl p-5 bg-[#f0f5f1] space-y-4">
        {/* Ticket Header */}
        <div className="pb-4 border-b-2 border-dashed border-[#1a5c2e]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-600 uppercase tracking-wide font-semibold mb-1">
                Name
              </p>
              <p className="font-semibold text-[#111111]">{name}</p>
            </div>
            <div>
              <TicketBadge label={ticketType} />
            </div>
          </div>
        </div>

        {/* Ticket Details */}
        <div className="space-y-3">
          <div>
            <p className="text-xs text-gray-600 uppercase tracking-wide font-semibold mb-1">
              M-Pesa Number
            </p>
            <p className="text-sm text-[#111111] font-mono">
              {maskPhoneForDisplay(phone)}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-600 uppercase tracking-wide font-semibold mb-1">
              Amount Paid
            </p>
            <p className="text-lg font-bold text-[#1a5c2e]">
              {currency} {amount.toLocaleString('en-KE')}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-600 uppercase tracking-wide font-semibold mb-1">
              Transaction ID
            </p>
            <p className="text-xs text-[#111111] font-mono break-all bg-white rounded p-2">
              {transactionId}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <p className="text-xs text-gray-600 uppercase tracking-wide font-semibold mb-1">
                Date
              </p>
              <p className="text-sm text-[#111111]">{eventDate}</p>
            </div>
            <div>
              <p className="text-xs text-gray-600 uppercase tracking-wide font-semibold mb-1">
                Time
              </p>
              <p className="text-sm text-[#111111]">{eventTime}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-3">
        <button
          onClick={onDownloadPdf}
          className="w-full py-4 bg-[#1a5c2e] text-[#c9a84c] font-bold rounded-xl text-sm tracking-wide hover:bg-[#164d26] active:scale-95 transition"
        >
          📥 Download Ticket PDF
        </button>
        <button
          onClick={onShare}
          className="w-full py-4 border-2 border-[#1a5c2e] text-[#1a5c2e] font-bold rounded-xl text-sm tracking-wide hover:bg-[#f0f5f1] active:scale-95 transition"
        >
          📤 Share
        </button>
      </div>

      {/* Footer */}
      <div className="text-center pt-4 border-t border-gray-300">
        <p className="text-xs text-gray-500">
          © Vibe to Guide - Good Vibes, Good Guide
        </p>
      </div>
    </div>
  )
}
