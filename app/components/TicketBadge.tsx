'use client'

interface TicketBadgeProps {
  label: string
}

export default function TicketBadge({ label }: TicketBadgeProps) {
  return (
    <div className="inline-block bg-[#f0f5f1] border border-[#1a5c2e] rounded-full px-4 py-1.5">
      <span className="text-[#1a5c2e] font-semibold text-sm">
        🎟 {label}
      </span>
    </div>
  )
}
