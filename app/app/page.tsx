'use client'

import { useState, useEffect } from 'react'
import NoEventCard from '@/components/NoEventCard'
import CheckoutForm from '@/components/CheckoutForm'
import StatusPoller from '@/components/StatusPoller'
import { validateAndFormatPhone } from '@/lib/phone-utils'
import { clearCheckoutData } from '@/lib/checkout-storage'

type State =
  | 'loading'
  | 'no-event'
  | 'idle'
  | 'processing'
  | 'polling'
  | 'timeout'
  | 'error'

interface FormData {
  name: string
  email: string
  phone: string
  ticketType: string
}

interface PollingData {
  checkoutRequestId: string
}

interface EventData {
  eventName: string
  eventDate: string
  eventTime: string
  meetupPoint: string
  isEventActive: boolean
  earlyBirdPrice: number
  earlyBirdCutoff: string
  regularPrice: number
  currency: string
}

export default function CheckoutPage() {
  const [state, setState] = useState<State>('loading')
  const [eventData, setEventData] = useState<EventData | null>(null)
  const [formData, setFormData] = useState<FormData | null>(null)
  const [pollingData, setPollingData] = useState<PollingData | null>(null)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    fetchEventData()
  }, [])

  const fetchEventData = async () => {
    try {
      const res = await fetch('/api/admin/event')
      const data = await res.json()
      setEventData(data)

      // Determine if we have an active tier
      if (data.isEventActive) {
        const today = new Date().toISOString().split('T')[0]
        const cutoffDate = data.earlyBirdCutoff
        // We'll use regular price for now (simplified)
        setState('idle')
      } else {
        setState('no-event')
      }
    } catch (error) {
      console.error('[Page] Failed to fetch event:', error)
      setState('no-event')
    }
  }

  const getActiveTier = () => {
    if (!eventData || !eventData.isEventActive) return null

    const today = new Date().toISOString().split('T')[0]
    const cutoffDate = eventData.earlyBirdCutoff

    if (today <= cutoffDate) {
      return {
        label: 'Early Bird',
        price: eventData.earlyBirdPrice,
      }
    }

    return {
      label: 'Regular',
      price: eventData.regularPrice,
    }
  }

  const tier = getActiveTier()
  const ticketLabel = tier?.label || ''
  const price = tier?.price || 0

  const handleSubmitForm = async (data: FormData) => {
    setFormData(data)
    setState('processing')
    setErrorMessage('')

    try {
      const validation = validateAndFormatPhone(data.phone)
      if (!validation.valid || !validation.formatted) {
        throw new Error('Invalid phone number')
      }

      const response = await fetch('/api/stk-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          phone: validation.formatted,
          ticketType: data.ticketType,
        }),
      })

      const result = (await response.json()) as {
        checkoutRequestId?: string
        merchantRequestId?: string
        error?: string
      }

      if (!response.ok || result.error) {
        throw new Error(result.error || 'Failed to initiate payment')
      }

      if (!result.checkoutRequestId) {
        throw new Error('No checkout request ID received')
      }

      setPollingData({ checkoutRequestId: result.checkoutRequestId })
      setState('polling')
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'An error occurred. Please try again.'
      )
      setState('error')
    }
  }

  const handlePaymentSuccess = (transactionId: string) => {
    if (!formData) return

    // Store ticket data in sessionStorage for success page
    const ticketData = {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      ticketType: formData.ticketType,
      amount: price,
      transactionId,
      eventName: EVENT_CONFIG.eventName,
      eventDate: EVENT_CONFIG.eventDate,
      eventTime: EVENT_CONFIG.eventTime,
      meetupPoint: EVENT_CONFIG.meetupPoint,
    }

    sessionStorage.setItem('ticketData', JSON.stringify(ticketData))

    // Send email
    fetch('/api/send-ticket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ticketData),
    }).catch((err) => console.error('[Page] Email send error:', err))

    // Clear form data after successful payment
    clearCheckoutData()

    // Redirect to success page
    window.location.href = '/success'
  }

  const handleTimeout = () => {
    setState('timeout')
  }

  const handleRetry = () => {
    setPollingData(null)
    setState('processing')

    if (!formData) {
      setState('idle')
      return
    }

    handleSubmitForm(formData)
  }

  const handleTryAgain = () => {
    setFormData(null)
    setPollingData(null)
    setErrorMessage('')
    setState('idle')
  }

  // Loading state
  if (state === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f9f7f4]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#1a5c2e] mb-4"></div>
          <p className="text-gray-600">Loading event...</p>
        </div>
      </div>
    )
  }

  // No active event
  if (state === 'no-event') {
    return <NoEventCard />
  }

  // Main checkout card
  return (
    <div className="flex items-center justify-center min-h-screen bg-[#f9f7f4] px-4 py-6">
      <div className="w-full max-w-sm">
        <div className="bg-white rounded-2xl shadow-lg px-6 py-8">
          {/* Idle State - Form */}
          {state === 'idle' && tier && (
            <CheckoutForm
              ticketType={ticketLabel}
              price={price}
              onSubmit={handleSubmitForm}
              isLoading={false}
            />
          )}

          {/* Processing State - Form with loading */}
          {state === 'processing' && formData && tier && (
            <>
              <CheckoutForm
                ticketType={ticketLabel}
                price={price}
                onSubmit={handleSubmitForm}
                isLoading={true}
              />
              {/* Animated banner */}
              <div className="mt-4 bg-[#1a5c2e] text-white rounded-lg p-3 text-center text-xs font-semibold animate-slide-down">
                📱 Check your phone for the M-Pesa prompt
              </div>
            </>
          )}

          {/* Polling State */}
          {state === 'polling' && pollingData && (
            <StatusPoller
              checkoutRequestId={pollingData.checkoutRequestId}
              onSuccess={handlePaymentSuccess}
              onTimeout={handleTimeout}
              onRetry={handleRetry}
            />
          )}

          {/* Timeout State */}
          {state === 'timeout' && (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">⏱</div>
              <h3 className="text-lg font-bold text-[#111111] mb-2">
                Payment timed out
              </h3>
              <p className="text-sm text-gray-600 mb-6">
                We didn&apos;t receive confirmation within 60 seconds. Your M-Pesa was not
                charged.
              </p>
              <button
                onClick={handleTryAgain}
                className="w-full py-4 bg-[#1a5c2e] text-[#c9a84c] font-bold rounded-xl text-sm tracking-wide hover:bg-[#164d26] active:scale-95 transition"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Error State */}
          {state === 'error' && (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">⚠️</div>
              <h3 className="text-lg font-bold text-[#111111] mb-2">
                Something went wrong
              </h3>
              <p className="text-sm text-red-600 mb-6">{errorMessage}</p>
              <button
                onClick={handleTryAgain}
                className="w-full py-4 bg-[#1a5c2e] text-[#c9a84c] font-bold rounded-xl text-sm tracking-wide hover:bg-[#164d26] active:scale-95 transition"
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes slide-down {
          from {
            transform: translateY(-20px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        .animate-slide-down {
          animation: slide-down 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}
