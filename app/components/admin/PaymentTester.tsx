'use client'

import { useState, useEffect } from 'react'

interface TestPayment {
  id: string
  checkoutRequestId: string
  phone: string
  name: string
  email: string
  amount: number
  status: 'pending' | 'completed' | 'failed'
  transactionId?: string
  timestamp: number
  errorMessage?: string
}

export default function PaymentTester() {
  const [payments, setPayments] = useState<TestPayment[]>([])
  const [selectedPayment, setSelectedPayment] = useState<TestPayment | null>(null)
  const [transactionId, setTransactionId] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPayments()
    const interval = setInterval(fetchPayments, 2000)
    return () => clearInterval(interval)
  }, [])

  const fetchPayments = async () => {
    try {
      const res = await fetch('/api/admin/test-payment')
      const data = await res.json()
      setPayments(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Failed to fetch payments', error)
    } finally {
      setLoading(false)
    }
  }

  const handleComplete = async () => {
    if (!selectedPayment || !transactionId) {
      setMessage('Select a payment and enter transaction ID')
      return
    }

    try {
      const res = await fetch('/api/admin/test-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'complete',
          checkoutRequestId: selectedPayment.checkoutRequestId,
          transactionId,
        }),
      })

      const result = await res.json()
      if (result.success) {
        setMessage(`Payment completed with transaction ID: ${transactionId}`)
        setTransactionId('')
        setSelectedPayment(null)
        setTimeout(() => setMessage(''), 3000)
        fetchPayments()
      }
    } catch (error) {
      setMessage('Failed to complete payment')
      console.error(error)
    }
  }

  const handleFail = async () => {
    if (!selectedPayment || !errorMessage) {
      setMessage('Select a payment and enter error message')
      return
    }

    try {
      const res = await fetch('/api/admin/test-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'fail',
          checkoutRequestId: selectedPayment.checkoutRequestId,
          errorMessage,
        }),
      })

      const result = await res.json()
      if (result.success) {
        setMessage('Payment marked as failed')
        setErrorMessage('')
        setSelectedPayment(null)
        setTimeout(() => setMessage(''), 3000)
        fetchPayments()
      }
    } catch (error) {
      setMessage('Failed to fail payment')
      console.error(error)
    }
  }

  const handleClear = async () => {
    if (!confirm('Clear all test payments?')) return

    try {
      const res = await fetch('/api/admin/test-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clear' }),
      })

      const result = await res.json()
      if (result.success) {
        setPayments([])
        setSelectedPayment(null)
        setMessage('All test payments cleared')
        setTimeout(() => setMessage(''), 3000)
      }
    } catch (error) {
      setMessage('Failed to clear payments')
      console.error(error)
    }
  }

  if (loading) {
    return <div className="text-center py-8">Loading payment data...</div>
  }

  const pendingPayments = payments.filter((p) => p.status === 'pending')

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold mb-4 text-[#111111]">Payment Tester</h2>
        <p className="text-gray-600 text-sm mb-4">
          Test M-Pesa payment flow by simulating success or failure responses
        </p>

        {message && (
          <div className={`p-3 rounded-lg text-sm mb-4 ${
            message.includes('Payment completed') || message.includes('cleared')
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            {message}
          </div>
        )}

        <div className="mb-6">
          <h3 className="font-medium mb-3">Pending Payments ({pendingPayments.length})</h3>
          {pendingPayments.length === 0 ? (
            <p className="text-gray-500 text-sm">No pending payments. Create a payment by filling checkout form.</p>
          ) : (
            <div className="space-y-2">
              {pendingPayments.map((payment) => (
                <div
                  key={payment.checkoutRequestId}
                  onClick={() => {
                    setSelectedPayment(payment)
                    setTransactionId(`TXN-${Date.now()}`)
                  }}
                  className={`p-4 border rounded-lg cursor-pointer transition ${
                    selectedPayment?.checkoutRequestId === payment.checkoutRequestId
                      ? 'border-[#1a5c2e] bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-medium">{payment.name}</p>
                      <p className="text-sm text-gray-600">{payment.phone}</p>
                      <p className="text-sm text-gray-600">{payment.email}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        ID: {payment.checkoutRequestId.slice(0, 20)}...
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">KES {payment.amount.toLocaleString('en-KE')}</p>
                      <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded mt-1 inline-block">
                        {payment.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {selectedPayment && (
          <div className="border-t pt-6">
            <h3 className="font-medium mb-4">Simulate Response</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Transaction ID</label>
                <input
                  type="text"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="Auto-generated or enter custom"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a5c2e]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Error Message (for failure)</label>
                <input
                  type="text"
                  value={errorMessage}
                  onChange={(e) => setErrorMessage(e.target.value)}
                  placeholder="e.g., Insufficient funds, User declined"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a5c2e]"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleComplete}
                  className="flex-1 bg-green-600 text-white font-medium py-2 rounded-lg hover:bg-green-700"
                >
                  Complete Payment
                </button>
                <button
                  onClick={handleFail}
                  className="flex-1 bg-red-600 text-white font-medium py-2 rounded-lg hover:bg-red-700"
                >
                  Fail Payment
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="border-t pt-4 mt-6">
          <button
            onClick={handleClear}
            className="w-full bg-gray-200 text-gray-700 font-medium py-2 rounded-lg hover:bg-gray-300"
          >
            Clear All Test Payments
          </button>
        </div>
      </div>
    </div>
  )
}
