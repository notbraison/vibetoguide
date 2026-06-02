'use client'

import { useState } from 'react'
import EventManager from '@/components/admin/EventManager'
import PaymentTester from '@/components/admin/PaymentTester'
import EmailViewer from '@/components/admin/EmailViewer'

type Tab = 'events' | 'payments' | 'emails'

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('events')

  return (
    <div className="min-h-screen bg-[#f9f7f4]">
      {/* Header */}
      <div className="bg-[#1a5c2e] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <h1 className="text-3xl font-bold">Vibe to Guide Admin</h1>
          <p className="text-[#c9a84c] mt-2">Manage events, test payments, and view emails</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6">
          <nav className="flex gap-8">
            <button
              onClick={() => setActiveTab('events')}
              className={`py-4 px-2 font-medium border-b-2 transition ${
                activeTab === 'events'
                  ? 'border-[#1a5c2e] text-[#1a5c2e]'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Events
            </button>
            <button
              onClick={() => setActiveTab('payments')}
              className={`py-4 px-2 font-medium border-b-2 transition ${
                activeTab === 'payments'
                  ? 'border-[#1a5c2e] text-[#1a5c2e]'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Test Payments
            </button>
            <button
              onClick={() => setActiveTab('emails')}
              className={`py-4 px-2 font-medium border-b-2 transition ${
                activeTab === 'emails'
                  ? 'border-[#1a5c2e] text-[#1a5c2e]'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Emails
            </button>
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {activeTab === 'events' && <EventManager />}
        {activeTab === 'payments' && <PaymentTester />}
        {activeTab === 'emails' && <EmailViewer />}
      </div>

      {/* Footer */}
      <div className="bg-gray-100 border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-6 py-6 text-center text-sm text-gray-600">
          <p>Vibe to Guide Admin Dashboard v1.0</p>
          <p className="text-xs mt-2">For local testing and event management</p>
        </div>
      </div>
    </div>
  )
}
