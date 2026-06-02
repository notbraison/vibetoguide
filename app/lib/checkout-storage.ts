// Persistent checkout form data management

const STORAGE_KEY = 'checkout_form_data'

export interface CheckoutFormData {
  fullName: string
  email: string
  phone: string
}

export function saveCheckoutData(data: CheckoutFormData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function loadCheckoutData(): CheckoutFormData | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      return JSON.parse(saved)
    }
  } catch {
    // Ignore parse errors
  }
  return null
}

export function clearCheckoutData(): void {
  localStorage.removeItem(STORAGE_KEY)
}
