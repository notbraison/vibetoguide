export function validateAndFormatPhone(phone: string): { valid: boolean; formatted?: string; error?: string } {
  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, '')

  // Check if it starts with 0 and is 10 digits (Kenyan format)
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    // Convert 07XXXXXXXX or 01XXXXXXXX to 254XXXXXXXX
    const formatted = '254' + cleaned.substring(1)
    return { valid: true, formatted }
  }

  // Check if it already starts with 254 and is 12 digits
  if (cleaned.startsWith('254') && cleaned.length === 12) {
    return { valid: true, formatted: cleaned }
  }

  return { valid: false, error: 'Please enter a valid Safaricom number (07XX or 01XX)' }
}

export function maskPhoneForDisplay(phone: string): string {
  // Expects format like 07XXXXXXXX
  if (phone.length >= 10) {
    return `07${phone.slice(2, 5)} ${phone.slice(5, 8)} ****`
  }
  return phone
}
