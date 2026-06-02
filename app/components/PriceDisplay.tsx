'use client'

interface PriceDisplayProps {
  amount: number
  currency: string
}

export default function PriceDisplay({ amount, currency }: PriceDisplayProps) {
  return (
    <div>
      <div className="text-4xl font-bold text-[#111111]">
        {currency} {amount.toLocaleString('en-KE')}
      </div>
      <p className="text-xs text-gray-500 mt-1">inclusive of transport & entry</p>
    </div>
  )
}
