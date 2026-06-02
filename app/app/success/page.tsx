'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import SuccessTicket from '@/components/SuccessTicket'
import { jsPDF } from 'jspdf'

interface TicketData {
  name: string
  email: string
  phone: string
  ticketType: string
  amount: number
  transactionId: string
  eventName: string
  eventDate: string
  eventTime: string
  meetupPoint: string
}

export default function SuccessPage() {
  const router = useRouter()
  const [ticketData, setTicketData] = useState<TicketData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [shareMessage, setShareMessage] = useState('')

  useEffect(() => {
    const stored = sessionStorage.getItem('ticketData')
    if (!stored) {
      router.push('/')
      return
    }

    try {
      const data = JSON.parse(stored) as TicketData
      setTicketData(data)
    } catch {
      router.push('/')
    } finally {
      setIsLoading(false)
    }
  }, [router])

  const handleDownloadPdf = () => {
    if (!ticketData) return

    const doc = new jsPDF()
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()

    // Background color
    doc.setFillColor(26, 92, 46) // #1a5c2e
    doc.rect(0, 0, pageWidth, pageHeight / 3, 'F')

    // Header
    doc.setTextColor(201, 168, 76) // #c9a84c
    doc.setFontSize(28)
    doc.text('Vibe to Guide', pageWidth / 2, 20, { align: 'center' })

    doc.setFontSize(10)
    doc.text('Good Vibes, Good Guide', pageWidth / 2, 30, { align: 'center' })

    // Reset colors
    doc.setTextColor(17, 17, 17) // #111111

    // Title
    doc.setFontSize(16)
    doc.text('Your Event Ticket', pageWidth / 2, 50, { align: 'center' })

    // Content
    let yPos = 65

    doc.setFontSize(10)
    doc.text('TICKET HOLDER', 15, yPos)
    yPos += 5
    doc.setFontSize(14)
    doc.setFont(undefined, 'bold')
    doc.text(ticketData.name, 15, yPos)
    yPos += 10

    doc.setFont(undefined, 'normal')
    doc.setFontSize(10)
    doc.text('TICKET TYPE', 15, yPos)
    yPos += 5
    doc.setFontSize(12)
    doc.setFont(undefined, 'bold')
    doc.text(ticketData.ticketType, 15, yPos)
    yPos += 10

    doc.setFont(undefined, 'normal')
    doc.setFontSize(10)
    doc.text('EVENT DETAILS', 15, yPos)
    yPos += 5
    doc.setFontSize(11)
    doc.text(ticketData.eventName, 15, yPos)
    yPos += 5
    doc.setFontSize(10)
    doc.text(`Date: ${ticketData.eventDate}`, 15, yPos)
    yPos += 4
    doc.text(`Time: ${ticketData.eventTime}`, 15, yPos)
    yPos += 4
    doc.text(`Meetup: ${ticketData.meetupPoint}`, 15, yPos)
    yPos += 10

    doc.setFontSize(10)
    doc.text('AMOUNT PAID', 15, yPos)
    yPos += 5
    doc.setFontSize(12)
    doc.setFont(undefined, 'bold')
    doc.setTextColor(26, 92, 46)
    doc.text(`KES ${ticketData.amount.toLocaleString('en-KE')}`, 15, yPos)
    yPos += 10

    doc.setTextColor(17, 17, 17)
    doc.setFont(undefined, 'normal')
    doc.setFontSize(9)
    doc.text('TRANSACTION ID', 15, yPos)
    yPos += 4
    doc.setFontSize(8)
    doc.text(ticketData.transactionId, 15, yPos, { maxWidth: pageWidth - 30 })
    yPos += 15

    // Instructions
    doc.setFontSize(10)
    doc.setFont(undefined, 'bold')
    doc.text('Important', 15, yPos)
    yPos += 5
    doc.setFont(undefined, 'normal')
    doc.setFontSize(9)
    doc.text('Present this ticket at the venue. Take a screenshot or print this PDF.', 15, yPos, {
      maxWidth: pageWidth - 30,
    })
    yPos += 10

    // Footer
    doc.setFontSize(8)
    doc.setTextColor(100, 100, 100)
    doc.text(
      `Generated on ${new Date().toLocaleDateString('en-KE')} at ${new Date().toLocaleTimeString('en-KE')}`,
      pageWidth / 2,
      pageHeight - 10,
      { align: 'center' }
    )

    doc.save(`Vibe-to-Guide-Ticket-${ticketData.transactionId}.pdf`)
  }

  const handleShare = async () => {
    if (!ticketData) return

    const shareText = `🎟 I secured my spot for ${ticketData.eventName}! 
${ticketData.eventDate} at ${ticketData.eventTime}
Meet at ${ticketData.meetupPoint}
Good Vibes, Good Guide! 🌿`

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Vibe to Guide - My Ticket',
          text: shareText,
        })
      } catch {
        // User cancelled share
      }
    } else {
      // Fallback: copy to clipboard
      await navigator.clipboard.writeText(shareText)
      setShareMessage('Copied to clipboard! 📋')
      setTimeout(() => setShareMessage(''), 2000)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f9f7f4]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1a5c2e]"></div>
      </div>
    )
  }

  if (!ticketData) {
    return null
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#f9f7f4] px-4 py-6">
      <div className="w-full max-w-sm">
        <div className="bg-white rounded-2xl shadow-lg px-6 py-8">
          <SuccessTicket
            name={ticketData.name}
            phone={ticketData.phone}
            ticketType={ticketData.ticketType}
            amount={ticketData.amount}
            transactionId={ticketData.transactionId}
            currency="KES"
            eventDate={ticketData.eventDate}
            eventTime={ticketData.eventTime}
            onDownloadPdf={handleDownloadPdf}
            onShare={handleShare}
          />

          {shareMessage && (
            <div className="mt-4 bg-[#f0f5f1] border border-[#1a5c2e] text-[#1a5c2e] rounded-lg p-3 text-center text-xs font-semibold">
              {shareMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
