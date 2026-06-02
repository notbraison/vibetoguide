import { getEventData } from './admin-events'

export type Tier = {
  label: string
  price: number
  currency: string
}

export function getActiveTier(): Tier | null {
  const eventData = getEventData()
  
  if (!eventData.isEventActive) return null

  const now = new Date()
  const cutoff = new Date(eventData.earlyBirdCutoff)

  if (now < cutoff) {
    return {
      label: 'Early Bird',
      price: eventData.earlyBirdPrice,
      currency: eventData.currency,
    }
  }

  return {
    label: 'Regular',
    price: eventData.regularPrice,
    currency: eventData.currency,
  }
}
