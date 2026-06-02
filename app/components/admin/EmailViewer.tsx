'use client'

import { useState, useEffect } from 'react'

interface TestEmail {
  id: string
  to: string
  from: string
  subject: string
  html: string
  timestamp: number
  status: 'sent' | 'failed'
  errorMessage?: string
}

export default function EmailViewer() {
  const [emails, setEmails] = useState<TestEmail[]>([])
  const [selectedEmail, setSelectedEmail] = useState<TestEmail | null>(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchEmails()
    const interval = setInterval(fetchEmails, 2000)
    return () => clearInterval(interval)
  }, [])

  const fetchEmails = async () => {
    try {
      const res = await fetch('/api/admin/test-email')
      const data = await res.json()
      setEmails(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Failed to fetch emails', error)
    } finally {
      setLoading(false)
    }
  }

  const handleClear = async () => {
    if (!confirm('Clear all test emails?')) return

    try {
      const res = await fetch('/api/admin/test-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clear' }),
      })

      const result = await res.json()
      if (result.success) {
        setEmails([])
        setSelectedEmail(null)
        setMessage('All test emails cleared')
        setTimeout(() => setMessage(''), 3000)
      }
    } catch (error) {
      setMessage('Failed to clear emails')
      console.error(error)
    }
  }

  const handleDownloadHTML = () => {
    if (!selectedEmail) return

    const element = document.createElement('a')
    const file = new Blob([selectedEmail.html], { type: 'text/html' })
    element.href = URL.createObjectURL(file)
    element.download = `email-${selectedEmail.id}.html`
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  if (loading) {
    return <div className="text-center py-8">Loading email data...</div>
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Email List */}
        <div className="lg:col-span-1 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-bold mb-4 text-[#111111]">Sent Emails ({emails.length})</h2>

          {message && (
            <div className={`p-3 rounded-lg text-sm mb-4 ${
              message.includes('cleared')
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}>
              {message}
            </div>
          )}

          {emails.length === 0 ? (
            <p className="text-gray-500 text-sm">No emails sent yet. Complete a payment to send a ticket email.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {emails.map((email) => (
                <div
                  key={email.id}
                  onClick={() => setSelectedEmail(email)}
                  className={`p-3 border rounded-lg cursor-pointer transition ${
                    selectedEmail?.id === email.id
                      ? 'border-[#1a5c2e] bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <p className="font-medium text-sm">{email.subject}</p>
                  <p className="text-xs text-gray-500">{email.to}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`text-xs px-2 py-1 rounded ${
                      email.status === 'sent'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {email.status}
                    </span>
                    <span className="text-xs text-gray-400">
                      {new Date(email.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={handleClear}
            disabled={emails.length === 0}
            className="w-full mt-4 bg-gray-200 text-gray-700 font-medium py-2 rounded-lg hover:bg-gray-300 disabled:opacity-50"
          >
            Clear All
          </button>
        </div>

        {/* Email Preview */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          {selectedEmail ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold mb-4 text-[#111111]">Email Preview</h3>
                <div className="space-y-2 mb-4 pb-4 border-b">
                  <div>
                    <span className="text-sm font-medium text-gray-600">From:</span>
                    <p className="text-sm">{selectedEmail.from}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-600">To:</span>
                    <p className="text-sm">{selectedEmail.to}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-600">Subject:</span>
                    <p className="text-sm">{selectedEmail.subject}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-600">Sent:</span>
                    <p className="text-sm">{new Date(selectedEmail.timestamp).toLocaleString()}</p>
                  </div>
                </div>

                <div className="border rounded-lg p-4 bg-gray-50 max-h-96 overflow-y-auto">
                  <iframe
                    srcDoc={selectedEmail.html}
                    className="w-full h-96 border-0 rounded bg-white"
                    title="Email Preview"
                  />
                </div>

                <button
                  onClick={handleDownloadHTML}
                  className="w-full mt-4 bg-[#1a5c2e] text-white font-medium py-2 rounded-lg hover:bg-[#164d26]"
                >
                  Download HTML
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-96 text-gray-500">
              <p>Select an email to preview</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
