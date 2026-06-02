// In-memory test payment storage and utilities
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

// In-memory storage
let testPayments: TestPayment[] = []

export function createTestPayment(
  checkoutRequestId: string,
  phone: string,
  name: string,
  email: string,
  amount: number
): TestPayment {
  const payment: TestPayment = {
    id: `TEST-${Date.now()}`,
    checkoutRequestId,
    phone,
    name,
    email,
    amount,
    status: 'pending',
    timestamp: Date.now(),
  }
  testPayments.push(payment)
  return payment
}

export function getTestPayment(checkoutRequestId: string): TestPayment | undefined {
  return testPayments.find((p) => p.checkoutRequestId === checkoutRequestId)
}

export function completeTestPayment(
  checkoutRequestId: string,
  transactionId: string
): TestPayment | null {
  const payment = testPayments.find((p) => p.checkoutRequestId === checkoutRequestId)
  if (payment) {
    payment.status = 'completed'
    payment.transactionId = transactionId
  }
  return payment || null
}

export function failTestPayment(
  checkoutRequestId: string,
  errorMessage: string
): TestPayment | null {
  const payment = testPayments.find((p) => p.checkoutRequestId === checkoutRequestId)
  if (payment) {
    payment.status = 'failed'
    payment.errorMessage = errorMessage
  }
  return payment || null
}

export function getAllTestPayments(): TestPayment[] {
  return [...testPayments]
}

export function clearTestPayments(): void {
  testPayments = []
}
