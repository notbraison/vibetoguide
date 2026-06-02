'use client'

import { useEffect, useState } from 'react'

interface StatusPollerProps {
  checkoutRequestId: string
  onSuccess: (transactionId: string) => void
  onTimeout: () => void
  onRetry: () => void
}

export default function StatusPoller({
  checkoutRequestId,
  onSuccess,
  onTimeout,
  onRetry,
}: StatusPollerProps) {
  const [secondsRemaining, setSecondsRemaining] = useState(60)
  const [isPolling, setIsPolling] = useState(true)

  useEffect(() => {
    if (!isPolling) return

    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(
          `/api/check-status?checkoutRequestId=${encodeURIComponent(checkoutRequestId)}`
        )
        const data = (await response.json()) as {
          status: string
          transactionId?: string
        }

        if (data.status === 'SUCCESS') {
          setIsPolling(false)
          clearInterval(pollInterval)
          onSuccess(data.transactionId || '')
        } else if (data.status === 'CANCELLED') {
          setIsPolling(false)
          clearInterval(pollInterval)
          onTimeout()
        }
      } catch (error) {
        console.error('[StatusPoller] Poll error:', error)
      }
    }, 3000) // Poll every 3 seconds

    return () => clearInterval(pollInterval)
  }, [checkoutRequestId, isPolling, onSuccess, onTimeout])

  useEffect(() => {
    if (!isPolling) return

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setIsPolling(false)
          onTimeout()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isPolling, onTimeout])

  return (
    <div className="text-center py-8">
      {/* Phone icon animation */}
      <div className="mb-6 flex justify-center">
        <div className="w-16 h-16 bg-[#f0f5f1] rounded-full flex items-center justify-center animate-pulse border-2 border-[#1a5c2e]">
          <span className="text-3xl">📱</span>
        </div>
      </div>

      <h3 className="text-lg font-bold text-[#111111] mb-2">
        Waiting for payment confirmation...
      </h3>
      <p className="text-sm text-gray-600 mb-6">
        Enter your M-Pesa PIN on your phone to complete
      </p>

      {/* Progress bar */}
      <div className="mb-4">
        <div className="w-full bg-gray-100 rounded-full h-1 overflow-hidden">
          <div
            className="bg-[#1a5c2e] h-full rounded-full transition-all duration-1000"
            style={{
              width: `${(secondsRemaining / 60) * 100}%`,
            }}
          ></div>
        </div>
      </div>

      <p className="text-xs text-gray-500 mb-6">{secondsRemaining}s remaining</p>

      {/* Retry link */}
      <p className="text-xs text-gray-600">
        Didn&apos;t receive the prompt?{' '}
        <button
          onClick={onRetry}
          className="text-[#1a5c2e] font-semibold underline hover:text-[#164d26] transition-colors"
        >
          Retry
        </button>
      </p>
    </div>
  )
}
